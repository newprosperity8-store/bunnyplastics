import { CONTACT } from '../constants/site';
import type { QuoteItem } from '../lib/quote';

export const RECIPIENT_EMAIL = CONTACT.email;

/**
 * Security layer: Sanitizes user input against CRLF injection, XSS, and header tampering.
 */
export function sanitizeText(input: string): string {
  if (!input) return '';
  return input
    .replace(/[\r\n]+/g, ' ') // Strip CRLF to prevent SMTP header injection
    .replace(/<[^>]*>/g, '')  // Strip HTML tags to prevent XSS/injection
    .trim();
}

export interface QuoteCustomerDetails {
  name: string;
  company: string;
  contact: string;
  location: string;
  notes: string;
}

/** "250 units" for an exact number, "101 - 1000 units" for a range picked on the product page. */
export const formatUnits = (qty: number | string) => `${typeof qty === 'number' ? qty.toLocaleString('en-PH') : qty} units`;

/**
 * Generates structured, readable quote email body text listing all items in the quote list.
 */
export function generateQuoteEmailBody(items: QuoteItem[], details?: QuoteCustomerDetails): string {
  if (!items || items.length === 0) {
    return 'Hi BunnyPlastics Team,\n\nI am interested in requesting a quote for your products.\n\nThank you!';
  }

  const itemListFormatted = items.map((item, index) => {
    const codeStr = item.code ? ` (Product Code: ${sanitizeText(item.code)})` : '';
    const colorStr = item.color ? `\n   - Color: ${sanitizeText(item.color)}` : '';
    const sizeStr = item.size ? `\n   - Size: ${sanitizeText(item.size)}` : '';
    const qtyStr = `\n   - Quantity: ${sanitizeText(formatUnits(item.qty))}`;
    
    return `${index + 1}. ${sanitizeText(item.name)}${codeStr}${colorStr}${sizeStr}${qtyStr}`;
  }).join('\n\n');

  const customerLines = details
    ? ([
        ['Name', details.name],
        ['Company', details.company],
        ['Contact Info', details.contact],
        ['Location/Address', details.location],
        ['Additional Notes', details.notes],
      ] as const)
        .map(([label, value]) => [label, sanitizeText(value)])
        .filter(([, value]) => value)
        .map(([label, value]) => `\n${label}: ${value}`)
    : [];
  const customerSection = customerLines.length ? `\n\n--- Customer Details ---${customerLines.join('')}` : '';

  return `Hi BunnyPlastics Team,

I am interested in requesting a quote for the following product(s) in my quote list:

${itemListFormatted}${customerSection}

Please reply with pricing, product availability, and ordering instructions.

Thank you!`;
}

/**
 * Creates mailto link with URL encoding for security and standards compliance.
 */
export function generateMailtoUrl(items: QuoteItem[], details?: QuoteCustomerDetails): string {
  const subject = `Quote Request - BunnyPlastics (${items.length} item${items.length === 1 ? '' : 's'})`;
  const body = generateQuoteEmailBody(items, details);
  
  return `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Creates a direct web Gmail composition link for browsers/desktop fallback.
 */
export function generateGmailWebUrl(items: QuoteItem[], details?: QuoteCustomerDetails): string {
  const subject = `Quote Request - BunnyPlastics (${items.length} item${items.length === 1 ? '' : 's'})`;
  const body = generateQuoteEmailBody(items, details);
  
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(RECIPIENT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
