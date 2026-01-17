import { Ollama } from 'ollama';

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'mistral:7b';

const ollama = new Ollama({ host: OLLAMA_HOST });

export interface BillClassification {
  isBill: boolean;
  confidence: number;
  billerName: string | null;
  amount: number | null;
  dueDate: string | null;
  category: string | null;
  reasoning: string;
}

const CLASSIFICATION_PROMPT = `You are a bill/invoice classifier. Your ONLY job is to identify UNPAID bills that require the recipient to take payment action.

THE KEY QUESTION: Does this email ask the recipient to PAY money they haven't paid yet?

EMAIL SUBJECT: {subject}
FROM: {from}
DATE: {date}

EMAIL BODY:
{body}

{attachmentSection}

=== CRITICAL: THESE ARE NOT BILLS (set isBill: false) ===

PAYMENT CONFIRMATIONS - The payment has ALREADY been made:
- "Payment received" / "Payment confirmed" / "Payment successful"
- "Thank you for your payment" / "We received your payment"
- "Transaction complete" / "Transaction successful"
- "Your payment of $X has been processed"
- "Receipt for your payment" / "Payment receipt"
- "You paid $X" / "Successfully paid"
- Any email confirming money was ALREADY taken/received

PURCHASE RECEIPTS - Already paid at time of purchase:
- "Thank you for your order" / "Order confirmation"
- "Receipt for your purchase"
- Receipts from stores, restaurants, online purchases

OTHER NON-BILLS:
- Shipping/delivery notifications
- Password resets, security alerts
- Marketing emails, promotions, newsletters
- Account statements showing $0 due
- Refund confirmations

=== THESE ARE BILLS (set isBill: true) ===

ONLY classify as a bill if the email:
- Requests future payment action ("Please pay", "Payment due", "Amount due")
- Shows an outstanding balance that needs to be paid
- Is an invoice requesting payment for services/products not yet paid for
- Is a utility bill, credit card statement, or loan statement showing amount owed

Examples of real bills:
- "Your bill is ready - Amount due: $150"
- "Invoice #123 - Payment due by [date]"
- "Your monthly statement - Balance due: $500"
- "Please pay your outstanding balance"

CRITICAL RULES FOR AMOUNT:
- If you cannot find a specific dollar/currency amount, set "amount" to null
- NEVER guess or make up an amount - only extract amounts explicitly stated
- Do NOT use placeholder values like 123.45 - use null if unknown

RESPOND WITH ONLY THIS JSON (no other text):
{
  "isBill": true or false,
  "confidence": 0.0 to 1.0,
  "billerName": "Company Name" or null,
  "amount": null if not found, otherwise the exact number from the email (no currency symbol),
  "dueDate": "YYYY-MM-DD" or null,
  "category": "utilities" | "communications" | "insurance" | "credit card" | "subscription" | "mortgage" | "loan" | "healthcare" | "other" or null,
  "reasoning": "Brief 1-sentence explanation - state whether this requests FUTURE payment or confirms PAST payment"
}`;

/**
 * Check if Ollama is available and running
 */
export async function isOllamaAvailable(): Promise<boolean> {
  try {
    await ollama.list();
    return true;
  } catch {
    return false;
  }
}

/**
 * Get list of available models
 */
export async function getAvailableModels(): Promise<string[]> {
  try {
    const response = await ollama.list();
    return response.models.map(m => m.name);
  } catch {
    return [];
  }
}

/**
 * Classify an email using the local Ollama LLM
 */
export async function classifyBillWithLLM(
  subject: string,
  from: string,
  date: Date,
  body: string,
  attachmentText?: string
): Promise<BillClassification> {
  const attachmentSection = attachmentText
    ? `ATTACHMENT TEXT (extracted from PDF):\n${attachmentText}`
    : 'NO ATTACHMENTS';

  const prompt = CLASSIFICATION_PROMPT
    .replace('{subject}', subject)
    .replace('{from}', from)
    .replace('{date}', date.toLocaleDateString())
    .replace('{body}', body.slice(0, 3000)) // Limit body to avoid context overflow
    .replace('{attachmentSection}', attachmentSection);

  try {
    const response = await ollama.generate({
      model: OLLAMA_MODEL,
      prompt,
      format: 'json',
      options: {
        temperature: 0, // Deterministic for classification
        num_predict: 500, // Limit response length
      },
    });

    const result = JSON.parse(response.response);

    // Validate and normalize the response
    return {
      isBill: Boolean(result.isBill),
      confidence: Math.max(0, Math.min(1, Number(result.confidence) || 0)),
      billerName: result.billerName || null,
      amount: typeof result.amount === 'number' ? result.amount : null,
      dueDate: result.dueDate || null,
      category: result.category || null,
      reasoning: result.reasoning || 'No reasoning provided',
    };
  } catch (error) {
    console.error('LLM classification failed:', error);
    // Return a default "unknown" classification on error
    return {
      isBill: false,
      confidence: 0,
      billerName: null,
      amount: null,
      dueDate: null,
      category: null,
      reasoning: `Classification error: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}
