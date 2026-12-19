# Gaddes Foundation

Beneficiary distribution, inventory, recommendation letters, and TTD darshan tracking system for **Gaddes Foundation**. Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma + SQLite, and PWA support.

## Setup (4 Steps)

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Push database schema**
   ```bash
   npx prisma db push
   ```
3. **Seed demo data**
   ```bash
   npm run seed
   ```
4. **Run the app**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Demo Credentials

- **Master (Full Access):** `master@seva.demo` / `Master@123`
- **Operator (Add Only):** `operator@seva.demo` / `Operator@123`

## Backup & Data Protection

- **Important:** Always back up the SQLite database file (`prisma/dev.db`) **and** the private uploads folder (`storage/uploads/`) together so uploaded Aadhaar documents, recommendation letters, and TTD files stay in sync with database records.
- Uploaded files are stored outside `public/` and served only to authenticated users via `/api/files/[id]`.
