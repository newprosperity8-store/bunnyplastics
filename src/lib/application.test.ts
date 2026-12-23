import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';
import { applicationSchema, signApplication } from './application.server';

const SECRET = 'test-secret';
const details = {
  firstName: 'Niño', lastName: 'Dela Cruz', email: 'juan@example.com', landline: '', mobile: '+63 917 123 4567',
  storeName: "Juan's Store", region: 'National Capital Region', province: '', city: 'Caloocan', barangay: 'Barangay 1',
  storeAddress: '1 Test St', zipCode: '1400',
};
const permit = { data: 'AAAA', mimeType: 'image/jpeg', name: 'permit.jpg' };
const files = { mayorsPermit: permit, dtiRegistration: permit, businessPermit: permit };

type Open = (request: object) => (typeof details & { files: object }) | null;
let open: Open;

/** Runs the real script with stand-ins for Google's services. */
beforeEach(() => {
  const cache = new Map<string, string>();
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => SECRET }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v) }) },
    Utilities: {
      computeHmacSha256Signature: (value: string, key: string) => createHmac('sha256', key).update(value).digest(),
      // Google keeps the = padding, and needs it when decoding
      base64EncodeWebSafe: (bytes: Buffer) => bytes.toString('base64').replaceAll('+', '-').replaceAll('/', '_'),
      base64DecodeWebSafe: (value: string) => {
        if (value.length % 4 !== 0) throw new Error('Could not decode string.');
        return Buffer.from(value, 'base64url');
      },
      newBlob: (bytes: Buffer) => ({ getDataAsString: () => bytes.toString('utf8') }),
    },
  };
  const context: Record<string, unknown> = { ...google };
  runInNewContext(readFileSync('scripts/reseller-form.gs', 'utf8'), context);
  open = context.openApplication as Open;
});

const pass = (now?: number) => signApplication(applicationSchema.parse(details), SECRET, now);

describe('reseller application pass', () => {
  it('reaches the Google script with every detail and the files', () => {
    expect(open({ pass: pass(), files })).toEqual({ ...details, files });
  });

  it('ignores details changed in the browser', () => {
    expect(open({ pass: pass(), firstName: 'Someone else', files })?.firstName).toBe('Niño');
  });

  it('works only once', () => {
    const once = pass();
    expect(open({ pass: once, files })).not.toBeNull();
    expect(open({ pass: once, files })).toBeNull();
  });

  it('is refused when expired, changed, missing, or sent with the old key', () => {
    const [body, signature] = pass().split('.');
    expect(open({ pass: pass(Date.now() - 31 * 60 * 1000), files })).toBeNull();
    expect(open({ pass: `${body}x.${signature}`, files })).toBeNull();
    expect(open({ pass: signApplication(details, 'another-secret'), files })).toBeNull();
    expect(open({ files })).toBeNull();
    expect(open({ apiKey: 'old-key', ...details, files })).toBeNull();
  });

  it('is refused unless all three documents are photos or PDFs of a normal size', () => {
    const withPermit = (change: object) => open({ pass: pass(), files: { ...files, businessPermit: { ...permit, ...change } } });
    expect(withPermit({ mimeType: 'application/pdf' })).not.toBeNull();
    expect(withPermit({ mimeType: 'text/html' })).toBeNull();
    expect(withPermit({ data: '' })).toBeNull();
    expect(withPermit({ data: 'A'.repeat(14_000_001) })).toBeNull();
    expect(open({ pass: pass(), files: { mayorsPermit: permit } })).toBeNull();
  });

  it('stops accepting after 60 applications in an hour', () => {
    const accepted = Array.from({ length: 65 }, () => open({ pass: pass(), files })).filter(Boolean);
    expect(accepted).toHaveLength(60);
  });
});

describe('applicationSchema', () => {
  it('drops the start of anything Google Sheets would run as a formula', () => {
    expect(applicationSchema.parse({ ...details, storeName: '=IMPORTXML("http://x")' }).storeName).toBe('IMPORTXML("http://x")');
    expect(applicationSchema.safeParse({ ...details, mobile: '=1+1' }).success).toBe(false);
  });

  it('refuses missing or oversized details', () => {
    expect(applicationSchema.safeParse({ ...details, storeName: ' ' }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...details, email: 'nope' }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...details, storeAddress: 'a'.repeat(301) }).success).toBe(false);
  });
});
