// =============================================================================
// stripe-portal — sends a member to Stripe's own billing page.
// =============================================================================
// PLAIN ENGLISH: "Manage billing" on the account page. The member lands on a
// page Stripe hosts, where they can cancel, change card or see receipts. CFL
// never sees card details and holds no cancel button of its own to get wrong.
//
// Cancelling there does not cut access. Stripe marks the subscription "ends at
// period end" and tells stripe-webhook, which keeps access until the date the
// member has paid through (billing-lifecycle.js).
//
// It takes no money and creates nothing chargeable, so it does not carry the
// checkout blockers. It still FAILS CLOSED: no Stripe key, no portal. Today
// there is no key, so it answers 503 not_configured.
//
// The customer id is read from the member's OWN profile with the service key
// after their JWT is verified. A caller cannot name somebody else's customer:
// the request body is never read.
// =============================================================================

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': 'https://cannonfightlab.com',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY');
  const SITE_URL = Deno.env.get('SITE_URL') ?? 'https://cannonfightlab.com';
  if (!STRIPE_SECRET_KEY) return json({ error: 'not_configured' }, 503);

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return json({ error: 'unauthenticated' }, 401);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) return json({ error: 'unauthenticated' }, 401);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  const { data: profile } = await admin
    .from('profiles').select('stripe_customer_id').eq('id', userData.user.id).maybeSingle();
  // Somebody who has never paid has nothing to manage.
  if (!profile?.stripe_customer_id) return json({ error: 'no_billing_account' }, 404);

  const form = new URLSearchParams();
  form.set('customer', profile.stripe_customer_id);
  form.set('return_url', `${SITE_URL}/account.html`);

  const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  if (!res.ok) {
    console.error('[stripe-portal] session creation failed', res.status);
    return json({ error: 'stripe_error' }, 502);
  }
  const session = await res.json();
  return json({ url: session.url });
});
