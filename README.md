# WinHub BD (winhubbd.com) — Bangladesh Game Coin Top-Up

Production-oriented ecommerce for [winhubbd.com](https://winhubbd.com): game coin and digital top-up services in Bangladesh (BDT), with eFootball Coins as the flagship catalog.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- Prisma ORM + PostgreSQL
- Auth.js (NextAuth v5) with role-based access (`CUSTOMER`, `SUPPORT`, `ADMIN`)
- Manual bKash/Nagad/Bank payment verification (working)
- SSLCommerz + bKash API integration points (documented stubs until merchant credentials exist)

## Quick start

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (needed for PostgreSQL).
2. Copy env and start Postgres:

```bash
copy .env.example .env
npm install
npm run docker:db
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Seeded accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@winhubbd.com` | `ChangeMeAdmin123!` |
| Customer | `customer@winhubbd.com` | `Customer123!` |

Admin URL: `/mainadmin_panel` (old `/admin` redirects here).

Coupon seed: `WELCOME50` (৳50 off orders ≥ ৳500).

## Environment

Copy `.env.example` to `.env`.

Required:

- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_URL` / `NEXT_PUBLIC_SITE_URL`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (seed only)

Optional payment gateways (leave empty until issued by the provider):

- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`
- `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`

Gateway checkout is never faked as successful when credentials are missing.

## How PostgreSQL works on a VPS

On the VPS, Docker runs two services:

1. **postgres** — stores users, orders, payments, products, settings
2. **web** — Next.js shop (`npm start`), connected with `DATABASE_URL`

Flow: visitor → Nginx/HTTPS → `web:3000` → Prisma → `postgres:5432`

### VPS deploy (Ubuntu)

```bash
# 1) Install Docker
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER   # log out/in after this

# 2) Clone project
git clone YOUR_REPO_URL winhubbd
cd winhubbd

# 3) Production env
cp .env.example .env
nano .env
# set strong AUTH_SECRET, ADMIN_PASSWORD, POSTGRES_PASSWORD
# AUTH_URL=https://yourdomain.com
# NEXT_PUBLIC_SITE_URL=https://yourdomain.com
# RUN_DB_SEED=true   # first boot only

# 4) Build and start app + database
docker compose up -d --build

# 5) After first successful boot, set RUN_DB_SEED=false and recreate web:
# nano .env  → RUN_DB_SEED=false
docker compose up -d web
```

Point your domain DNS A record to the VPS IP, then put Nginx in front of port 3000 with HTTPS (Certbot).

Useful commands:

```bash
docker compose ps
docker compose logs -f web
docker compose logs -f postgres
docker compose down
```

Admin settings (WhatsApp / bKash / Nagad) are stored **in PostgreSQL**, not in `.env`.

## Notes

- Reviews are only shown when verified + admin-approved (none are fabricated in seed data).
- Official Konami/Coda store remains a separate channel.

## Key routes

- `/` — homepage
- `/efootball` — flagship product purchase page
- `/efootball/price` — price table SEO landing
- Legacy `/efootball-coins-*` URLs permanently redirect to the paths above
- `/checkout`, `/cart`, `/track-order`, `/account`
- `/mainadmin_panel` — admin dashboard

## Security

- Zod validation on APIs
- Password hashing with bcrypt
- Admin route protection via `src/proxy.ts`
- Rate limiting on checkout/auth/support endpoints
- Audit logging for order/payment/admin events
- Secrets only in server environment variables
