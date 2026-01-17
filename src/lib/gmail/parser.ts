import { GmailMessage } from './client';

export interface ParsedBill {
  billerName: string | null;
  amount: number | null;
  dueDate: Date | null;
  category: string | null;
  confidence: number; // 0-1
  parseErrors: string[]; // What we couldn't parse
}

// Known biller patterns for categorization
const BILLER_PATTERNS: { pattern: RegExp; category: string; name?: string }[] = [
  // Utilities
  { pattern: /electric|power|energy|pge|edison|duke energy/i, category: 'utilities' },
  { pattern: /gas|natural gas/i, category: 'utilities' },
  { pattern: /water|sewer|sewage/i, category: 'utilities' },
  { pattern: /trash|waste|garbage|recycl/i, category: 'utilities' },

  // Communications
  { pattern: /verizon/i, category: 'communications', name: 'Verizon' },
  { pattern: /at&t|att\b/i, category: 'communications', name: 'AT&T' },
  { pattern: /t-mobile|tmobile/i, category: 'communications', name: 'T-Mobile' },
  { pattern: /xfinity|comcast/i, category: 'communications', name: 'Xfinity' },
  { pattern: /spectrum/i, category: 'communications', name: 'Spectrum' },
  { pattern: /cox\s*(communication)?/i, category: 'communications', name: 'Cox' },

  // Insurance
  { pattern: /geico/i, category: 'insurance', name: 'GEICO' },
  { pattern: /progressive/i, category: 'insurance', name: 'Progressive' },
  { pattern: /allstate/i, category: 'insurance', name: 'Allstate' },
  { pattern: /state farm/i, category: 'insurance', name: 'State Farm' },
  { pattern: /liberty mutual/i, category: 'insurance', name: 'Liberty Mutual' },
  { pattern: /insurance/i, category: 'insurance' },

  // Credit Cards
  { pattern: /chase/i, category: 'credit card', name: 'Chase' },
  { pattern: /citi|citibank/i, category: 'credit card', name: 'Citi' },
  { pattern: /amex|american express/i, category: 'credit card', name: 'American Express' },
  { pattern: /capital one/i, category: 'credit card', name: 'Capital One' },
  { pattern: /discover/i, category: 'credit card', name: 'Discover' },
  { pattern: /bank of america/i, category: 'credit card', name: 'Bank of America' },
  { pattern: /wells fargo/i, category: 'credit card', name: 'Wells Fargo' },

  // Subscriptions
  { pattern: /netflix/i, category: 'subscription', name: 'Netflix' },
  { pattern: /spotify/i, category: 'subscription', name: 'Spotify' },
  { pattern: /hulu/i, category: 'subscription', name: 'Hulu' },
  { pattern: /disney\+|disneyplus/i, category: 'subscription', name: 'Disney+' },
  { pattern: /amazon prime/i, category: 'subscription', name: 'Amazon Prime' },
  { pattern: /apple\s*(music|tv|one)/i, category: 'subscription' },
  { pattern: /youtube\s*(premium|tv)/i, category: 'subscription' },
  { pattern: /hbo\s*(max)?/i, category: 'subscription', name: 'HBO Max' },

  // Mortgage/Loans
  { pattern: /mortgage/i, category: 'mortgage' },
  { pattern: /loan\s*(payment|statement)/i, category: 'loan' },

  // Healthcare
  { pattern: /health|medical|dental|vision|pharmacy|cvs|walgreens/i, category: 'healthcare' },
];

// Amount extraction patterns
const AMOUNT_PATTERNS = [
  /(?:amount\s*due|total\s*due|balance\s*due|total\s*amount|pay\s*this\s*amount)[:\s]*\$?\s*([\d,]+\.?\d*)/i,
  /(?:you\s*owe|please\s*pay)[:\s]*\$?\s*([\d,]+\.?\d*)/i,
  /\$\s*([\d,]+\.\d{2})(?:\s*(?:due|owed|total|balance))/i,
  /(?:pay|payment\s*of)\s*\$?\s*([\d,]+\.?\d*)/i,
  /(?:minimum\s*payment)[:\s]*\$?\s*([\d,]+\.?\d*)/i,
  /(?:new\s*balance|current\s*balance)[:\s]*\$?\s*([\d,]+\.?\d*)/i,
];

// Due date extraction patterns
const DUE_DATE_PATTERNS = [
  /(?:due\s*date|payment\s*due|due\s*by|pay\s*by)[:\s]*(\w+\s+\d{1,2},?\s*\d{4})/i,
  /(?:due\s*date|payment\s*due|due\s*by|pay\s*by)[:\s]*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
  /(?:due|by)\s+(\w+\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?)/i,
  /(\w+\s+\d{1,2},?\s*\d{4})\s*(?:due\s*date|is\s*due)/i,
];

export function parseBillEmail(message: GmailMessage): ParsedBill {
  const result: ParsedBill = {
    billerName: null,
    amount: null,
    dueDate: null,
    category: null,
    confidence: 0,
    parseErrors: [],
  };

  const textToSearch = `${message.from} ${message.subject} ${message.body}`;

  // Extract biller name and category
  const billerInfo = extractBillerInfo(message.from, message.subject);
  result.billerName = billerInfo.name;
  result.category = billerInfo.category;

  // Extract amount
  result.amount = extractAmount(textToSearch);
  if (result.amount === null) {
    result.parseErrors.push('Could not extract amount');
  }

  // Extract due date
  result.dueDate = extractDueDate(textToSearch);
  if (result.dueDate === null) {
    result.parseErrors.push('Could not extract due date');
  }

  // Calculate confidence score
  result.confidence = calculateConfidence(result, message);

  return result;
}

function extractBillerInfo(from: string, subject: string): { name: string | null; category: string | null } {
  const searchText = `${from} ${subject}`;

  for (const { pattern, category, name } of BILLER_PATTERNS) {
    if (pattern.test(searchText)) {
      // Extract name from email address if not provided
      const extractedName = name || extractNameFromEmail(from);
      return { name: extractedName, category };
    }
  }

  // Fall back to extracting name from email
  return { name: extractNameFromEmail(from), category: null };
}

function extractNameFromEmail(from: string): string | null {
  // Try to extract display name: "Company Name <email@example.com>"
  const displayMatch = from.match(/^"?([^"<]+)"?\s*</);
  if (displayMatch) {
    return displayMatch[1].trim();
  }

  // Try to extract from email domain: noreply@companyname.com
  const emailMatch = from.match(/@([^.]+)\./);
  if (emailMatch) {
    // Capitalize first letter
    const domain = emailMatch[1];
    return domain.charAt(0).toUpperCase() + domain.slice(1);
  }

  return null;
}

function extractAmount(text: string): number | null {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const amountStr = match[1].replace(/,/g, '');
      const amount = parseFloat(amountStr);
      if (!isNaN(amount) && amount > 0 && amount < 100000) {
        return amount;
      }
    }
  }
  return null;
}

function extractDueDate(text: string): Date | null {
  for (const pattern of DUE_DATE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const dateStr = match[1];
      const parsed = parseFlexibleDate(dateStr);
      if (parsed && isReasonableDate(parsed)) {
        return parsed;
      }
    }
  }
  return null;
}

function parseFlexibleDate(dateStr: string): Date | null {
  // Try various date formats
  const formats = [
    // "January 15, 2024" or "January 15 2024"
    /^(\w+)\s+(\d{1,2}),?\s*(\d{4})$/,
    // "01/15/2024" or "01-15-2024"
    /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/,
    // "January 15" (assume current/next year)
    /^(\w+)\s+(\d{1,2})(?:st|nd|rd|th)?$/,
  ];

  for (const format of formats) {
    const match = dateStr.match(format);
    if (match) {
      try {
        // Full date with year
        if (match[3] && match[3].length === 4) {
          const date = new Date(`${match[1]} ${match[2]}, ${match[3]}`);
          if (!isNaN(date.getTime())) return date;
        }
        // Numeric format
        if (/^\d+$/.test(match[1])) {
          let year = match[3];
          if (year.length === 2) {
            year = '20' + year;
          }
          const date = new Date(parseInt(year), parseInt(match[1]) - 1, parseInt(match[2]));
          if (!isNaN(date.getTime())) return date;
        }
        // Month name without year - assume upcoming
        if (!match[3]) {
          const currentYear = new Date().getFullYear();
          let date = new Date(`${match[1]} ${match[2]}, ${currentYear}`);
          // If date is in the past, assume next year
          if (date < new Date()) {
            date = new Date(`${match[1]} ${match[2]}, ${currentYear + 1}`);
          }
          if (!isNaN(date.getTime())) return date;
        }
      } catch {
        continue;
      }
    }
  }
  return null;
}

function isReasonableDate(date: Date): boolean {
  const now = new Date();
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const oneYearFromNow = new Date(now);
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

  return date >= sixMonthsAgo && date <= oneYearFromNow;
}

function calculateConfidence(parsed: ParsedBill, message: GmailMessage): number {
  let score = 0;
  const factors: number[] = [];

  // Has recognized biller (+0.3)
  if (parsed.billerName && parsed.category) {
    factors.push(0.3);
  } else if (parsed.billerName) {
    factors.push(0.15);
  }

  // Has amount (+0.3)
  if (parsed.amount !== null) {
    factors.push(0.3);
  }

  // Has due date (+0.2)
  if (parsed.dueDate !== null) {
    factors.push(0.2);
  }

  // Subject contains strong bill keywords (+0.2)
  const strongKeywords = /\b(bill|invoice|statement|payment due|amount due)\b/i;
  if (strongKeywords.test(message.subject)) {
    factors.push(0.2);
  }

  score = factors.reduce((sum, f) => sum + f, 0);

  // Cap at 1.0
  return Math.min(score, 1);
}
