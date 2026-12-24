import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { formatSeqCode } from "../lib/stock";
import { isDisabledWeekday, type TtdKind } from "../lib/ttd";

const prisma = new PrismaClient();
const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

function daysAgo(days: number, hour: number, minute: number): Date {
  const d = new Date("2026-12-16T00:00:00+05:30");
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function dateOffsetYMD(offsetDays: number): string {
  const d = new Date("2026-12-16T00:00:00+05:30");
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function createPlaceholderPdf(label: string, uploadedById: string) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const storedName = `${crypto.randomUUID()}.pdf`;
  const pdfContent = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${44 + label.length} >> stream
BT /F1 12 Tf 20 80 Td (Gaddes Foundation - ${label}) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000335 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
405
%%EOF`;
  const buf = Buffer.from(pdfContent, "utf8");
  fs.writeFileSync(path.join(UPLOAD_DIR, storedName), buf);
  return {
    storedName,
    originalName: `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
    mime: "application/pdf",
    size: buf.length,
    uploadedById,
  };
}

async function main() {
  console.log("Seeding Gaddes Foundation database...");

  await prisma.auditLog.deleteMany();
  await prisma.correctionRequest.deleteMany();
  await prisma.cmrfRecord.deleteMany();
  await prisma.ttdBooking.deleteMany();
  await prisma.referralLetter.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.distributionItem.deleteMany();
  await prisma.distribution.deleteMany();
  await prisma.beneficiary.deleteMany();
  await prisma.reference.deleteMany();
  await prisma.item.deleteMany();
  await prisma.fileAsset.deleteMany();
  await prisma.user.deleteMany();
  await prisma.orgSettings.deleteMany();

  // Clean old uploaded files
  if (fs.existsSync(UPLOAD_DIR)) {
    for (const f of fs.readdirSync(UPLOAD_DIR)) {
      fs.unlinkSync(path.join(UPLOAD_DIR, f));
    }
  }

  // 1. Org Settings
  await prisma.orgSettings.create({
    data: {
      id: "default",
      orgName: "Gaddes Foundation",
      orgAddress:
        "14-2-88, Governorpet, Vijayawada, Krishna District, Andhra Pradesh 520002",
      logoText: "Gaddes Foundation",
      letterheadHeader: "GADDES FOUNDATION",
      letterheadSub:
        "Reg. No. 412/AP/2018 • Charitable Welfare & Relief Centre",
      signatoryTitle: "Program Director",
    },
  });

  // 2. Users
  const masterHash = await bcrypt.hash("Master@123", 10);
  const operatorHash = await bcrypt.hash("Operator@123", 10);

  const master = await prisma.user.create({
    data: {
      name: "Srinivas Rao",
      email: "master@seva.demo",
      passwordHash: masterHash,
      role: "MASTER",
      active: true,
    },
  });

  const operator = await prisma.user.create({
    data: {
      name: "Anitha Kumari",
      email: "operator@seva.demo",
      passwordHash: operatorHash,
      role: "OPERATOR",
      active: true,
    },
  });

  // 3. 9-Item Catalog
  const itemSpecs = [
    { code: "GF-01", name: "Sewing Machines", category: "Livelihood", unit: "pcs", startStock: 35, reorderLevel: 8, isFinancial: false },
    { code: "GF-02", name: "Vending Carts", category: "Livelihood", unit: "pcs", startStock: 18, reorderLevel: 5, isFinancial: false },
    { code: "GF-03", name: "Iron Box", category: "Household", unit: "pcs", startStock: 40, reorderLevel: 10, isFinancial: false },
    { code: "GF-04", name: "Iron Cart", category: "Livelihood", unit: "pcs", startStock: 14, reorderLevel: 4, isFinancial: false },
    { code: "GF-05", name: "Food Cart", category: "Livelihood", unit: "pcs", startStock: 12, reorderLevel: 3, isFinancial: false },
    { code: "GF-06", name: "Platform Rickshaw", category: "Mobility", unit: "pcs", startStock: 10, reorderLevel: 3, isFinancial: false },
    { code: "GF-07", name: "Financial Help", category: "Financial", unit: "₹", startStock: 0, reorderLevel: 0, isFinancial: true },
    { code: "GF-08", name: "Baddi Kottu", category: "Livelihood", unit: "pcs", startStock: 16, reorderLevel: 4, isFinancial: false },
    { code: "GF-09", name: "Others", category: "General", unit: "pcs", startStock: 25, reorderLevel: 5, isFinancial: false },
    { code: "GF-10", name: "Sand", category: "General", unit: "load/tractor", startStock: 20, reorderLevel: 5, isFinancial: false },
  ];

  const itemsByName: Record<string, { id: string; code: string; name: string; isFinancial: boolean }> = {};

  for (const spec of itemSpecs) {
    const item = await prisma.item.create({
      data: {
        code: spec.code,
        name: spec.name,
        category: spec.category,
        unit: spec.unit,
        reorderLevel: spec.reorderLevel,
        isActive: true,
        isFinancial: spec.isFinancial,
        createdAt: daysAgo(30, 9, 30),
      },
    });
    itemsByName[spec.name] = item;

    if (!spec.isFinancial && spec.startStock > 0) {
      await prisma.stockMovement.create({
        data: {
          itemId: item.id,
          type: "IN",
          quantity: spec.startStock,
          reason: "Opening foundation stock",
          supplier: "Gaddes Foundation Central Store",
          createdById: master.id,
          createdAt: daysAgo(29, 10, 0),
        },
      });
    }
  }

  // 4. 8 References
  const refSpecs = [
    { name: "K. Subba Rao", phone: "9848011223", relation: "Ward Corporator", address: "Division 07A, Governorpet, Vijayawada" },
    { name: "M. Padmavathi", phone: "9849022334", relation: "Community Leader", address: "D-14, Patamata, Vijayawada" },
    { name: "P. Venkata Krishna", phone: "9440133445", relation: "Trust Volunteer", address: "Benz Circle, Vijayawada" },
    { name: "R. Satyanarayana", phone: "9866244556", relation: "Mandal Coordinator", address: "Gannavaram, Krishna Dist" },
    { name: "S. Rajeswari", phone: "9949355667", relation: "SHG President", address: "Ibrahimpatnam, Krishna Dist" },
    { name: "T. Narasimha Murthy", phone: "9701466778", relation: "Temple Committee", address: "Mangalagiri, Guntur Dist" },
    { name: "V. Madhavi Latha", phone: "9989577889", relation: "Social Worker", address: "Vidyadharapuram, Vijayawada" },
    { name: "G. Ramakrishna", phone: "9441688990", relation: "Office Secretary", address: "Bhavanipuram, Vijayawada" },
  ];

  const references: { id: string; name: string | null }[] = [];
  for (let i = 0; i < refSpecs.length; i++) {
    const r = await prisma.reference.create({
      data: {
        ...refSpecs[i],
        createdById: i % 2 === 0 ? master.id : operator.id,
        createdAt: daysAgo(28 - i, 10, 15),
      },
    });
    references.push(r);
  }

  // 5. 12 Beneficiaries (fake 12-digit Aadhaar, voter IDs, division numbers like D-14 and 07A)
  const benSpecs = [
    { name: "Lakshmi Devi", fatherOrSpouseName: "W/o Narasimha Rao", dob: "1978-04-12", gender: "Female", phone: "9848123401", address: "D.No 3-45, Main Bazaar", divisionNumber: "07A", category: "PWD", aadhaarNumber: "200011110001", voterIdNumber: "APV1029384", remarks: "Tailoring livelihood request", withDoc: true },
    { name: "Ramesh Babu", fatherOrSpouseName: "S/o Subba Rao", dob: "1982-08-21", gender: "Male", phone: "9849234502", address: "Plot 12, Gandhi Nagar", divisionNumber: "D-14", category: "PWD", aadhaarNumber: "200011110002", voterIdNumber: "APV2039485", remarks: "Platform rickshaw applicant", withDoc: true },
    { name: "Venkata Rao", fatherOrSpouseName: "S/o Krishna Murthy", dob: "1969-11-03", gender: "Male", phone: "9440112203", address: "H.No 8-19, Ramalayam St", divisionNumber: "07A", category: "OTHER", aadhaarNumber: "200011110003", voterIdNumber: "APV3049586", remarks: "Senior citizen medical aid", withDoc: false },
    { name: "Sulochana", fatherOrSpouseName: "W/o Satyanarayana", dob: "1986-02-14", gender: "Female", phone: "9866345604", address: "Lane 4, Old Post Office Rd", divisionNumber: "03", category: "BACKWARD_CLASS", aadhaarNumber: "200011110004", voterIdNumber: "APV4059687", remarks: null, withDoc: true },
    { name: "Prasad Reddy", fatherOrSpouseName: "S/o Rami Reddy", dob: "1975-06-30", gender: "Male", phone: "9949456705", address: "Ward 7, Canal Bund", divisionNumber: "D-14", category: "OTHER", aadhaarNumber: "200011110005", voterIdNumber: "APV5069788", remarks: "Food cart self-employment", withDoc: false },
    { name: "Padmavathi", fatherOrSpouseName: "W/o Venkateswara Rao", dob: "1990-09-18", gender: "Female", phone: "9848567806", address: "SC Colony, 2nd Cross", divisionNumber: "12B", category: "BACKWARD_CLASS", aadhaarNumber: "200011110006", voterIdNumber: "APV6079889", remarks: "Iron box & tailoring", withDoc: true },
    { name: "Srinivasa Murthy", fatherOrSpouseName: "S/o Suryanarayana", dob: "1964-01-25", gender: "Male", phone: "8885678907", address: "Door 11-22, Temple Rd", divisionNumber: "05", category: "PWD", aadhaarNumber: "200011110007", voterIdNumber: null, remarks: "TTD darshan priority", withDoc: false },
    { name: "Anjali Devi", fatherOrSpouseName: "D/o Koteswara Rao", dob: "2001-07-09", gender: "Female", phone: "9701789008", address: "Near ZP High School", divisionNumber: "07A", category: "BACKWARD_CLASS", aadhaarNumber: "200011110008", voterIdNumber: "APV8091021", remarks: "Education financial support", withDoc: false },
    { name: "Nageswara Rao", fatherOrSpouseName: "S/o Pitchaiah", dob: "1972-12-11", gender: "Male", phone: "9989890109", address: "Plot 31, Ambedkar Nagar", divisionNumber: "D-14", category: "BACKWARD_CLASS", aadhaarNumber: "200011110009", voterIdNumber: "APV9102132", remarks: "Vending cart beneficiary", withDoc: false },
    { name: "Bhavani", fatherOrSpouseName: "W/o Srinivas", dob: "1988-03-27", gender: "Female", phone: "9848901210", address: "2nd Line, Arundalpet", divisionNumber: "09", category: "OTHER", aadhaarNumber: "200011110010", voterIdNumber: "APV1122334", remarks: null, withDoc: false },
    { name: "Koteswara Rao", fatherOrSpouseName: "S/o Sambaiah", dob: "1967-05-19", gender: "Male", phone: "9441012311", address: "H.No 4-102, Panchayat Rd", divisionNumber: "02A", category: "PWD", aadhaarNumber: "200011110011", voterIdNumber: "APV2233445", remarks: "Baddi Kottu kiosk", withDoc: false },
    { name: "Satyavathi", fatherOrSpouseName: "W/o Appa Rao", dob: "1980-10-05", gender: "Female", phone: "8978123412", address: "3rd Ward, Weaver St", divisionNumber: "11", category: "BACKWARD_CLASS", aadhaarNumber: "200011110012", voterIdNumber: "APV3344556", remarks: "Iron cart support", withDoc: false },
  ];

  const beneficiaries: { id: string; name: string | null }[] = [];
  for (let i = 0; i < benSpecs.length; i++) {
    const spec = benSpecs[i];
    let docId: string | null = null;
    if (spec.withDoc) {
      const fileData = createPlaceholderPdf(`Aadhaar-Doc-${i + 1}`, operator.id);
      const asset = await prisma.fileAsset.create({ data: fileData });
      docId = asset.id;
    }

    const ben = await prisma.beneficiary.create({
      data: {
        name: spec.name,
        fatherOrSpouseName: spec.fatherOrSpouseName,
        dob: spec.dob,
        gender: spec.gender,
        phone: spec.phone,
        address: spec.address,
        divisionNumber: spec.divisionNumber,
        category: spec.category,
        aadhaarNumber: spec.aadhaarNumber,
        voterIdNumber: spec.voterIdNumber,
        aadhaarDocId: docId,
        remarks: spec.remarks,
        createdById: i % 3 === 0 ? master.id : operator.id,
        createdAt: daysAgo(25 - i, 10 + (i % 5), 15),
      },
    });
    beneficiaries.push(ben);
  }

  // 6. ~20 Distributions (including 4 Financial Help entries with notes & amounts in paise)
  const distPlans: Array<{
    benIdx: number;
    days: number;
    hour: number;
    min: number;
    byMaster: boolean;
    items: Array<{ name: string; qty: number; amountPaise?: number; note?: string }>;
  }> = [
    { benIdx: 0, days: 22, hour: 10, min: 15, byMaster: false, items: [{ name: "Sewing Machines", qty: 1 }] },
    { benIdx: 1, days: 21, hour: 11, min: 30, byMaster: false, items: [{ name: "Platform Rickshaw", qty: 1 }] },
    { benIdx: 2, days: 20, hour: 14, min: 45, byMaster: true, items: [{ name: "Financial Help", qty: 1, amountPaise: 500000, note: "Emergency surgery assistance" }] },
    { benIdx: 3, days: 19, hour: 10, min: 5, byMaster: false, items: [{ name: "Sewing Machines", qty: 2 }] },
    { benIdx: 4, days: 18, hour: 12, min: 20, byMaster: false, items: [{ name: "Food Cart", qty: 1 }] },
    { benIdx: 5, days: 17, hour: 15, min: 10, byMaster: false, items: [{ name: "Iron Box", qty: 2 }] },
    { benIdx: 6, days: 16, hour: 11, min: 0, byMaster: true, items: [{ name: "Financial Help", qty: 1, amountPaise: 1000000, note: "Hospital bill relief" }] },
    { benIdx: 7, days: 15, hour: 16, min: 25, byMaster: false, items: [{ name: "Financial Help", qty: 1, amountPaise: 350000, note: "College fee grant" }] },
    { benIdx: 8, days: 14, hour: 10, min: 40, byMaster: false, items: [{ name: "Vending Carts", qty: 2 }] },
    { benIdx: 9, days: 13, hour: 13, min: 15, byMaster: false, items: [{ name: "Iron Box", qty: 1 }, { name: "Others", qty: 1, note: "Steel kitchen kit" }] },
    { benIdx: 10, days: 12, hour: 11, min: 50, byMaster: false, items: [{ name: "Baddi Kottu", qty: 2 }] },
    { benIdx: 11, days: 11, hour: 14, min: 10, byMaster: false, items: [{ name: "Iron Cart", qty: 1 }] },
    { benIdx: 0, days: 10, hour: 10, min: 30, byMaster: false, items: [{ name: "Iron Box", qty: 1 }] },
    { benIdx: 1, days: 9, hour: 15, min: 45, byMaster: false, items: [{ name: "Others", qty: 2, note: "Tarpaulin & tools" }] },
    { benIdx: 3, days: 8, hour: 11, min: 12, byMaster: false, items: [{ name: "Vending Carts", qty: 1 }] },
    { benIdx: 4, days: 7, hour: 12, min: 5, byMaster: false, items: [{ name: "Food Cart", qty: 1 }] },
    { benIdx: 5, days: 6, hour: 16, min: 30, byMaster: false, items: [{ name: "Sewing Machines", qty: 1 }] },
    { benIdx: 7, days: 5, hour: 10, min: 20, byMaster: true, items: [{ name: "Financial Help", qty: 1, amountPaise: 250000, note: "Book & exam fee" }] },
    { benIdx: 8, days: 3, hour: 14, min: 0, byMaster: false, items: [{ name: "Iron Cart", qty: 1 }] },
    { benIdx: 10, days: 1, hour: 11, min: 40, byMaster: false, items: [{ name: "Baddi Kottu", qty: 1 }] },
  ];

  for (let i = 0; i < distPlans.length; i++) {
    const plan = distPlans[i];
    const receiptNo = formatSeqCode("DST", i + 1);
    const createdAt = daysAgo(plan.days, plan.hour, plan.min);
    const userId = plan.byMaster ? master.id : operator.id;
    const ben = beneficiaries[plan.benIdx];

    const dist = await prisma.distribution.create({
      data: {
        receiptNo,
        beneficiaryId: ben.id,
        createdById: userId,
        createdAt,
      },
    });

    for (const line of plan.items) {
      const item = itemsByName[line.name];
      await prisma.distributionItem.create({
        data: {
          distributionId: dist.id,
          itemId: item.id,
          quantity: line.qty,
          amountPaise: line.amountPaise ?? null,
          note: line.note ?? null,
        },
      });
      if (!item.isFinancial) {
        await prisma.stockMovement.create({
          data: {
            itemId: item.id,
            type: "OUT",
            quantity: line.qty,
            reason: `Distribution ${receiptNo} to ${ben.name}`,
            refDistributionId: dist.id,
            createdById: userId,
            createdAt,
          },
        });
      }
    }
  }

  // 7. 6 Recommendation Letters with placeholder PDFs
  const letterTargets = [
    "District Medical Officer, Krishna",
    "The District Collector, Vijayawada",
    "Superintendent, Govt General Hospital",
    "Principal, Govt ITI, Vijayawada",
    "Project Director, DRDA",
    "Branch Manager, AP Grameena Bank",
  ];

  for (let i = 0; i < 6; i++) {
    const fileData = createPlaceholderPdf(`Letter-${i + 1}`, operator.id);
    const asset = await prisma.fileAsset.create({ data: fileData });
    await prisma.referralLetter.create({
      data: {
        letterNo: formatSeqCode("REC", i + 1),
        beneficiaryId: beneficiaries[i].id,
        referenceId: references[i % references.length].id,
        to: letterTargets[i],
        fileId: asset.id,
        isLegacy: false,
        issuedAt: daysAgo(15 - i * 2, 11, 20),
        issuedById: i % 2 === 0 ? master.id : operator.id,
      },
    });
  }

  // 8. 8 Break Darshan & 8 Suphadam Darshan bookings (past & future, allowed weekdays only)
  async function seedTtd(kind: TtdKind, count: number, startOffset: number) {
    let seeded = 0;
    let offset = startOffset;
    while (seeded < count) {
      const dateStr = dateOffsetYMD(offset);
      offset += 1;
      if (isDisabledWeekday(kind, dateStr)) continue;
      const ben = beneficiaries[(seeded + (kind === "BREAK" ? 0 : 4)) % beneficiaries.length];
      const ref = references[seeded % references.length];
      let fileId: string | null = null;
      if (seeded % 3 === 0) {
        const asset = await prisma.fileAsset.create({
          data: createPlaceholderPdf(`TTD-${kind}-${seeded + 1}`, operator.id),
        });
        fileId = asset.id;
      }
      await prisma.ttdBooking.create({
        data: {
          kind,
          date: dateStr,
          beneficiaryId: ben.id,
          referenceId: ref.id,
          fileId,
          createdById: seeded % 2 === 0 ? master.id : operator.id,
          createdAt: daysAgo(10 - (seeded % 8), 10, 30),
        },
      });
      seeded += 1;
    }
  }

  await seedTtd("BREAK", 8, -12);
  await seedTtd("SUPHADAM", 8, -10);

  // 9. ~10 Structured AuditLog entries (Master edits/deletes)
  const auditSamples = [
    { entity: "Beneficiary", entityId: beneficiaries[0].id, action: "EDIT", changes: [{ field: "Phone", from: "98xxxx00", to: "9848123401" }], days: 12 },
    { entity: "Beneficiary", entityId: beneficiaries[1].id, action: "EDIT", changes: [{ field: "Division", from: "D-12", to: "D-14" }], days: 11 },
    { entity: "Beneficiary", entityId: beneficiaries[2].id, action: "REPLACE", changes: [{ field: "Aadhaar Doc", from: "None", to: "aadhaar-doc-3.pdf" }], days: 10 },
    { entity: "Reference", entityId: references[0].id, action: "EDIT", changes: [{ field: "Relation", from: "Corporator", to: "Ward Corporator" }], days: 9 },
    { entity: "Reference", entityId: references[1].id, action: "EDIT", changes: [{ field: "Phone", from: "9849000000", to: "9849022334" }], days: 8 },
    { entity: "Item", entityId: itemsByName["Sewing Machines"].id, action: "EDIT", changes: [{ field: "Reorder Level", from: "5", to: "8" }], days: 7 },
    { entity: "Item", entityId: itemsByName["Iron Box"].id, action: "EDIT", changes: [{ field: "Physical Adjustment", from: "40", to: "39" }], days: 6 },
    { entity: "ReferralLetter", entityId: beneficiaries[0].id, action: "EDIT", changes: [{ field: "To", from: "DMO Krishna", to: "District Medical Officer, Krishna" }], days: 5 },
    { entity: "TtdBooking", entityId: beneficiaries[1].id, action: "EDIT", changes: [{ field: "Reference", from: "M. Padmavathi", to: "K. Subba Rao" }], days: 3 },
    { entity: "Beneficiary", entityId: beneficiaries[3].id, action: "EDIT", changes: [{ field: "Remarks", from: "—", to: "Verified by field visit" }], days: 1 },
  ];

  for (const a of auditSamples) {
    await prisma.auditLog.create({
      data: {
        entity: a.entity,
        entityId: a.entityId,
        action: a.action,
        changes: JSON.stringify(a.changes),
        actorId: master.id,
        actorRole: "MASTER",
        createdAt: daysAgo(a.days, 16, 32),
      },
    });
  }

  // 10. 4 CMRF Records (2 Pending, 2 Sanctioned)
  const cmrfSent1 = await prisma.fileAsset.create({
    data: createPlaceholderPdf("CMRF-Sent-1", operator.id),
  });
  const cmrfRec1 = await prisma.fileAsset.create({
    data: createPlaceholderPdf("CMRF-Received-1", operator.id),
  });
  const cmrfSent2 = await prisma.fileAsset.create({
    data: createPlaceholderPdf("CMRF-Sent-2", operator.id),
  });

  await prisma.cmrfRecord.createMany({
    data: [
      {
        beneficiaryId: beneficiaries[0].id,
        cmrfNumber: "CMRF/2026/0142",
        chequeNumber: "CHQ-88912",
        type: "R",
        requestedAmount: 5000000, // ₹50,000
        sanctionedAmount: 4000000, // ₹40,000
        sentLetterFileId: cmrfSent1.id,
        receivedLetterFileId: cmrfRec1.id,
        receivedAt: daysAgo(4, 15, 0),
        createdById: operator.id,
        createdAt: daysAgo(12, 11, 0),
      },
      {
        beneficiaryId: beneficiaries[2].id,
        cmrfNumber: "CMRF/2026/0158",
        chequeNumber: "CHQ-88940",
        type: "FA",
        requestedAmount: 7500000, // ₹75,000
        sanctionedAmount: 6000000, // ₹60,000
        sentLetterFileId: cmrfSent2.id,
        receivedAt: daysAgo(2, 14, 0),
        createdById: master.id,
        createdAt: daysAgo(9, 10, 30),
      },
      {
        beneficiaryId: beneficiaries[4].id,
        cmrfNumber: "CMRF/2026/0171",
        type: "R",
        requestedAmount: 3500000, // ₹35,000
        sentLetterFileId: cmrfSent2.id,
        createdById: operator.id,
        createdAt: daysAgo(3, 12, 15),
      },
      {
        beneficiaryId: beneficiaries[6].id,
        cmrfNumber: "CMRF/2026/0184",
        type: "FA",
        requestedAmount: 4500000, // ₹45,000
        createdById: operator.id,
        createdAt: daysAgo(1, 16, 10),
      },
    ],
  });

  // 11. 1 Pending Correction Request
  await prisma.correctionRequest.create({
    data: {
      entityType: "Beneficiary",
      entityId: beneficiaries[3].id,
      note: `Please update division number for ${beneficiaries[3].name} from 03 to 03B.`,
      status: "PENDING",
      requestedById: operator.id,
      createdAt: daysAgo(1, 15, 20),
    },
  });

  console.log("Gaddes Foundation seed completed!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
