# Gaddes Foundation

Beneficiary distribution, inventory, recommendation letters, CMRF, and TTD darshan tracking system for **Gaddes Foundation**. Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma (PostgreSQL), and PWA support.

## Deploy on Vercel + Supabase (Recommended)

1. **Create a Supabase project** (free tier works):
   - Copy the Postgres **Transaction Pooler** URL for `DATABASE_URL` (append `?pgbouncer=true&connection_limit=1`).
   - In **Storage**, create a **private** bucket named `uploads`.
   - Copy `Project URL` (`SUPABASE_URL`) and the `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`).
2. **Push schema & seed** (run once locally with `DATABASE_URL` pointing to Supabase Postgres):
   ```bash
   npx prisma db push
   npm run seed
   ```
3. **Import repo in Vercel** and set environment variables from `.env.example`:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `COOKIE_SECURE="true"`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_STORAGE_BUCKET="uploads"`
   Deploy! (`npm run build` automatically runs `prisma generate && next build`.)

## Local Setup

1. `npm install`
2. Configure `.env` (see `.env.example`).
3. `npx prisma db push && npm run seed`
4. `npm run dev` (or `npm run build && npm run start`).

## Demo Credentials

- **Master (Full Access):** `master@seva.demo` / `Master@123`
- **Operator (Add Only):** `operator@seva.demo` / `Operator@123`
