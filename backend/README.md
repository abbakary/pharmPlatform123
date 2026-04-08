# MediCare FastAPI backend

Production-style API for the MediCare pharmacy SaaS monorepo. It mirrors the domains that currently live in the Next.js app under `lib/` (portal auth, customer auth, tenants, inventory, Rx queue, staff-created customers).

## Stack

- **FastAPI** + **Uvicorn**
- **SQLAlchemy 2** + **SQLite** by default (`medicare.db` in this folder)
- **JWT** access tokens (`python-jose`) with separate **platform** vs **customer** token types
- **bcrypt** password hashing

## Quick start

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # optional; set MEDICARE_SECRET_KEY for anything beyond local dev
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **OpenAPI docs:** http://127.0.0.1:8000/docs  
- **Health:** http://127.0.0.1:8000/health  

All versioned routes are under **`/api/v1`**.

## Environment

| Variable | Purpose |
|----------|---------|
| `MEDICARE_SECRET_KEY` | JWT signing secret (required for non-dev deployments) |
| `DATABASE_URL` | Default `sqlite:///./medicare.db`; use PostgreSQL URL in production |
| `CORS_ORIGINS` | Comma-separated browser origins (default includes `http://localhost:3000`) |

## Seeded demo (first boot only)

If the database is empty, `run_seed()` creates:

| Kind | Credentials | Notes |
|------|-------------|--------|
| Super admin | `admin@example.com` / `password` | Full platform access |
| Super admin | `admin@medicare.tz` / `Admin123!` | Same role |
| Pharmacy owner | `owner@medicare.tz` / `Owner123!` | Tenant `medicare` |
| Staff | `staff@medicare.tz` / `Staff123!` | Same tenant |
| Customer | `johnmwalimu` / `password123`, PIN `1234` | Subdomain **`medicare`** |

Tenant: **MediCare Pharmacy**, subdomain **`medicare`**, plus a small product catalog.

Delete `medicare.db` to re-seed (or run migrations manually in production—this repo uses create-all for simplicity).

## Core API map (aligned with the Next app)

### Portal (super admin / owner / staff)

- `POST /api/v1/auth/platform/login` — email + password → JWT (`typ: platform`)
- `GET /api/v1/auth/platform/me` — Bearer platform token
- `PATCH /api/v1/auth/platform/me/password` — change password
- `GET /api/v1/pharmacies` — super admin: all; owner/staff: own pharmacy
- `GET /api/v1/pharmacies/{id}` — scoped
- `POST /api/v1/pharmacies` — **super admin only** (tenant onboarding)
- `PATCH /api/v1/pharmacies/{id}` — **super admin only**
- `GET /api/v1/products` — inventory for current tenant; super admin must pass `?pharmacy_id=`
- `POST|PATCH|DELETE /api/v1/products[...]` — staff, owner, or super admin (with `pharmacy_id` query for super admin)

### Customer storefront

- `POST /api/v1/auth/customer/register` — includes `pharmacy_subdomain`, terms flag
- `POST /api/v1/auth/customer/login` — username + password + subdomain
- `POST /api/v1/auth/customer/login/pin` — username + PIN + subdomain
- `GET /api/v1/auth/customer/me`

### Rx / prescription queue (matches `lib/rx-queue.ts`)

- `POST /api/v1/rx-orders` — **customer** JWT; `customer_username` must match the signed-in user
- `GET /api/v1/rx-orders/my` — customer’s orders for that tenant
- `GET /api/v1/rx-orders` — staff/owner/super admin (super admin: `?pharmacy_id=`)
- `PATCH /api/v1/rx-orders/{id}/status` — approve/reject
- `POST /api/v1/rx-orders/{id}/payments` — append offline payment audit row (`amountTZS` or `amount_tzs` in JSON)

### Staff-created customers (matches `auth-context` staff flow)

- `POST /api/v1/customers/staff-create` — platform JWT (staff or owner); returns generated credentials

## Authorisation model

- **Platform JWT** claims: `sub` = platform user id, `typ=platform`, `role`, `pharmacy_id` (null for super admin).
- **Customer JWT** claims: `sub` = customer id, `typ=customer`, `pharmacy_id`, `pharmacy_subdomain`.

Send: `Authorization: Bearer <token>`.

## Wiring the Next.js frontend

The UI still uses `localStorage` mocks. To connect it:

1. Add `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1` (or your deployed URL).
2. Replace `tryPlatformLogin` / `getPlatformSession` with `fetch` to `/auth/platform/login` and secure cookie or `memory + httpOnly` storage (avoid storing JWT in `localStorage` in production).
3. Mirror the same for customer `AuthProvider` and Rx helpers.

## Production notes

- Switch to **PostgreSQL** and real migrations (Alembic).
- Use **httpOnly cookies** or short-lived access + refresh tokens; rotate `MEDICARE_SECRET_KEY`.
- Move sensitive document bytes to object storage with **signed URLs** (see `PharmacyTenantProfile` / owner settings flow in the app).
- Add rate limiting and structured logging.
