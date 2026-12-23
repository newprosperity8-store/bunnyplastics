import { CONTACT } from '../constants/site';
import type { QuoteItem } from '../lib/quote';

export const RECIPIENT_EMAIL = CONTACT.email;

/** The first line of every message a customer sends us. */
export const GREETING = 'Hello, Bunny Plastic Products!';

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

/** The details the customer filled in, one "Label: value" line each. */
const customerLines = (details: QuoteCustomerDetails) => ([
  ['Name', details.name],
  ['Company', details.company],
  ['Contact Info', details.contact],
  ['Location/Address', details.location],
  ['Additional Notes', details.notes],
] as const)
  .map(([label, value]) => [label, sanitizeText(value)])
  .filter(([, value]) => value)
  .map(([label, value]) => `${label}: ${value}`);

/**
 * Generates structured, readable quote email body text listing all items in the quote list.
 */
export function generateQuoteEmailBody(items: QuoteItem[], details?: QuoteCustomerDetails): string {
  if (!items || items.length === 0) {
    return `${GREETING}\n\nI am interested in requesting a quote for your products.\n\nThank you!`;
  }

  const itemListFormatted = items.map((item, index) => {
    const codeStr = item.code ? ` (Product Code: ${sanitizeText(item.code)})` : '';
    const colorStr = item.color ? `\n   - Color: ${sanitizeText(item.color)}` : '';
    const sizeStr = item.size ? `\n   - Size: ${sanitizeText(item.size)}` : '';
    const qtyStr = `\n   - Quantity: ${sanitizeText(formatUnits(item.qty))}`;
    
    return `${index + 1}. ${sanitizeText(item.name)}${codeStr}${colorStr}${sizeStr}${qtyStr}`;
  }).join('\n\n');

  const lines = details ? customerLines(details) : [];
  const customerSection = lines.length ? `\n\n--- Customer Details ---\n${lines.join('\n')}` : '';

  return `${GREETING}

I am interested in requesting a quote for the following product(s) in my quote list:

${itemListFormatted}${customerSection}

Please reply with pricing, product availability, and ordering instructions.

Thank you!`;
}

/** Messenger refuses a pre-filled text longer than 2,083 characters, counted the way it is written in the link. */
const MESSENGER_LIMIT = 2083;

const encodeForMessenger = (text: string) => encodeURIComponent(text).replaceAll("'", '%27');

/** The quote request as a chat message: shorter than the email, one line of choices under each product. */
export function generateMessengerText(items: QuoteItem[], details: QuoteCustomerDetails, shown = items.length): string {
  const products = items.slice(0, shown).map((item, index) => {
    const code = item.code ? ` (Code ${sanitizeText(item.code)})` : '';
    const choices = [item.color, item.size, formatUnits(item.qty)].filter((value) => value !== undefined && value !== '');
    return `${index + 1}. ${sanitizeText(item.name)}${code}\n    ${choices.map((value) => sanitizeText(String(value))).join(' | ')}`;
  });
  const hidden = items.length - shown;
  if (hidden > 0) products.push(`+ ${hidden} more product${hidden === 1 ? '' : 's'}. I will paste my full list next.`);

  return `${GREETING}

I would like to request a quote for:

${products.join('\n')}

MY DETAILS
${customerLines(details).join('\n')}

Please send me the price, availability and how to order. Thank you!`;
}

/** Opens a chat with our Facebook page, already filled in with as much of the quote request as fits in a link. */
export function generateMessengerUrl(items: QuoteItem[], details: QuoteCustomerDetails): string {
  for (let shown = items.length; shown >= 0; shown--) {
    const text = encodeForMessenger(generateMessengerText(items, details, shown));
    if (text.length <= MESSENGER_LIMIT) return `${CONTACT.messenger}?text=${text}`;
  }
  return `${CONTACT.messenger}?text=${encodeForMessenger(`${GREETING}\n\nI would like to request a quote. I will paste my full list next.`)}`;
}

/** Creates a direct web Gmail composition link. */
export function generateGmailWebUrl(items: QuoteItem[], details?: QuoteCustomerDetails): string {
  const subject = `Quote Request - BunnyPlastics (${items.length} item${items.length === 1 ? '' : 's'})`;
  const body = generateQuoteEmailBody(items, details);
  
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(RECIPIENT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
