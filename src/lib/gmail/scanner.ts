import { searchEmails, getAttachment, GmailMessage } from './client';
import { isDefinitelyNotBill, hasEnoughBillInfo, parseBillEmail, ParsedBill } from './parser';
import { extractPdfText } from './pdf-extractor';
import { classifyBillWithLLM, isOllamaAvailable } from './llm-classifier';

export interface ScannedBill {
  emailId: string;
  emailSubject: string;
  emailFrom: string;
  emailDate: Date;
  emailSnippet: string;
  // Classification results
  billerName: string | null;
  amount: number | null;
  dueDate: string | null;
  category: string | null;
  confidence: number;
  reasoning: string | null;
  // Legacy parsed data (fallback)
  parsed?: ParsedBill;
  // Metadata
  usedLLM: boolean;
  hadPdfAttachment: boolean;
}

export interface ScanOptions {
  daysBack?: number;
  maxEmails?: number;
}

export interface ScanResult {
  bills: ScannedBill[];
  stats: {
    totalEmails: number;
    rejectedByRegex: number;
    processedByLLM: number;
    pdfsExtracted: number;
    ollamaAvailable: boolean;
  };
}

/**
 * Build a broader Gmail search query to capture more potential bills
 */
function buildBillSearchQuery(daysBack: number): string {
  const dateFilter = `after:${formatDateForGmail(daysBack)}`;

  // Broader query that captures:
  // 1. Emails with PDF attachments
  // 2. Emails with bill-related terms in subject
  // 3. Emails with bill-related terms in body
  // Excludes promotions and social categories
  return `(
    has:attachment filename:pdf OR
    subject:(bill OR invoice OR statement OR payment OR due OR "amount due") OR
    "amount due" OR "payment due" OR "please pay" OR "total due" OR "balance due"
  ) ${dateFilter} -category:promotions -category:social`.replace(/\s+/g, ' ');
}

function formatDateForGmail(daysBack: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysBack);
  return date.toISOString().split('T')[0].replace(/-/g, '/');
}

/**
 * Check if subject looks like an invoice/statement that should be verified by LLM
 * even if no amount was detected (could be $0 balance = already paid)
 */
function looksLikeInvoiceSubject(subject: string): boolean {
  const invoicePatterns = [
    /^invoice:/i,
    /invoice.{0,10}(INV-|#)\w+/i,
    /\bstatement.{0,10}(no\.|number|#|STAT)/i,
    /\bbattels\b/i,
  ];
  return invoicePatterns.some(pattern => pattern.test(subject));
}

/**
 * Main scanning function - implements the multi-stage pipeline
 */
export async function scanEmailsForBills(
  accessToken: string,
  options: ScanOptions = {}
): Promise<ScanResult> {
  const { daysBack = 30, maxEmails = 100 } = options;

  const stats = {
    totalEmails: 0,
    rejectedByRegex: 0,
    processedByLLM: 0,
    pdfsExtracted: 0,
    ollamaAvailable: false,
  };

  // Stage 1: Broad Gmail query
  const query = buildBillSearchQuery(daysBack);
  console.log('Gmail query:', query);
  const messages = await searchEmails(accessToken, query, maxEmails);
  stats.totalEmails = messages.length;
  console.log(`Found ${messages.length} potential bill emails`);

  // Stage 2: Hard-negative regex filter
  const candidates: GmailMessage[] = [];
  for (const message of messages) {
    const rejection = isDefinitelyNotBill(message);
    if (rejection) {
      console.log(`Rejected: "${message.subject}" - ${rejection}`);
      stats.rejectedByRegex++;
    } else {
      candidates.push(message);
    }
  }
  console.log(`${candidates.length} candidates after regex filter`);

  // Check if Ollama is available
  stats.ollamaAvailable = await isOllamaAvailable();
  console.log(`Ollama available: ${stats.ollamaAvailable}`);

  const scannedBills: ScannedBill[] = [];

  for (const message of candidates) {
    try {
      // Stage 3: Conditional PDF extraction
      let attachmentText = '';
      const hasPdf = message.attachments.some(a => a.mimeType === 'application/pdf');

      if (hasPdf && !hasEnoughBillInfo(message.body)) {
        const pdfAttachment = message.attachments.find(a => a.mimeType === 'application/pdf');
        if (pdfAttachment) {
          try {
            console.log(`Extracting PDF: ${pdfAttachment.filename}`);
            const buffer = await getAttachment(accessToken, message.id, pdfAttachment.id);
            attachmentText = await extractPdfText(buffer);
            stats.pdfsExtracted++;
          } catch (error) {
            console.error(`Failed to extract PDF ${pdfAttachment.filename}:`, error);
          }
        }
      }

      // Stage 4: Classification - Use regex first, LLM only for medium confidence
      const parsed = parseBillEmail(message);

      // Debug logging
      console.log(`\n--- Processing: "${message.subject}" ---`);
      console.log(`  From: ${message.from}`);
      console.log(`  Parsed confidence: ${parsed.confidence}`);
      console.log(`  Parsed amount: ${parsed.amount}`);
      console.log(`  Parsed biller: ${parsed.billerName}`);
      console.log(`  Parse errors: ${parsed.parseErrors.join(', ') || 'none'}`);
      if (parsed.rejectionReason) {
        console.log(`  REJECTED: ${parsed.rejectionReason}`);
      }

      // Skip if definitely rejected
      if (parsed.rejectionReason) {
        stats.rejectedByRegex++;
        continue;
      }

      // Skip $0 amounts (not real bills), but allow null amounts (user can fill in)
      if (parsed.amount === 0) {
        console.log(`  Skipping: $0 amount`);
        continue;
      }

      // High confidence from regex (>= 0.5)? Include directly
      if (parsed.confidence >= 0.5) {
        console.log(`High confidence regex match: "${message.subject}" (${parsed.confidence})`);
        scannedBills.push({
          emailId: message.id,
          emailSubject: message.subject,
          emailFrom: message.from,
          emailDate: message.date,
          emailSnippet: message.snippet,
          billerName: parsed.billerName,
          amount: parsed.amount,
          dueDate: parsed.dueDate?.toISOString().split('T')[0] || null,
          category: parsed.category,
          confidence: parsed.confidence,
          reasoning: null,
          parsed,
          usedLLM: false,
          hadPdfAttachment: hasPdf,
        });
      }
      // Medium confidence (0.2-0.5)? Use LLM if available for better accuracy
      else if (parsed.confidence >= 0.2 && stats.ollamaAvailable) {
        console.log(`Medium confidence, using LLM: "${message.subject}" (${parsed.confidence})`);
        stats.processedByLLM++;
        const classification = await classifyBillWithLLM(
          message.subject,
          message.from,
          message.date,
          message.body,
          attachmentText || undefined
        );

        // Only include if LLM agrees it's a bill
        // Filter out $123.45 which is a known LLM placeholder value - set to null instead
        const isPlaceholderAmount = classification.amount === 123.45;
        const actualAmount = isPlaceholderAmount ? null : classification.amount;

        if (classification.isBill && classification.confidence > 0.3 && actualAmount !== 0) {
          scannedBills.push({
            emailId: message.id,
            emailSubject: message.subject,
            emailFrom: message.from,
            emailDate: message.date,
            emailSnippet: message.snippet,
            billerName: classification.billerName,
            amount: actualAmount,
            dueDate: classification.dueDate,
            category: classification.category,
            confidence: classification.confidence,
            reasoning: isPlaceholderAmount
              ? `${classification.reasoning} (amount needs manual entry)`
              : classification.reasoning,
            usedLLM: true,
            hadPdfAttachment: hasPdf,
          });
        }
      }
      // Medium confidence but no LLM? Include with regex results (needs review)
      else if (parsed.confidence >= 0.2) {
        console.log(`  -> Including: medium confidence, no LLM (${parsed.confidence})`);
        scannedBills.push({
          emailId: message.id,
          emailSubject: message.subject,
          emailFrom: message.from,
          emailDate: message.date,
          emailSnippet: message.snippet,
          billerName: parsed.billerName,
          amount: parsed.amount,
          dueDate: parsed.dueDate?.toISOString().split('T')[0] || null,
          category: parsed.category,
          confidence: parsed.confidence,
          reasoning: null,
          parsed,
          usedLLM: false,
          hadPdfAttachment: hasPdf,
        });
      }
      // Low confidence but has an amount? Include for review
      else if (parsed.amount !== null) {
        console.log(`  -> Including: has amount but low confidence (${parsed.confidence})`);
        scannedBills.push({
          emailId: message.id,
          emailSubject: message.subject,
          emailFrom: message.from,
          emailDate: message.date,
          emailSnippet: message.snippet,
          billerName: parsed.billerName,
          amount: parsed.amount,
          dueDate: parsed.dueDate?.toISOString().split('T')[0] || null,
          category: parsed.category,
          confidence: parsed.confidence,
          reasoning: 'Low confidence - needs review',
          parsed,
          usedLLM: false,
          hadPdfAttachment: hasPdf,
        });
      }
      // Subject looks like an invoice/statement but no amount detected? Ask LLM to verify
      // This catches cases like "Invoice: INV-067902" where the body shows $0 balance (already paid)
      else if (stats.ollamaAvailable && looksLikeInvoiceSubject(message.subject)) {
        console.log(`  -> Invoice-like subject, no amount - checking with LLM: "${message.subject}"`);
        stats.processedByLLM++;
        const classification = await classifyBillWithLLM(
          message.subject,
          message.from,
          message.date,
          message.body,
          attachmentText || undefined
        );

        // Only include if LLM says it's a real unpaid bill
        const isPlaceholderAmount = classification.amount === 123.45;
        const actualAmount = isPlaceholderAmount ? null : classification.amount;

        if (classification.isBill && classification.confidence > 0.5 && actualAmount !== 0) {
          console.log(`  -> LLM confirmed as bill: ${classification.reasoning}`);
          scannedBills.push({
            emailId: message.id,
            emailSubject: message.subject,
            emailFrom: message.from,
            emailDate: message.date,
            emailSnippet: message.snippet,
            billerName: classification.billerName,
            amount: actualAmount,
            dueDate: classification.dueDate,
            category: classification.category,
            confidence: classification.confidence,
            reasoning: isPlaceholderAmount
              ? `${classification.reasoning} (amount needs manual entry)`
              : classification.reasoning,
            usedLLM: true,
            hadPdfAttachment: hasPdf,
          });
        } else {
          console.log(`  -> LLM rejected: ${classification.reasoning}`);
        }
      }
      else {
        console.log(`  -> Skipped: confidence ${parsed.confidence}, no amount`);
      }
    } catch (error) {
      console.error(`Error processing message ${message.id}:`, error);
    }
  }

  // Sort by confidence (highest first)
  scannedBills.sort((a, b) => b.confidence - a.confidence);

  console.log(`\n=== SCAN SUMMARY ===`);
  console.log(`Total emails from Gmail: ${stats.totalEmails}`);
  console.log(`Rejected by hard-negatives: ${stats.rejectedByRegex}`);
  console.log(`Candidates processed: ${candidates.length}`);
  console.log(`Processed by LLM: ${stats.processedByLLM}`);
  console.log(`PDFs extracted: ${stats.pdfsExtracted}`);
  console.log(`Ollama available: ${stats.ollamaAvailable}`);
  console.log(`Final bills found: ${scannedBills.length}`);
  if (scannedBills.length > 0) {
    console.log(`Bills:`);
    scannedBills.forEach(b => console.log(`  - ${b.billerName}: $${b.amount} (${b.confidence})`));
  }
  console.log(`====================\n`);

  return { bills: scannedBills, stats };
}
