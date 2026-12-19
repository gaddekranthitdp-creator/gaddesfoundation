import assert from "node:assert/strict";

const BASE = "http://localhost:3012";

async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}`);
  const cookie = res.headers.get("set-cookie");
  assert.ok(cookie, "Expected set-cookie header");
  return cookie.split(";")[0];
}

async function main() {
  const opCookie = await login("operator@seva.demo", "Operator@123");
  const masterCookie = await login("master@seva.demo", "Master@123");

  // 1. Search by 12-digit Aadhaar, 10-digit phone, partial name
  const byAadhaar = await fetch(`${BASE}/api/beneficiaries?q=200011110001`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  assert.equal(byAadhaar.beneficiaries.length, 1);
  assert.equal(byAadhaar.beneficiaries[0].name, "Lakshmi Devi");

  const byPhone = await fetch(`${BASE}/api/beneficiaries?q=%2B91%209848123401`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  assert.equal(byPhone.beneficiaries.length, 1);

  const byName = await fetch(`${BASE}/api/beneficiaries?q=Lakshmi`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  assert.ok(byName.beneficiaries.length >= 1);

  const benId = byAadhaar.beneficiaries[0].id;

  // 2. Uploads: valid PDF succeeds, .exe renamed .pdf rejected, >5MB rejected, unauth 401
  const pdfBuf = Buffer.from("%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF", "utf8");
  const fdValid = new FormData();
  fdValid.append("file", new Blob([pdfBuf], { type: "application/pdf" }), "doc.pdf");
  const upOk = await fetch(`${BASE}/api/files`, {
    method: "POST",
    headers: { Cookie: opCookie },
    body: fdValid,
  });
  assert.equal(upOk.status, 201, "Valid PDF upload should return 201");
  const upData = await upOk.json();
  const fileId = upData.file.id;

  // Unauthenticated access returns 401
  const unauthFile = await fetch(`${BASE}/api/files/${fileId}`);
  assert.equal(unauthFile.status, 401, "Unauthenticated file GET must return 401");

  // Authenticated access returns 200 + nosniff
  const authFile = await fetch(`${BASE}/api/files/${fileId}`, {
    headers: { Cookie: opCookie },
  });
  assert.equal(authFile.status, 200);
  assert.equal(authFile.headers.get("x-content-type-options"), "nosniff");

  // .exe renamed .pdf (MZ header) rejected 400
  const exeBuf = Buffer.from("MZ\x90\x00\x03\x00\x00\x00fake-executable", "binary");
  const fdExe = new FormData();
  fdExe.append("file", new Blob([exeBuf], { type: "application/pdf" }), "evil.pdf");
  const upExe = await fetch(`${BASE}/api/files`, {
    method: "POST",
    headers: { Cookie: opCookie },
    body: fdExe,
  });
  assert.equal(upExe.status, 400, "Fake PDF (.exe) must be rejected with 400");

  // > 5MB rejected 400
  const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 100, 0x25);
  const fdBig = new FormData();
  fdBig.append("file", new Blob([bigBuf], { type: "application/pdf" }), "big.pdf");
  const upBig = await fetch(`${BASE}/api/files`, {
    method: "POST",
    headers: { Cookie: opCookie },
    body: fdBig,
  });
  assert.equal(upBig.status, 400, "File > 5MB must be rejected with 400");

  // 3. TTD weekday validation + parallel race 201/409
  const refs = await fetch(`${BASE}/api/references`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  const refId = refs.references[0].id;

  // 2026-12-21 is Monday -> Break Darshan disabled -> 400
  const monBreak = await fetch(`${BASE}/api/ttd`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: "BREAK",
      date: "2026-12-21",
      beneficiaryId: benId,
      referenceId: refId,
    }),
  });
  assert.equal(monBreak.status, 400, "Break Darshan on Monday must return 400");

  // Two parallel POSTs for a free future Tuesday (2027-02-02) -> one 201, one 409
  const racePayload = JSON.stringify({
    kind: "BREAK",
    date: "2027-02-02",
    beneficiaryId: benId,
    referenceId: refId,
  });
  const [r1, r2] = await Promise.all([
    fetch(`${BASE}/api/ttd`, {
      method: "POST",
      headers: { Cookie: opCookie, "Content-Type": "application/json" },
      body: racePayload,
    }),
    fetch(`${BASE}/api/ttd`, {
      method: "POST",
      headers: { Cookie: opCookie, "Content-Type": "application/json" },
      body: racePayload,
    }),
  ]);
  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 409], "Parallel TTD booking must yield 201 and 409");

  const booked = r1.status === 201 ? await r1.json() : await r2.json();
  const ttdId = booked.booking.id;

  // 4. Operator PUT and DELETE on references, recommendation-letters, TTD return 403
  const letters = await fetch(`${BASE}/api/recommendation-letters`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  const letterId = letters.letters[0].id;

  for (const url of [
    `${BASE}/api/references/${refId}`,
    `${BASE}/api/recommendation-letters/${letterId}`,
    `${BASE}/api/ttd/${ttdId}`,
  ]) {
    const putRes = await fetch(url, {
      method: "PUT",
      headers: { Cookie: opCookie, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(putRes.status, 403, `Operator PUT ${url} must return 403`);

    const delRes = await fetch(url, {
      method: "DELETE",
      headers: { Cookie: opCookie },
    });
    assert.equal(delRes.status, 403, `Operator DELETE ${url} must return 403`);
  }

  // Master edits TTD booking -> audit log created, then cleans up test booking
  const masterRefId = refs.references[1].id;
  const editTtd = await fetch(`${BASE}/api/ttd/${ttdId}`, {
    method: "PUT",
    headers: { Cookie: masterCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ referenceId: masterRefId }),
  });
  assert.equal(editTtd.status, 200, "Master PUT TTD must return 200");

  // 5. Financial Help validation (missing note -> 400)
  const itemsData = await fetch(`${BASE}/api/items`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  const finItem = itemsData.items.find((i: { isFinancial: boolean }) => i.isFinancial);
  const badFin = await fetch(`${BASE}/api/distributions`, {
    method: "POST",
    headers: { Cookie: opCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      beneficiaryId: benId,
      items: [{ itemId: finItem.id, quantity: 1, amountRupees: 500 }],
      confirmRepeat: true,
    }),
  });
  assert.equal(badFin.status, 400, "Financial Help without Note must return 400");

  // 6. Edit history filter returns only AUDIT entries
  const auditFeed = await fetch(`${BASE}/api/history?type=AUDIT`, {
    headers: { Cookie: opCookie },
  }).then((r) => r.json());
  assert.ok(auditFeed.events.length > 0, "Expected audit events");
  assert.ok(
    auditFeed.events.every((e: { type: string }) => e.type === "AUDIT"),
    "Edit history filter must return only AUDIT entries"
  );

  // Clean up test TTD booking as Master
  await fetch(`${BASE}/api/ttd/${ttdId}`, {
    method: "DELETE",
    headers: { Cookie: masterCookie },
  });

  console.log("ALL API VERIFICATION CHECKS PASSED!");
}

main().catch((err) => {
  console.error("API Verification failed:", err);
  process.exit(1);
});
