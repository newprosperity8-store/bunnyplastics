import type { Route } from './+types/reseller-pass';
import { applicationSchema, signApplication } from '../lib/application.server';
import { assertSameOrigin } from '../lib/same-origin.server';

export const loader = () => new Response('Not found', { status: 404 });

/** Checks a reseller application's details and returns the pass the Google script asks for. */
export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);

  const secret = process.env.RESELLER_FORM_SECRET;
  if (!secret) {
    console.error('RESELLER_FORM_SECRET is not set, so reseller applications cannot be sent.');
    return Response.json({ error: 'Applications cannot be sent right now. Please message us instead.' }, { status: 503 });
  }

  const application = applicationSchema.safeParse(await request.json().catch(() => null));
  if (!application.success) {
    return Response.json({ error: 'Some details are missing or not valid. Please go back and check them.' }, { status: 400 });
  }
  return Response.json({ pass: signApplication(application.data, secret) }, { headers: { 'Cache-Control': 'no-store' } });
}
