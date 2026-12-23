import { describe, expect, it } from 'vitest';
import { formatUnits, generateMessengerText, generateMessengerUrl, generateQuoteEmailBody, type QuoteCustomerDetails } from './quoteEmail';

const details: QuoteCustomerDetails = {
  name: 'Maria Santos',
  company: 'Santos General Merchandise',
  contact: '09171234567',
  location: 'Quezon City',
  notes: '',
};

const item = { id: 'chairs-101-Blue', productId: 'chairs-101', name: 'Dimple Chair', code: '101', color: 'Blue', image: '' };

describe('formatUnits', () => {
  it('writes typed numbers with thousands separators', () => {
    expect(formatUnits(1500)).toBe('1,500 units');
  });

  it('keeps a picked range as it is', () => {
    expect(formatUnits('101 - 1000')).toBe('101 - 1000 units');
  });
});

describe('generateQuoteEmailBody', () => {
  it('lists each product with its quantity in units', () => {
    const body = generateQuoteEmailBody([{ ...item, qty: 250 }], details);
    expect(body).toMatch(/^Hello, Bunny Plastic Products!\n/);
    expect(body).toContain('1. Dimple Chair (Product Code: 101)');
    expect(body).toContain('- Quantity: 250 units');
  });

  it('includes the company and leaves out empty optional notes', () => {
    const body = generateQuoteEmailBody([{ ...item, qty: '0-100' }], details);
    expect(body).toContain('Company: Santos General Merchandise');
    expect(body).not.toContain('Additional Notes');
  });

  it('strips line breaks and tags from what the buyer typed', () => {
    const body = generateQuoteEmailBody([{ ...item, qty: 5 }], { ...details, company: 'Acme\r\nBcc: x@y.z <b>Co</b>' });
    expect(body).toContain('Company: Acme Bcc: x@y.z Co');
  });
});

describe('Messenger quote request', () => {
  const readText = (url: string) => new URL(url).searchParams.get('text')!;

  it('opens our page with the whole message filled in', () => {
    const items = [{ ...item, size: 'Large', qty: 250 }];
    const url = generateMessengerUrl(items, details);
    expect(url).toMatch(/^https:\/\/m\.me\/bunnyplasticproducts\?text=/);
    expect(readText(url)).toBe(generateMessengerText(items, details));
    expect(readText(url)).toMatch(/^Hello, Bunny Plastic Products!\n/);
    expect(readText(url)).toContain('1. Dimple Chair (Code 101)\n    Blue | Large | 250 units');
    expect(readText(url)).toContain('Company: Santos General Merchandise');
  });

  it('stays within the length Messenger allows and says what was left out', () => {
    const items = Array.from({ length: 60 }, () => ({ ...item, qty: 250 }));
    const url = generateMessengerUrl(items, details);
    expect(url.split('?text=')[1].length).toBeLessThanOrEqual(2083);
    const listed = readText(url).match(/Dimple Chair/g)!.length;
    expect(listed).toBeGreaterThan(5);
    expect(readText(url)).toContain(`+ ${60 - listed} more products. I will paste my full list next.`);
    expect(generateMessengerText(items, details).match(/Dimple Chair/g)).toHaveLength(60);
  });

  it('still opens with a greeting when the details alone are too long', () => {
    const url = generateMessengerUrl([{ ...item, qty: 1 }], { ...details, notes: '\u00f1'.repeat(200), company: '\u00f1'.repeat(200) });
    expect(url.split('?text=')[1].length).toBeLessThanOrEqual(2083);
    expect(readText(url)).toContain('Hello, Bunny Plastic Products!');
  });
});
