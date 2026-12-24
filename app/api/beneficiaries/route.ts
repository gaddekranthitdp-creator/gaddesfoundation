import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createBeneficiarySchema } from "@/lib/validators";
import { maskAadhaar, maskVoterId, normalizePhone } from "@/lib/aadhaar";

function parseDivisionNumber(div: string | null): number | null {
  if (!div || !div.trim()) return null;
  const m = div.trim().match(/\d+/);
  return m ? Number(m[0]) : null;
}

function matchesDivisionFilter(div: string | null, filter: string): boolean {
  const f = filter.trim();
  if (!f) return true;
  if (!div || !div.trim()) return false;

  // Range format: e.g. "2-10" or "2 - 10"
  const rangeMatch = f.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const low = Number(rangeMatch[1]);
    const high = Number(rangeMatch[2]);
    const num = parseDivisionNumber(div);
    if (num === null) return false;
    return num >= Math.min(low, high) && num <= Math.max(low, high);
  }

  // Exact match (case-insensitive) or numeric equivalence for e.g. "05" vs "5"
  if (div.trim().toLowerCase() === f.toLowerCase()) return true;
  if (/^\d+$/.test(f)) {
    const divTrim = div.trim();
    if (/^\d+$/.test(divTrim) && Number(divTrim) === Number(f)) return true;
  }
  return false;
}

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const rawQ = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();
  const divisionFilter = (searchParams.get("division") || "").trim();
  const sort = (searchParams.get("sort") || "newest").trim();

  const stripped = rawQ.replace(/[\s-]+/g, "");
  const isDigitsOnly = /^\d+$/.test(stripped);

  const baseWhere: Record<string, unknown> = { deletedAt: null };
  if (category && category !== "ALL") {
    baseWhere.category = category;
  }

  let list = await prisma.beneficiary.findMany({
    where: baseWhere,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      fatherOrSpouseName: true,
      dob: true,
      gender: true,
      phone: true,
      address: true,
      divisionNumber: true,
      category: true,
      aadhaarNumber: true,
      voterIdNumber: true,
      aadhaarDocId: true,
      remarks: true,
      createdAt: true,
      _count: {
        select: { distributions: true, referralLetters: true, ttdBookings: true },
      },
    },
  });

  if (rawQ) {
    if (isDigitsOnly && stripped.length === 12) {
      list = list.filter((b) => b.aadhaarNumber === stripped);
    } else if (
      /^[+\d\s-]+$/.test(rawQ) &&
      normalizePhone(rawQ).length === 10
    ) {
      const normPhone = normalizePhone(rawQ);
      list = list.filter((b) => b.phone === normPhone);
    } else {
      const qLower = rawQ.toLowerCase();
      const exact: typeof list = [];
      const partial: typeof list = [];
      for (const b of list) {
        const nameLower = (b.name || "").toLowerCase();
        const divLower = (b.divisionNumber || "").toLowerCase();
        if (nameLower === qLower || divLower === qLower) {
          exact.push(b);
        } else if (
          nameLower.includes(qLower) ||
          divLower.includes(qLower) ||
          (isDigitsOnly &&
            stripped.length >= 4 &&
            (b.aadhaarNumber.startsWith(stripped) ||
              b.phone.startsWith(stripped)))
        ) {
          partial.push(b);
        }
      }
      list = [...exact, ...partial];
    }
  }

  if (divisionFilter) {
    list = list.filter((b) =>
      matchesDivisionFilter(b.divisionNumber, divisionFilter)
    );
  }

  // Sort (blank division always sorts last for division sorts)
  list.sort((a, b) => {
    if (sort === "div_asc" || sort === "div_desc") {
      const aDiv = (a.divisionNumber || "").trim();
      const bDiv = (b.divisionNumber || "").trim();
      if (!aDiv && !bDiv) return 0;
      if (!aDiv) return 1;
      if (!bDiv) return -1;
      const cmp = aDiv.localeCompare(bDiv, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      return sort === "div_asc" ? cmp : -cmp;
    }
    if (sort === "name_asc" || sort === "name_desc") {
      const aName = (a.name || "").trim();
      const bName = (b.name || "").trim();
      if (!aName && !bName) return 0;
      if (!aName) return 1;
      if (!bName) return -1;
      const cmp = aName.localeCompare(bName, undefined, { sensitivity: "base" });
      return sort === "name_asc" ? cmp : -cmp;
    }
    if (sort === "oldest") {
      return a.createdAt.getTime() - b.createdAt.getTime();
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return NextResponse.json({
    beneficiaries: list.map((b) => ({
      id: b.id,
      name: b.name,
      fatherOrSpouseName: b.fatherOrSpouseName,
      dob: b.dob,
      gender: b.gender,
      phone: b.phone,
      address: b.address,
      divisionNumber: b.divisionNumber,
      category: b.category,
      maskedAadhaar: maskAadhaar(b.aadhaarNumber),
      maskedVoterId: maskVoterId(b.voterIdNumber),
      hasAadhaarDoc: !!b.aadhaarDocId,
      remarks: b.remarks,
      createdAt: b.createdAt,
      _count: b._count,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createBeneficiarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.beneficiary.findUnique({
      where: { aadhaarNumber: data.aadhaarNumber },
      select: { id: true, name: true, deletedAt: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: "Beneficiary already exists",
          existingId: existing.id,
          existingName: existing.name,
        },
        { status: 409 }
      );
    }

    let finalRemarks = data.remarks || null;
    if (data.category === "OTHER" && data.categoryOther) {
      const catNote = `Category: ${data.categoryOther}`;
      finalRemarks = finalRemarks ? `${catNote} • ${finalRemarks}` : catNote;
    }

    const ben = await prisma.beneficiary.create({
      data: {
        name: data.name,
        fatherOrSpouseName: data.fatherOrSpouseName,
        dob: data.dob,
        gender: data.gender,
        phone: data.phone,
        address: data.address,
        divisionNumber: data.divisionNumber,
        category: data.category,
        aadhaarNumber: data.aadhaarNumber,
        voterIdNumber: data.voterIdNumber || null,
        aadhaarDocId: data.aadhaarDocId || null,
        remarks: finalRemarks,
        createdById: auth.user.id,
      },
    });

    return NextResponse.json(
      {
        beneficiary: {
          id: ben.id,
          name: ben.name,
          phone: ben.phone,
          divisionNumber: ben.divisionNumber,
          category: ben.category,
          remarks: ben.remarks,
          maskedAadhaar: maskAadhaar(ben.aadhaarNumber),
          maskedVoterId: maskVoterId(ben.voterIdNumber),
          createdAt: ben.createdAt,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to register beneficiary" },
      { status: 500 }
    );
  }
}
