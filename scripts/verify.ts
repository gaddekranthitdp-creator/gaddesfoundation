import assert from "node:assert/strict";
import {
  formatAadhaarGrouped,
  maskAadhaar,
  maskVoterId,
  normalizePhone,
} from "../lib/aadhaar";
import { getAllItemsWithStock } from "../lib/stock";
import { isDisabledWeekday } from "../lib/ttd";
import { prisma } from "../lib/db";

async function run() {
  // 1. Aadhaar / Voter / Phone formatting & masking checks
  assert.equal(formatAadhaarGrouped("200011110001"), "2000 1111 0001");
  assert.equal(maskAadhaar("200011110001"), "XXXX XXXX 0001");
  assert.equal(maskVoterId("APV1029384"), "XXXXXX9384");
  assert.equal(normalizePhone("+91 98481-23401"), "9848123401");
  assert.equal(normalizePhone("09848123401"), "9848123401");

  // 2. TTD Weekday rules
  // 2026-12-21 is Monday, 2026-12-22 is Tuesday, 2026-12-20 is Sunday
  assert.equal(isDisabledWeekday("BREAK", "2026-12-21"), true); // Mon disabled
  assert.equal(isDisabledWeekday("BREAK", "2026-12-22"), false); // Tue open
  assert.equal(isDisabledWeekday("SUPHADAM", "2026-12-20"), true); // Sun disabled
  assert.equal(isDisabledWeekday("SUPHADAM", "2026-12-21"), false); // Mon open

  // 3. DB & Stock ledger checks
  const [users, beneficiaries, references, distributions, letters, ttd, audits] =
    await Promise.all([
      prisma.user.count(),
      prisma.beneficiary.count({ where: { deletedAt: null } }),
      prisma.reference.count(),
      prisma.distribution.count(),
      prisma.referralLetter.count(),
      prisma.ttdBooking.count(),
      prisma.auditLog.count(),
    ]);

  assert.equal(users, 2, "Expected 2 seeded users");
  assert.equal(beneficiaries, 12, "Expected 12 seeded beneficiaries");
  assert.equal(references, 8, "Expected 8 seeded references");
  assert.equal(distributions, 20, "Expected 20 seeded distributions");
  assert.equal(letters, 6, "Expected 6 seeded recommendation letters");
  assert.equal(ttd, 16, "Expected 16 seeded TTD bookings (8 Break + 8 Suphadam)");
  assert.ok(audits >= 10, "Expected at least 10 seeded audit log entries");

  const items = await getAllItemsWithStock(false);
  assert.equal(items.length, 10, "Expected 10 active catalog items (incl. Sand)");
  const financial = items.find((i) => i.name === "Financial Help");
  assert.ok(financial && financial.isFinancial, "Financial Help must exist");
  assert.equal(financial.totalAmountPaise, 2100000, "Expected ₹21,000 total Financial Help");

  for (const it of items) {
    assert.ok(it.stock >= 0, `Stock for ${it.name} must be non-negative`);
  }

  console.log("All Gaddes Foundation self-checks passed:", {
    users,
    items: items.length,
    beneficiaries,
    references,
    distributions,
    letters,
    ttd,
    audits,
    financialRupees: financial.totalAmountPaise / 100,
  });
}

run()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
