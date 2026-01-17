import { GmailMessage } from './client';

/**
 * Hard-negative patterns - ONLY reject when we are 100% certain it's NOT a bill
 * These patterns are intentionally conservative to avoid false negatives
 */
const HARD_NEGATIVE_PATTERNS = [
  // Shipping notifications - very specific patterns
  /your (order|package|shipment) has shipped/i,
  /tracking (number|#|info)/i,
  /out for delivery/i,
  /delivered to/i,

  // Security/account alerts - very specific
  /password reset/i,
  /verify your email/i,
  /sign-?in (alert|notification)/i,
  /new device (signed|logged) in/i,
  /suspicious (activity|login)/i,

  // Marketing - require BOTH discount language AND call to action
  /(\d+%\s*off|save\s*\$\d+).{0,50}(shop now|act now|limited time|sale ends)/i,

  // Completed refunds
  /refund.{0,30}(processed|issued|complete|successful)/i,
  /your refund of \$/i,

  // Order confirmations (already paid)
  /thank you for your (order|purchase)/i,
  /order (confirmation|confirmed)/i,
  /payment (successful|confirmed|received)/i,

  // Receipts (already paid - not bills)
  /receipt for your (payment|purchase|order)/i,
  /your receipt from/i,  // "Your receipt from [Company]"
  /payment receipt/i,
  /you paid \$/i,
  /successfully paid/i,
  /payment of .{0,20}\$.{0,20}(was|has been) (received|processed)/i,

  // Payment confirmations (already paid - not bills)
  /your payment (of|for) .{0,30}(has been|was) (received|confirmed|processed)/i,
  /we('ve| have) received your payment/i,
  /payment confirmed/i,
  /transaction (complete|successful)/i,
  /thank you for (your )?paying/i,
  /payment.{0,20}(complete|processed|went through)/i,
  /charged.{0,30}(to your|your card|successfully)/i,
  /your (card|account) (was|has been) charged/i,
  /we.{0,10}charged your/i,

  // Auto-pay confirmations (already paid)
  /auto-?pay.{0,30}(processed|complete|successful)/i,
  /automatic payment.{0,30}(processed|complete|successful|made)/i,
  /scheduled payment.{0,20}(processed|complete|successful)/i,

  // NOTE: Removed newsletter patterns (unsubscribe, view in browser) as they
  // appear in the footer of legitimate bills too
];

/**
 * Check if an email is definitely NOT a bill based on hard-negative patterns
 * Returns the rejection reason if rejected, null if it might be a bill
 */
export function isDefinitelyNotBill(message: GmailMessage): string | null {
  const textToCheck = `${message.subject} ${message.body.slice(0, 1000)}`;

  for (const pattern of HARD_NEGATIVE_PATTERNS) {
    if (pattern.test(textToCheck)) {
      return `Matches hard-negative pattern: ${pattern.source.slice(0, 40)}...`;
    }
  }

  return null;
}

/**
 * Check if an email body has enough bill-related info that we don't need PDF extraction
 */
export function hasEnoughBillInfo(body: string): boolean {
  // Check for amount pattern - support multiple currencies ($, £, €, ¥)
  const hasAmount = /[$£€¥][\d,]+\.?\d{0,2}/.test(body);

  // Check for due date pattern - including simple "Due [date]" format
  const hasDueDate = /due.{0,20}(date|by)|pay.{0,10}by|\bdue\s+\w+\s+\d/i.test(body);

  // If we have both, no need to extract PDF
  return hasAmount && hasDueDate;
}

// ============================================================
// LEGACY REGEX PARSER - Used as fallback when Ollama is unavailable
// ============================================================

export interface ParsedBill {
  billerName: string | null;
  amount: number | null;
  dueDate: Date | null;
  category: string | null;
  confidence: number;
  parseErrors: string[];
  rejectionReason: string | null;
}

// Known biller domains for legacy mode
const KNOWN_BILLER_DOMAINS: { domain: string; name: string; category: string }[] = [
  // Utilities
  { domain: 'pge.com', name: 'PG&E', category: 'utilities' },
  { domain: 'sce.com', name: 'SCE', category: 'utilities' },
  { domain: 'sdge.com', name: 'SDG&E', category: 'utilities' },
  { domain: 'duke-energy.com', name: 'Duke Energy', category: 'utilities' },
  { domain: 'coned.com', name: 'Con Edison', category: 'utilities' },

  // Communications
  { domain: 'verizon', name: 'Verizon', category: 'communications' },
  { domain: 'att.com', name: 'AT&T', category: 'communications' },
  { domain: 't-mobile', name: 'T-Mobile', category: 'communications' },
  { domain: 'xfinity.com', name: 'Xfinity', category: 'communications' },
  { domain: 'comcast', name: 'Comcast', category: 'communications' },

  // Credit Cards / Banks
  { domain: 'chase.com', name: 'Chase', category: 'credit card' },
  { domain: 'citi.com', name: 'Citi', category: 'credit card' },
  { domain: 'americanexpress', name: 'American Express', category: 'credit card' },
  { domain: 'capitalone', name: 'Capital One', category: 'credit card' },
  { domain: 'discover.com', name: 'Discover', category: 'credit card' },

  // Subscriptions
  { domain: 'netflix.com', name: 'Netflix', category: 'subscription' },
  { domain: 'spotify.com', name: 'Spotify', category: 'subscription' },
  { domain: 'apple.com', name: 'Apple', category: 'subscription' },
  { domain: 'google.com', name: 'Google', category: 'subscription' },

  // Payment Processors (often send invoices on behalf of businesses)
  { domain: 'stripe.com', name: 'Stripe Invoice', category: 'other' },
  { domain: 'paypal.com', name: 'PayPal', category: 'other' },
  { domain: 'square.com', name: 'Square', category: 'other' },
  { domain: 'venmo.com', name: 'Venmo', category: 'other' },
];

// Positive bill signals for legacy mode
const BILL_SIGNALS = [
  /\b(your .* bill is ready|bill is now available)\b/i,
  /\b(statement is ready|view your statement)\b/i,
  /\b(payment due|amount due|balance due)\b/i,
  /\b(autopay scheduled|automatic payment)\b/i,
  /\b(invoice #|invoice from|new invoice)\b/i,
  /^invoice:/i,  // Subject starts with "Invoice:"
  /invoice.{0,10}(INV-|#)\w+/i,  // "Invoice: INV-XXXXX" or "Invoice #XXXXX"
  /\bstatement.{0,10}(no\.|number|#)/i,  // "Statement No." or "Statement #"
  /\bbattels\b/i,  // UK university bills
  /\bpast due\b/i,  // Overdue bills
  /\bdays? (past )?due\b/i,  // "X days past due"
];

// Amount extraction - prioritize bill-specific contexts, then fall back to general
const AMOUNT_PATTERNS = [
  // High priority: amounts with bill-specific keywords
  // "Amount due: $X" or "Total due: $X" or "Balance due: $X"
  /(?:amount|total|balance)\s*(?:due|owed)[:\s]*[$£€¥]?\s*([\d,]+\.\d{2})/i,
  // "$X due" or "$X owed" or "$X total"
  /[$£€¥]\s*([\d,]+\.\d{2})\s*(?:due|owed|total)/i,
  // "Pay $X" or "Please pay $X"
  /(?:please\s+)?pay\s*[$£€¥]\s*([\d,]+\.\d{2})/i,
  // "Invoice total: $X" or "Invoice amount: $X" or just "Invoice: $X"
  /invoice\s*(?:total|amount|for)?[:\s]*[$£€¥]\s*([\d,]+\.\d{2})/i,
  // "New balance: $X" or "Current balance: $X"
  /(?:new|current)\s*balance[:\s]*[$£€¥]?\s*([\d,]+\.\d{2})/i,
  // "Your bill is $X" or "Your statement is $X"
  /your\s*(?:bill|statement)\s*(?:is|:)\s*[$£€¥]?\s*([\d,]+\.\d{2})/i,

  // Medium priority: standalone currency amounts (but only reasonable bill amounts $1-$10k)
  // This catches "£50.66" style amounts when other patterns don't match
  /[$£€¥]([\d,]+\.\d{2})/,
];

// Due date extraction
const DUE_DATE_PATTERNS = [
  /(?:due\s*date|payment\s*due|due\s*by|pay\s*by)[:\s]*(\w+\s+\d{1,2},?\s*\d{4})/i,
  /(?:due\s*date|due\s*by|pay\s*by)[:\s]*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  // Simple "Due [Month Day, Year]" format (e.g., "Due September 1, 2025")
  /\bdue\s+(\w+\s+\d{1,2},?\s*\d{4})/i,
];

/**
 * Legacy regex-based bill parser - used when Ollama is unavailable
 */
export function parseBillEmail(message: GmailMessage): ParsedBill {
  const result: ParsedBill = {
    billerName: null,
    amount: null,
    dueDate: null,
    category: null,
    confidence: 0,
    parseErrors: [],
    rejectionReason: null,
  };

  // Check hard negatives first
  const rejectionReason = isDefinitelyNotBill(message);
  if (rejectionReason) {
    result.rejectionReason = rejectionReason;
    return result;
  }

  // Check for known biller
  const fromLower = message.from.toLowerCase();
  for (const biller of KNOWN_BILLER_DOMAINS) {
    if (fromLower.includes(biller.domain.toLowerCase())) {
      result.billerName = biller.name;
      result.category = biller.category;
      result.confidence += 0.4;
      break;
    }
  }

  // Check for positive bill signals
  const textToCheck = `${message.subject} ${message.body}`;
  for (const pattern of BILL_SIGNALS) {
    if (pattern.test(textToCheck)) {
      result.confidence += 0.2;
      break;
    }
  }

  // Extract amount with validation
  // Patterns are ordered by specificity - try bill-specific patterns first
  for (let i = 0; i < AMOUNT_PATTERNS.length; i++) {
    const pattern = AMOUNT_PATTERNS[i];
    const isGenericPattern = i === AMOUNT_PATTERNS.length - 1; // Last pattern is the generic fallback
    const match = textToCheck.match(pattern);
    if (match) {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      // Validate: must be positive, non-zero
      // Also reject amounts that look like dates (e.g., 12.25, 01.01)
      const looksLikeDate = /^(0?[1-9]|1[0-2])\.(0?[1-9]|[12]\d|3[01])$/.test(match[1]);

      // For generic pattern, be stricter: $1 - $10,000 (reasonable bill range)
      // For specific patterns, allow up to $50,000 (mortgages, etc.)
      const maxAmount = isGenericPattern ? 10000 : 50000;
      const minAmount = isGenericPattern ? 1 : 0.01;

      if (!isNaN(amount) && amount >= minAmount && amount <= maxAmount && !looksLikeDate) {
        result.amount = amount;
        result.confidence += 0.2;
        break;
      }
    }
  }
  if (result.amount === null) {
    result.parseErrors.push('Could not extract amount');
  }

  // Extract due date
  for (const pattern of DUE_DATE_PATTERNS) {
    const match = textToCheck.match(pattern);
    if (match) {
      const parsed = new Date(match[1]);
      if (!isNaN(parsed.getTime())) {
        result.dueDate = parsed;
        result.confidence += 0.15;
        break;
      }
    }
  }
  if (result.dueDate === null) {
    result.parseErrors.push('Could not extract due date');
  }

  // Extract biller name from email if not found
  if (!result.billerName) {
    const displayMatch = message.from.match(/^"?([^"<]+)"?\s*</);
    if (displayMatch) {
      const name = displayMatch[1].trim();
      if (!/^(no-?reply|notifications?|billing|alerts?)$/i.test(name)) {
        result.billerName = name;
      }
    }
  }

  // Cap confidence at 1.0
  result.confidence = Math.min(result.confidence, 1);

  return result;
}
