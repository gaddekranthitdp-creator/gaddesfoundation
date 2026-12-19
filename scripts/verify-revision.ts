import assert from "node:assert/strict";

const BASE = "http://localhost:3013";

async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie");
  assert.ok(cookie);
  return cookie.split(";")[0];
}

async function main() {
  const opCookie = await login("operator@seva.demo", "Operator@123");
  const masterCookie = await login("master@seva.demo", "Master@123");

  // 1. CMRF flow: Step 1 -> Pending; Step 2 by Operator -> Sanctioned; second edit by Operator -> 403; Master edit -> AuditLog
  const c1 = await fetch(`${BASE}/api/cmrf`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      cmrfNumber: "CMRF-TEST-01",
      type: "R",
      requestedRupees: 50000,
    }),
  });
  assert.equal(c1.status, 201);
  const c1Data = await c1.json();
  assert.equal(c1Data.record.status, "PENDING");
  const cmrfId = c1Data.record.id;

  // Operator adds Step 2 once -> Sanctioned
  const c2 = await fetch(`${BASE}/api/cmrf/${cmrfId}`, {
    method: "PATCH",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ sanctionedRupees: 40000 }),
  });
  assert.equal(c2.status, 200);
  const c2Data = await c2.json();
  assert.equal(c2Data.record.status, "SANCTIONED");
  assert.equal(c2Data.record.requestedAmount, 5000000);
  assert.equal(c2Data.record.sanctionedAmount, 4000000);

  // Second edit by Operator -> 403
  const c3 = await fetch(`${BASE}/api/cmrf/${cmrfId}`, {
    method: "PATCH",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ sanctionedRupees: 45000 }),
  });
  assert.equal(c3.status, 403);

  // Master edits CMRF -> AuditLog
  const c4 = await fetch(`${BASE}/api/cmrf/${cmrfId}`, {
    method: "PATCH",
    headers: { Cookie: masterCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ sanctionedRupees: 42000 }),
  });
  assert.equal(c4.status, 200);

  const auditFeed = await fetch(`${BASE}/api/history?type=AUDIT&entity=CmrfRecord`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  assert.ok(auditFeed.events.length >= 1, "Master CMRF edit must appear in Edit history");

  // Clean up test CMRF
  await fetch(`${BASE}/api/cmrf/${cmrfId}`, {
    method: "DELETE",
    headers: { Cookie: masterCookie },
  });

  // 2. Optional fields: blank reference, letter, booking, distribution, CMRF all succeed; beneficiary without Aadhaar/phone fails, with only those two succeeds
  const optRef = await fetch(`${BASE}/api/references`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(optRef.status, 201, "Blank reference should succeed");

  const optLetter = await fetch(`${BASE}/api/recommendation-letters`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(optLetter.status, 201, "Blank recommendation letter should succeed");

  const optTtd = await fetch(`${BASE}/api/ttd`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "BREAK", date: "2027-03-02" }), // Tuesday
  });
  assert.equal(optTtd.status, 201, "Blank TTD booking should succeed");
  const ttdCreated = await optTtd.json();
  await fetch(`${BASE}/api/ttd/${ttdCreated.booking.id}`, {
    method: "DELETE",
    headers: { Cookie: masterCookie },
  });

  const optCmrf = await fetch(`${BASE}/api/cmrf`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(optCmrf.status, 201, "Blank CMRF should succeed");
  const cmrfBlank = await optCmrf.json();
  await fetch(`${BASE}/api/cmrf/${cmrfBlank.record.id}`, {
    method: "DELETE",
    headers: { Cookie: masterCookie },
  });

  const itemsRes = await fetch(`${BASE}/api/items`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  const finItem = itemsRes.items.find((i: { isFinancial: boolean }) => i.isFinancial);
  const optDist = await fetch(`${BASE}/api/distributions`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ itemId: finItem.id, quantity: 1 }],
    }),
  });
  assert.equal(optDist.status, 201, "Distribution with blank beneficiary & Financial Help fields should succeed");

  // Beneficiary without Aadhaar/phone rejected
  const badBen = await fetch(`${BASE}/api/beneficiaries`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "No Aadhaar" }),
  });
  assert.equal(badBen.status, 400);

  // Beneficiary with only Aadhaar + phone succeeds
  const minBen = await fetch(`${BASE}/api/beneficiaries`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      aadhaarNumber: "200099990001",
      phone: "9848000099",
    }),
  });
  assert.equal(minBen.status, 201, "Beneficiary with only Aadhaar + phone must succeed");
  const minBenData = await minBen.json();
  await fetch(`${BASE}/api/beneficiaries/${minBenData.beneficiary.id}`, {
    method: "DELETE",
    headers: { Cookie: masterCookie },
  });

  // 3. Stock permissions & new item type
  const physItem = itemsRes.items.find((i: { isFinancial: boolean }) => !i.isFinancial);
  const opStockIn = await fetch(`${BASE}/api/stock/in`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ itemId: physItem.id, quantity: 5 }),
  });
  assert.equal(opStockIn.status, 403, "Operator POST /api/stock/in must return 403");

  const opNewType = await fetch(`${BASE}/api/items`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Op Blocked Item" }),
  });
  assert.equal(opNewType.status, 403, "Operator POST /api/items must return 403");

  // Master adds "Test Item"
  const newType = await fetch(`${BASE}/api/items`, {
    method: "POST",
    headers: { Cookie: masterCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test Item", openingStock: 3 }),
  });
  assert.equal(newType.status, 201);

  // Duplicate case-insensitive rejected 409
  const dupType = await fetch(`${BASE}/api/items`, {
    method: "POST",
    headers: { Cookie: masterCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "test item" }),
  });
  assert.equal(dupType.status, 409);

  // Stock never goes negative
  const afterItems = await fetch(`${BASE}/api/items`, {
    headers: { Cookie: masterCookie },
  }).then((r) => r.json());
  const testItem = afterItems.items.find((i: { name: string }) => i.name === "Test Item");
  assert.ok(testItem && testItem.stock === 3, "Test Item should appear with stock 3");

  const overDist = await fetch(`${BASE}/api/distributions`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ itemId: testItem.id, quantity: 10 }],
    }),
  });
  assert.equal(overDist.status, 400, "Over-distribution must be blocked (stock never negative)");

  console.log("ALL REVISION VERIFICATION CHECKS PASSED!");
}

main().catch((err) => {
  console.error("Revision verification failed:", err);
  process.exit(1);
});
