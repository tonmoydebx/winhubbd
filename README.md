# WinHub BD — Game Coin Top-Up Shop

Next.js ecommerce shop for Bangladesh (BDT): catalog, cart, checkout, manual payment verify, and admin panel.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Prisma + PostgreSQL
- Auth.js (credentials) with roles (`CUSTOMER`, `SUPPORT`, `ADMIN`)
- Manual payment verification + optional gateway env hooks

## Local setup

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (PostgreSQL).
2. Copy env and start:

```bash
copy .env.example .env
npm install
npm run docker:db
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Admin panel: `/mainadmin_panel`

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` **before** `npm run db:setup`. Those values create the first admin. Never commit `.env`.

## Environment

Copy `.env.example` → `.env` and fill required values:

- `DATABASE_URL`
- `AUTH_SECRET` (long random string)
- `AUTH_URL` / `NEXT_PUBLIC_SITE_URL`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (used only when seeding)

Optional gateway keys stay empty until your provider issues them. Do not put real secrets in the repo.

## VPS (Docker)

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER   # log out/in after this

git clone YOUR_REPO_URL app
cd app
cp .env.example .env
nano .env   # strong secrets + your domain URLs; RUN_DB_SEED=true first boot only

docker compose up -d --build
# then set RUN_DB_SEED=false and: docker compose up -d web
```

Point DNS to the VPS, then Nginx + HTTPS (Certbot) in front of port `3000`.

```bash
docker compose ps
docker compose logs -f web
docker compose down
```

Store WhatsApp / bKash / Nagad numbers in **admin settings** (database), not in git.

## Security notes

- Keep `.env` on the server only (already gitignored)
- Change all default/example passwords before production
- Admin routes are protected; APIs use validation + rate limits
