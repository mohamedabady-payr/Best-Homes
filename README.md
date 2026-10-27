# Best Homes - partner test console

A small Next.js app that plays a Payr partner. Use it to test the partner checkout end to end against a real Payr backend:

1. Pick a partner by pasting its API secret.
2. Generate a new tenant (or reuse one) and onboard it to Payr.
3. Log the tenant in and open the Payr checkout in an iframe, in a new tab, or from a payment link.
4. Watch every API call, message from the checkout and return-page visit in the event log.

What the checkout shows (branding, guided steps, payment methods, allowed origins, return URL) comes from the **partner configuration on the Payr backend**. To test another scenario, change the partner's configuration in Payr, or use another partner. The console does not need changing.

> Use staging or dev partner secrets only. Never paste a production secret.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3001
pnpm test       # unit tests (vitest)
```

No environment variables are required. `.env.example` lists the optional `NEXT_PUBLIC_DEFAULT_API_URL` (default `https://stage-api.payr.com`).

## Using the console

**1. Partner**

- Add a partner with a name and its secret (the institution access token, sent as `Authorization: Token <secret>`). You can save several and switch between them.
- **Environment**: the Payr API URL, and an optional **checkout host override**. The override opens the same `token` and `session_id` on another Payr frontend, for example `http://localhost:3000` while you develop the checkout.

**2. Tenant**

- **Generate new tenant** creates a payload with a unique email (`bh+<timestamp>@test.payr.com`) and every field any partner's onboarding requires (`user_id`, `agent_id`, a 12-month tenancy, bank details). You can edit the JSON before sending it.
- **Send installments with onboarding** adds 12 monthly installments in pence.
- **Onboard + Login** calls `POST /thirdparty/onboarding/` and then `POST /thirdparty/user-login/` as the selected partner. **Onboard only** and **Login only** call one of them.
- Saved tenants show which partners they were onboarded with. **One user, two partners:** select a tenant that is already onboarded, select a second partner, and click **Onboard + Login** again.

**3. Checkout**

- **Session**: open the URL from the last login in an iframe (as embedding partners do) or in a new tab. `tenancy_id` is filled from the onboarding response; clear it to let Payr choose.
- **Payment link**: payment links are created from an invoice in the partner portal, not with the partner secret. Paste the link and open it in a new tab or an iframe. The host override applies to full `/third-party/...` links; short links open as they are.

**Event log**

- Requests and responses (the secret is never shown).
- Every `postMessage` the page receives while the iframe is open. Messages from an origin other than the checkout are logged as ignored. `payr-payment-complete` closes the iframe.
- Visits to `/return`: set `<this app's URL>/return` as the partner's return URL. When a new-tab checkout finishes, Payr redirects there with `status` and `payment_id`, and the console logs the visit (same browser).

**Export / Import** saves partners, tenants and settings as a JSON file, for example to move them between localhost and the Netlify deployment. The file contains the secrets.

## How it works

- Everything is kept in the browser's `localStorage`.
- `POST /api/payr` is the only server route. It forwards `onboarding` or `user-login` to the chosen Payr API with the secret from the request. It accepts only those two paths and Payr API hosts (`https://*.payr.com`, `https://*.mypayr.co.uk`, and `localhost`), and it never stores or logs the secret.

```text
app/page.tsx                    console (state, actions)
app/return/page.tsx             partner return URL
app/api/payr/route.ts           proxy to the Payr API
components/organisms/           PartnerPanel, TenantPanel, CheckoutPanel, EventLog, PayrModal
lib/payload.ts                  tenant generator and onboarding payload
lib/checkoutUrl.ts              host override, tenancy_id
lib/storage.ts                  localStorage, export and import
```

## Deploy to Netlify

1. Create a site from this repo. `netlify.toml` sets `pnpm build` and the Next.js runtime (`@netlify/plugin-nextjs`).
2. No environment variables are needed. Optionally set `NEXT_PUBLIC_DEFAULT_API_URL`.
3. Open the site and add partners in the console, or import an export file.

## Notes for iframe testing

- Completion messages are accepted only from the checkout's origin (taken from the iframe URL).
- Once the Payr backend sends `allowed_parent_origins` for a partner, the console's origin must be in that list or the checkout won't post the result. The backend accepts only `https` origins, so add the Netlify URL. `http://localhost:3001` will be rejected. Until the backend sends the list, the checkout posts to `"*"` and both work.
