import { searchEmails, GmailMessage } from './client';
import { parseBillEmail, ParsedBill } from './parser';

export interface ScannedBill {
  emailId: string;
  emailSubject: string;
  emailFrom: string;
  emailDate: Date;
  emailSnippet: string;
  parsed: ParsedBill;
}

// Build Gmail search query for bill-related emails
function buildBillSearchQuery(daysBack: number): string {
  const dateFilter = `after:${formatDateForGmail(daysBack)}`;

  // Search for common bill-related terms
  const billTerms = [
    'bill',
    'invoice',
    'statement',
    'payment due',
    'amount due',
    'balance due',
    'pay now',
    'autopay',
  ];

  const subjectQuery = billTerms.map(term => `subject:"${term}"`).join(' OR ');

  return `(${subjectQuery}) ${dateFilter}`;
}

function formatDateForGmail(daysBack: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysBack);
  return date.toISOString().split('T')[0].replace(/-/g, '/');
}

export async function scanEmailsForBills(
  accessToken: string,
  options: { daysBack?: number; maxEmails?: number } = {}
): Promise<ScannedBill[]> {
  const { daysBack = 30, maxEmails = 100 } = options;

  const query = buildBillSearchQuery(daysBack);
  const messages = await searchEmails(accessToken, query, maxEmails);

  const scannedBills: ScannedBill[] = [];

  for (const message of messages) {
    const parsed = parseBillEmail(message);

    // Only include if we have some confidence it's actually a bill
    if (parsed.confidence > 0.3) {
      scannedBills.push({
        emailId: message.id,
        emailSubject: message.subject,
        emailFrom: message.from,
        emailDate: message.date,
        emailSnippet: message.snippet,
        parsed,
      });
    }
  }

  // Sort by confidence (highest first)
  scannedBills.sort((a, b) => b.parsed.confidence - a.parsed.confidence);

  return scannedBills;
}
