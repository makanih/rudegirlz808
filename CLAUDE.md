# RudeGirlz808 site (rudegirlz808.com)

Owner: Makani. She runs the store from her phone. Keep replies short and plain.

## How it's set up
- `index.html` is the whole site. Netlify project "thriving-pasca-669838" deploys every push to `main` (live in ~1–2 min).
- `netlify/functions/checkout.mjs` – cart checkout (one Stripe session, one shipping charge). Prices live in its CATALOG too; keep them in sync with `PRODUCTS` in index.html.
- `netlify/functions/stock.mjs` – serves `/api/stock`, the live CSV of the **Stock** tab (gid 777) of the Google Sheet "Rude Girlz 808" (id `13vzmyvcsTSKhxAZFBd73HVm-Uyq_aC7XPfFkjJ_fD7I`). The sheet must stay "anyone with the link can view".

- `netlify/functions/stripe-webhook.mjs` – `/api/stripe-webhook`. Stripe calls it after every paid checkout; it sends the items to an Apps Script web app in the sheet (env `SHEET_SCRIPT_URL` + `SHEET_SCRIPT_SECRET`), which lowers Qty in the Stock tab and logs every order/preorder in a "Web Orders" tab. Preorders ($25) are logged only, not taken off Stock. The Apps Script code is NOT in this repo (repo is public; it holds the secret).
- `checkout.mjs` also checks the Stock tab before checkout and refuses sold-out sizes (lets the sale through if the sheet can't be read).

## Buy one, get one half off sale (2026-12-23 through Christmas Day)
- Ends by itself at `BOGO_ENDS` in `checkout.mjs` (midnight Hawaii time, Dec 26). That one date controls the discount, the banner and the bag text.
- The cheapest half of the bag (rounded down) is 50% off. Bag only: not single-item Stripe links, preorders or vendor lists. `bogoOff()` in index.html must match `halfOffIndexes()`.
- The Christmas look (lights, snow, Santa hat, candy cane border) is `body.xmas` in index.html; it goes on and off with the sale.

## Stock updates (sold, restocked, sold out)
- Change **Qty** in the Stock tab. That's it – the site reads it on every page load. Qty > 0 = available, 0/blank = sold out.
- Sheet item names must match site names (`&`/"and" ignored). Sizes must match the product's `allSizes` (sets: XS/S/M/L; sandals: numbers; bags: "One size").
- Also update the `sizes:` list in `PRODUCTS` when you're in the code anyway – it's the backup if the sheet can't be reached.
- Stripe: account RUDEGIRLZ808 (live). Sold-out items keep their payment links active with the same settings.

## Naming
- "Cheetah Set" on a Stripe link = "Leopard Set" on the site and sheet.
- "Black sparkly" = "Black Rhinestone" (always say rhinestone).
- Preorders: $25 deposit, Tory Burch sandals only, tracked in the "TB Inventory" tab.

## Vendor lists (Everything bundle $35, Clothes $15, Shoes $25)
- Bags Vendor ($20) was removed from the site on 2026-12-21 and its payment link turned off. The bundle still includes bags.
- Cover images are in `vendors/` (everything/clothes/bags/shoes.jpg). The bundle link (plink_1UlGcfBKeJpHexfINPZMi43q) emails all three vendors' info.
- Shown in the "Vendors" section of index.html (`VENDORS`), each with its own Stripe payment link (no shipping, not in the bag).
- After payment, `stripe-webhook.mjs` calls `netlify/lib/vendor-email.mjs`, which emails the buyer via Gmail SMTP from env `GMAIL_USER` (default rudegirlz808@gmail.com); Reply-To is always rudegirlz808@gmail.com. Backup: vendor info is also in each payment link's thank-you message.
- Vendor info lives ONLY in Netlify env vars `VENDOR_CLOTHES`, `VENDOR_BAGS`, `VENDOR_SHOES` (repo is public). Preferred sender: Apps Script web app in rudegirlz808 Gmail — env `VENDOR_MAIL_URL` + `VENDOR_MAIL_SECRET` (script code not in repo). Fallback SMTP app password: `GMAIL_PASSKEY` (falls back to `GMAIL_PASSWORD`, `GMAIL_APP_PASSWORD`) (Makani sets it herself).
