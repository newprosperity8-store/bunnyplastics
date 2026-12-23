import { createHmac, randomUUID } from 'node:crypto';
import { z } from 'zod';

/** Long enough to upload three documents on a slow phone connection. */
const VALID_MS = 30 * 60 * 1000;

/** Google Sheets runs text that starts with these as a formula, so they are dropped from the front. */
const text = (max: number) => z.string().trim().max(max).transform((value) => value.replace(/^[=+\-@\s]+/, ''));
const required = (max: number) => text(max).refine((value) => value !== '');
const phone = z.string().trim().max(40).regex(/^[0-9\-+\s()]*$/);

/** The written part of a reseller application. The documents go straight to the Google script. */
export const applicationSchema = z.object({
  firstName: required(100),
  lastName: required(100),
  email: z.email().max(200),
  landline: phone,
  mobile: phone.min(7),
  storeName: required(200),
  region: required(100),
  province: text(100),
  city: text(100),
  barangay: text(100),
  storeAddress: required(300),
  zipCode: required(20),
});

export type Application = z.infer<typeof applicationSchema>;

/**
 * A one-time pass for one application: its checked details plus an expiry time, signed with the secret that only
 * this server and the Google script know. scripts/reseller-form.gs opens it, and refuses changed or reused ones.
 */
export function signApplication(application: Application, secret: string, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ application, id: randomUUID(), expires: now + VALID_MS })).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}
