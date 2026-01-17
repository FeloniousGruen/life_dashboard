import { google } from 'googleapis';
import { getOAuth2Client } from './oauth';

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: Date;
  snippet: string;
  body: string;
}

export function getGmailClient(accessToken: string) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.gmail({ version: 'v1', auth: oauth2Client });
}

export async function searchEmails(
  accessToken: string,
  query: string,
  maxResults: number = 50
): Promise<GmailMessage[]> {
  const gmail = getGmailClient(accessToken);

  // Search for messages matching the query
  const listResponse = await gmail.users.messages.list({
    userId: 'me',
    q: query,
    maxResults,
  });

  const messageIds = listResponse.data.messages || [];
  const messages: GmailMessage[] = [];

  // Fetch full message details for each
  for (const { id } of messageIds) {
    if (!id) continue;

    try {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id,
        format: 'full',
      });

      const headers = msg.data.payload?.headers || [];
      const subject = headers.find(h => h.name?.toLowerCase() === 'subject')?.value || '';
      const from = headers.find(h => h.name?.toLowerCase() === 'from')?.value || '';
      const dateStr = headers.find(h => h.name?.toLowerCase() === 'date')?.value || '';

      // Extract body text
      const body = extractBody(msg.data.payload);

      messages.push({
        id,
        threadId: msg.data.threadId || '',
        subject,
        from,
        date: new Date(dateStr),
        snippet: msg.data.snippet || '',
        body,
      });
    } catch (error) {
      console.error(`Failed to fetch message ${id}:`, error);
    }
  }

  return messages;
}

function extractBody(payload: any): string {
  if (!payload) return '';

  // If the payload has a body with data, decode it
  if (payload.body?.data) {
    return decodeBase64(payload.body.data);
  }

  // If there are parts, recursively search for text content
  if (payload.parts) {
    for (const part of payload.parts) {
      // Prefer text/plain over text/html
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64(part.body.data);
      }
    }
    // Fall back to text/html if no plain text
    for (const part of payload.parts) {
      if (part.mimeType === 'text/html' && part.body?.data) {
        return stripHtml(decodeBase64(part.body.data));
      }
    }
    // Check nested parts
    for (const part of payload.parts) {
      const nested = extractBody(part);
      if (nested) return nested;
    }
  }

  return '';
}

function decodeBase64(data: string): string {
  // Gmail uses URL-safe base64
  const decoded = Buffer.from(data, 'base64url').toString('utf-8');
  return decoded;
}

function stripHtml(html: string): string {
  // Basic HTML stripping - remove tags and decode common entities
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
