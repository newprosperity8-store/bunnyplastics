import { describe, expect, it } from 'vitest';
import { formatUnits, generateQuoteEmailBody, type QuoteCustomerDetails } from './quoteEmail';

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
