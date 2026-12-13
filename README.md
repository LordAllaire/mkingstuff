# mkingstuff – store + admin panel (Cloudflare Pages)

- **Storefront:** `public/` (home, catalog, product, cart, checkout)
- **Admin panel:** `/admin/` on your site (dashboard, products + image upload, orders)
- **Backend:** `functions/` (Cloudflare Pages Functions) + a **D1** database (free tier)

> ⚠️ Cloudflare's dashboard drag-and-drop upload does **not** deploy the `functions/` folder.
> Deploy with **Wrangler** (Option A) or **GitHub** (Option B) instead.

## One-time setup (Option A – Wrangler, ~10 minutes)

You need [Node.js](https://nodejs.org) installed. Open a terminal in this folder:

```bash
npm install
npx wrangler login                                  # opens browser, log in to Cloudflare

npx wrangler d1 create mkingstuff-db                # prints a database_id
#   -> paste that id into wrangler.toml (database_id = "...")

npx wrangler d1 execute mkingstuff-db --remote --file=schema.sql   # creates the tables
npx wrangler d1 execute mkingstuff-db --remote --file=seed.sql     # OPTIONAL: 8 sample products

npx wrangler pages project create mkingstuff --production-branch main
npx wrangler pages secret put ADMIN_PASSWORD --project-name mkingstuff   # type your admin password
npx wrangler pages deploy public --project-name mkingstuff
```

Your site is at `https://mkingstuff.pages.dev` and the admin panel at `https://mkingstuff.pages.dev/admin/`.

**Updating later:** run `npx wrangler pages deploy public --project-name mkingstuff` again.
Products, images and orders live in the database, so redeploying never touches them.

## Option B – GitHub auto-deploy
1. Push this folder to a GitHub repo.
2. Cloudflare → Workers & Pages → Create → Pages → Connect to Git. Build command: *(empty)*, output directory: `public`.
3. Do the `d1 create`, `d1 execute ... --remote` steps above once, and paste the id into `wrangler.toml` (commit it).
4. In the project: Settings → Variables and Secrets → add secret `ADMIN_PASSWORD`.

## Try it on your own computer first
```bash
echo ADMIN_PASSWORD=pick-something > .dev.vars
npx wrangler d1 execute mkingstuff-db --local --file=schema.sql
npx wrangler d1 execute mkingstuff-db --local --file=seed.sql
npx wrangler pages dev public            # http://localhost:8788  (admin at /admin/)
```

## How it works
- **Products:** add/edit/hide/delete in the admin. Stock counts down automatically on each order; 0 = "Sold out". Set a *compare-at* price to show a Sale badge.
- **Images:** pick a photo in the product form; it's resized in your browser (max 1200px) and stored in the database. Changing the picture just means uploading a new one and saving.
- **Orders:** customers check out → the order appears under **Orders** as *pending*. Move it through paid → shipped → completed. Cancelling returns the stock. **Export CSV** downloads everything.
- **Prices are re-checked on the server**, so a customer can't change a price in their browser.

## Order alerts by email (FREE, nothing to install)
Every order emails you the items, total, customer name/email/phone, address and notes. Phones show an email like any notification, so you'll get a buzz.

1. Make a free account at **resend.com** using the email address where you want the alerts.
2. In Resend: **API Keys -> Create API Key** (permission: "Sending access"). Copy the key (starts with `re_`).
3. Add two settings to your site, then redeploy:
```bash
npx wrangler pages secret put RESEND_API_KEY --project-name mkingstuff   # paste the re_... key
npx wrangler pages secret put ALERT_EMAIL    --project-name mkingstuff   # the SAME email you signed up to Resend with
npx wrangler pages deploy public --project-name mkingstuff
```
   (You can also add them in the Cloudflare dashboard: your Pages project -> Settings -> Variables and Secrets.)
4. Open `/admin/` -> Dashboard -> **Send test alert**. Check your inbox (and spam folder the first time).

Free plan: 100 emails/day, 3,000/month. Without your own domain, Resend can only send **to the email you signed up with** (that's exactly what we want here).
For local testing, add `RESEND_API_KEY=...` and `ALERT_EMAIL=...` to `.dev.vars`.
If an alert fails, the customer's order still goes through and appears in **Orders**.

### Optional extras
- **Push notification (free, needs the ntfy app):** set `NTFY_TOPIC` to a long random topic name.
- **Real text messages (paid, Twilio):** set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `NOTIFY_PHONE`. Needs a paid account and, in the US, a registered number.
All channels can be on at the same time.

## Not included (yet)
- **Online payment.** Checkout records the order; you email the customer for payment/shipping. Adding Stripe Checkout or PayPal is the natural next step.
- **Customer emails.** The customer isn't emailed a receipt automatically (needs your own domain verified in Resend).
- **Shipping/tax calculation**, discount codes.

## Security notes
- Admin login is one shared password (a long random one is best) stored as a Cloudflare secret, never in the code. Sessions last 7 days.
- Change the password anytime: `npx wrangler pages secret put ADMIN_PASSWORD --project-name mkingstuff` then redeploy.
- Free-tier limits: D1 5 GB storage / 5M reads per day. Fine for a small shop; images in D1 work well up to a few hundred photos.
