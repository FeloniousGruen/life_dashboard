// Use require for pdf-parse v1.x compatibility with Next.js
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse');

/**
 * Extract text content from a PDF buffer
 * @param buffer - The PDF file as a Buffer
 * @returns Extracted text (limited to first 5000 chars to avoid overwhelming LLM)
 */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const data = await pdfParse(buffer);
    // Limit to first 5000 chars to avoid overwhelming LLM context
    return data.text.slice(0, 5000).trim();
  } catch (error) {
    console.error('PDF extraction failed:', error);
    return '';
  }
}
