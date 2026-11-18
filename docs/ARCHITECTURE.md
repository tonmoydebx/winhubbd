# PlayVault — Research, Architecture & Design

## Competitor analysis

### Codashop / Coda (official eFootball BD store)
Accessed: `https://efootball.codashop.com/en-bd/efootball`

Strengths observed:
- Clear authorized-reseller trust messaging (Coda × Konami)
- Platform segmentation first (iOS/Android vs Steam, Limited vs Regular)
- Dense package radio-grid for fast selection
- Official KONAMI ID sign-in (not third-party password sharing)
- FAQ + support + regional payment messaging
- Mobile-first purchasing density

Limitations / opportunities for PlayVault:
- Single-game official store; no multi-product marketplace UX
- No customer account/order history on the public storefront experience
- During research, bKash/Nagad interruption notice showed prices as Tk 0 — weak offline resilience messaging
- No Bangla/English bilingual ecommerce account area for independent merchants

### Local BD marketplaces (secondary research)
Common patterns: bKash/Nagad, package grids, WhatsApp support.
Critical compliance gap in many listings: login-based top-up requesting Konami passwords.

PlayVault deliberately rejects password/account-sharing workflows and only collects contact + platform data for authorized fulfillment.

## Brand & design direction

- Brand: **PlayVault**
- Palette: `#101114` / `#191B20` / `#B9F45B` / `#F5F5F5` / `#9699A2` / `#292C32`
- Type: Manrope
- Tone: premium, minimal gaming commerce — not neon template aesthetics
- Visual: custom geometric coin mark SVG (not generative illustration)

## Architecture

```
src/
├── app/
│   ├── (shop)/              # Storefront routes (public URLs)
│   ├── (admin)/mainadmin_panel/  # Admin UI (URL kept non-obvious)
│   └── api/                 # auth, checkout, payments, orders, support
├── components/
│   ├── shop/                # Storefront UI (game shop, packages, purchase)
│   ├── admin/               # Admin UI
│   ├── layout/ cart/ seo/ ui/
├── lib/
│   ├── shop/                # packages, product lookups, grouping
│   ├── admin/               # actions, helpers, ADMIN_BASE path
│   ├── payments/ auth, orders, settings, …
prisma/                      # schema + seed
scripts/dev/                 # one-off ops helpers
```

Admin URL constant: `ADMIN_BASE` in `src/lib/admin/paths.ts` (`/mainadmin_panel`).

- Auth.js credentials + JWT sessions
- Roles: CUSTOMER / SUPPORT / ADMIN
- Cart: client localStorage → server-priced checkout
- Payments: manual bKash/Nagad/Bank (live verification flow); SSLCommerz + bKash API stubs
- DB: SQLite locally; PostgreSQL documented for production

## Database (high level)

Users, Roles, Categories, Products, ProductVariants, Orders, OrderItems, Payments, PaymentTransactions, Coupons, Reviews, SupportTickets, BlogPosts, SeoPages, SiteSettings, Announcements, Faqs, AuditLogs, HomepageSections.

## Page map

| Route | Purpose |
|---|---|
| `/` | Homepage sections A–J |
| `/efootball` | Flagship purchase UX |
| `/efootball/price` | Price SEO landing |
| Old `/efootball-coins-*` URLs | Permanent redirects → `/efootball` |
| `/cart` `/checkout` | Commerce flow |
| `/orders/[orderNumber]` `/pay` | Confirmation + manual payment proof |
| `/track-order` `/account` `/support` | Customer ops |
| `/admin/*` | Full operations dashboard |

## Payment credentials still required for live gateways

| Provider | Env vars | Status |
|---|---|---|
| Manual bKash/Nagad/Bank | Admin Settings numbers | Operational |
| SSLCommerz | `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` | Stub only |
| bKash Checkout API | `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD` | Stub only |
