# Go-live runbook

How the company takes the platform live, in order. Steps that wait on Meta come first, because they
take the longest.

- Each feature's own list is section 4 of `specs/<feature>/checklists/release.md`; this runbook links to them.
- Meta's process was checked against Meta's pages on 2026-11-30 (Sources, at the end). Meta changes
  its screens often, so follow what Meta shows if it differs.
- Owners: **Admin** = the company's Meta and platform admin. **Ops** = whoever runs the server.
  **Product** = the product owner.
- Never put tokens or keys in git, chat or tickets: they go into the server's `.env` or, where the
  platform asks for them, into its screens, which store them encrypted.

## A. Start first (Meta waits)

- [ ] **A1. Business portfolio (Admin).**
  - Use one Meta business portfolio (Meta Business Suite) for the company.
  - The person doing the steps below needs **full control** of it, the highest access level. Security
    Center is not reachable without it.
  - **No portfolio yet:**
    1. Sign in at business.facebook.com with a Facebook profile.
    2. Open the menu under **Home** (top left) → **Create a business portfolio**.
    3. Enter the company's name as on its licence, without special characters. Then your name and
       the company email, which Meta emails to confirm.
  - Then, under **Settings → People → Invite people**, give the company's owner **full control** too,
    so the account never depends on one person. Turn on two-factor sign-in for both.
- [ ] **A2. Website (Admin).**
  - The company's website must load over **https**; business verification checks it.
  - The platform's own address can be a subdomain of the same domain (see A5).
- [ ] **A3. Business verification (Admin).**
  - Where: Meta Business Suite → Settings → **Security Center → Start verification**. If Meta shows
    *Ineligible for verification*, it is not needed.
  - What Meta asks for: the **legal business name, address, phone number and website**, exactly as
    on the company's documents. It confirms them by email, phone, text, WhatsApp or domain
    verification.
  - Documents only when Meta cannot match the details: for example the business licence (in the
    UAE, the trade licence) or the articles of incorporation.
  - Documents must:
    - be current, with an official signature or seal (not self-filled);
    - show the same legal name and the full address;
    - come with a stamped English translation if they are in another language.
  - Answer any request for more information within a week, or the process starts again.
  - Why it matters: verification is one way to move from 250 to 2,000 business-started
    conversations, and it raises the number of phone numbers from 2 to 20 (B5).
- [ ] **A4. The WhatsApp number (Admin).**
  - The number must be the company's own, with a country and area code (no short codes), and able to
    receive a code by **SMS or voice call**.
  - A number that is in use on the WhatsApp or WhatsApp Business app must be removed from the app
    first. The guides on Settings → WhatsApp numbers explain moving a number from the app or from
    another provider (feature 010).
- [ ] **A5. Server and domain names (Ops).**
  - The company's own server.
  - Two public https names, for example `app.<company domain>` for the platform (`APP_URL`) and
    `wa.<company domain>` for tracked links, chat links and pay links (`PUBLIC_LINK_BASE_URL`).
  - TLS certificates for both.

## B. Meta app and WhatsApp account

- [ ] **B1. Meta app (Admin).**
  - In the App Dashboard: **Create App** → use case **Connect with customers through WhatsApp**, in
    the company's portfolio.
  - In **API Setup**, choose or create the WhatsApp Business Account (Meta also calls it the
    messaging account).
  - Keep the **App ID** and **App secret** (`META_APP_ID`, `META_APP_SECRET`) for C3.
- [ ] **B2. Add the number (Admin).**
  - Add it in API Setup or WhatsApp Manager, confirm it by SMS or voice, and give the **display name**.
    Meta reviews the name; Settings → WhatsApp numbers shows its status, with steps when it is
    declined (feature 010).
  - Choose the **two-step PIN** and keep it safe: it is needed to register the number and to change
    or delete it.
  - Adding a number does not register it for the Cloud API. The platform's connection wizard does
    that in D2.
- [ ] **B3. Permanent token (Admin).**
  - Business Settings → **System users → Add**.
  - **Assign assets** to the system user, both with full control:
    - the app (*Manage app*);
    - the WhatsApp account (*Manage WhatsApp Business accounts*).
  - **Generate token** with `business_management`, `whatsapp_business_messaging` and
    `whatsapp_business_management`. It is pasted once into the wizard in D2.
- [ ] **B4. Payment method (Admin).**
  - Add one to the WhatsApp account in **Billing Hub** (Meta Business Suite). Each messaging account
    has its own.
  - Meta charges **per delivered message**, by category and the customer's country. Messages the
    customer starts are free.
  - Service messages are free up to 1,000 per number per month; since 1 October 2026 the ones beyond
    that are charged.
- [ ] **B5. Messaging limits (Product, to know).**
  - Limits are per **business portfolio**, shared by all its numbers: 250, then 2,000, 10,000,
    100,000 and unlimited.
  - The step to 2,000 comes from **business verification**, or from 2,000 delivered template
    messages at high quality within 30 days.
  - After that, the limit rises by itself, within about 6 hours, while quality is high and at least
    half of the limit was used in the last 7 days. The numbers page shows the tier and quality.
- [ ] **B6. App Review and app mode (Admin).**
  - The Meta pages read for this runbook do not settle whether a company using only its own account
    needs App Review or Live mode.
  - If the App Dashboard asks for either before real customers can be messaged, complete it.

## C. Server and platform

- [ ] **C0. One-command deploy (Ops).** On a server with Docker, as root, from a checkout of this
  repository: `bash ops/deploy/deploy.sh <domain> "<app name>"`. It writes `ops/deploy/.env` with fresh
  secrets the first time (C3), builds the images (C2), starts PostgreSQL 16, Redis and MinIO, runs the
  migrations and starts the api, the worker and the web app (C1, C4) on `127.0.0.1:3101` (web) and
  `127.0.0.1:4101` (api). Point the site's reverse proxy at the web app and add
  `ops/deploy/openresty-locations.conf` for `/api` and `/l`. Then `bash ops/deploy/deploy.sh admin
  <email>` creates the first admin and prints its password once. The database starts empty.

- [ ] **C1. Services (Ops).**
  - PostgreSQL 16 or newer.
  - Redis 7 or newer with `maxmemory-policy noeviction` and AOF on.
  - S3-compatible storage (MinIO on the same server works).
  - A reverse proxy with TLS that does not buffer `/api/inbox/events` and allows long-lived
    connections (live chat; the api sends a ping every 15 s).
- [ ] **C2. Images (Ops).** From the repository root:
  - api and worker: `docker build -f apps/api/Dockerfile -t wbm-api .` The worker is the same image
    with `node dist/worker.js`.
  - migrations: `docker build -f apps/api/Dockerfile --target migrate -t wbm-migrate .`
  - web: `docker build -f apps/web/Dockerfile --build-arg API_INTERNAL_URL=http://api:4000 -t wbm-web .`
    The web container also gets `APP_NAME` (the installed phone app's name).
- [ ] **C3. Production `.env` (Ops).** Start from `.env.example`.
  - `NODE_ENV=production`, `COOKIE_SECURE=true`, and `APP_URL` with https. The api refuses to start
    otherwise.
  - `TOKEN_ENCRYPTION_KEY` (32 random bytes, base64) and a long random `OPS_TOKEN`.
  - `DATABASE_URL` (plus `DATABASE_POOL_MAX` sized for the api and the worker), `REDIS_URL`, and
    `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`.
  - `META_APP_ID`, `META_APP_SECRET` (B1) and a long random `META_WEBHOOK_VERIFY_TOKEN` (used in D1).
  - `PUBLIC_LINK_BASE_URL` (A5) and `APP_NAME`.
  - Phone and browser alerts: the three `WEB_PUSH_*` values, made with
    `npx --no-install web-push generate-vapid-keys`, and a `mailto:` subject.
  - `SMTP_URL` for invitation and reset emails, if the company uses them.
  - Remove the example's `META_GRAPH_BASE_URL` line (it points at the local Meta double), or set it to
    `https://graph.facebook.com`. Leave `ANTHROPIC_BASE_URL` and `STRIPE_API_BASE_URL` unset.
- [ ] **C4. First start (Ops).**
  1. Run the migrations: `docker run --rm --env-file .env wbm-migrate`.
  2. Start the api, the worker and web.
  3. Create the first admin:
     `docker run --rm --env-file .env wbm-migrate npm run db:seed -- --admin-email <email> --admin-password '<password>'`.
  4. Sign in, turn on two-factor sign-in for every admin, and require it in Settings → Security
     (feature 010). Keep the reset command for a lost phone:
     `docker run --rm --env-file .env wbm-migrate npm run auth:reset-2fa -- --email <email>`.
- [ ] **C5. Monitoring (Ops).**
  - Prometheus scrapes `/metrics` on the api (`wbm-api`) and the worker (`wbm-worker`) with the
    `X-Ops-Token` header, and loads `ops/alerts.yml`.
  - The health checks (`/api/health`, and `/health` on the worker port) need the same header.
- [ ] **C6. Backups (Ops).** Daily PostgreSQL backups and a copy of the storage bucket, with one
  restore tried before go-live.

## D. Connect WhatsApp

- [ ] **D1. Webhooks (Admin).**
  - App Dashboard → **WhatsApp → Configuration → Edit**:
    - callback URL `https://<APP_URL host>/api/webhooks/meta`;
    - verify token: the value of `META_WEBHOOK_VERIFY_TOKEN`.
  - **Verify and Save**, then **Manage**, and subscribe to `messages` (customer messages and
    statuses), `message_template_status_update` and `phone_number_quality_update`.
- [ ] **D2. Connection wizard (Admin).**
  - Settings → WhatsApp numbers → **Connect**: paste the token from B3, then choose the account and
    the number.
  - Fix what the checks show: permissions, registration and PIN, display name, quality, limit,
    app subscription, webhook address.
  - Let the wizard register the number and subscribe the app to the account. It ends with a test
    message to your own phone.
- [ ] **D3. Rate card (Admin).** Settings → Rate card: Meta's current per-message prices for the
  company's main countries, in USD.
- [ ] **D4. Templates (Admin).**
  - Submit the templates the company will use and wait for Meta's approval: marketing and utility
    first, then the ones listed in each feature's checklist.
  - Those include order updates and COD (006), payment and catalog (008), and authentication,
    carousel and limited-time offers (009). They also include the birthday and keyword replies
    (010), the latter as utility.
- [ ] **D5. First real messages (Product).**
  - A small campaign to the team's own numbers. Check delivered and read, a reply in live chat, and
    a phone alert.
  - Then a first real audience, within the limit from B5.

## E. Parts the company may turn on

Each one has its own list in its feature's release checklist.

| Part | Needs | Checklist |
|---|---|---|
| AI agent | the company's Anthropic account and key (`ANTHROPIC_API_KEY`), the data protection review, the data retention decision, and the paid quality run with approval | `specs/004-ai-agent/checklists/release.md` |
| Tracked links and drips | `PUBLIC_LINK_BASE_URL`, and a template with a tracked link approved | `specs/005-campaign-growth/checklists/release.md` |
| Shopify / WooCommerce | the store app or REST keys, the checkout consent text, the order templates | `specs/006-integrations-platform/checklists/release.md` |
| Click-to-WhatsApp ads | ads permissions on the app, a system user with the ad account and page, the page linked to the numbers, the terms, a payment method and a spending cap | `specs/007-ads-manager/checklists/release.md` |
| Payments and catalog | a verified Stripe account with a restricted live key and the webhook, the Meta catalog linked, one small refunded live payment | `specs/008-commerce-payments/checklists/release.md` |
| Website chat button | the snippet on the site, allowed in its Content Security Policy | `specs/009-templates-growth/checklists/release.md` |
| Phone app | https, `APP_NAME`, and checks on a real Android phone and iPhone | `specs/011-mobile-app/checklists/release.md` |

## F. Final checks

- [ ] Each feature checklist's section 4 is ticked, or the part is not used yet.
- [ ] Alerts reach the on-call person: trigger one test alert from Prometheus.
- [ ] Product owner's sign-off.

## Sources (read 2026-11-30)

- [Create a business portfolio in Meta Business Suite](https://www.facebook.com/business/help/1710077379203657)
- [Add people to a business portfolio](https://www.facebook.com/business/help/2169003770027706)
- [Verify your business in Meta Business Suite](https://www.facebook.com/business/help/2058515294227817)
- [Troubleshoot why your business can't be verified](https://www.facebook.com/business/help/2342133782492969)
- [Cloud API: get started](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started)
- [Business verification for apps](https://developers.facebook.com/docs/development/release/business-verification)
- [Phone numbers](https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers)
- [Messaging limits](https://developers.facebook.com/docs/whatsapp/messaging-limits)
- [Pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- [Webhooks: getting started](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/)
- [Create a test webhook endpoint (WhatsApp)](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/set-up-whatsapp-echo-bot)
