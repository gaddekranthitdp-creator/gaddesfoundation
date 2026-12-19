import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createBeneficiarySchema } from "@/lib/validators";
import { maskAadhaar, maskVoterId, normalizePhone } from "@/lib/aadhaar";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const rawQ = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();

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
    } else if (isDigitsOnly && stripped.length >= 4) {
      list = list.filter(
        (b) =>
          b.aadhaarNumber.startsWith(stripped) || b.phone.startsWith(stripped)
      );
    } else {
      const qLower = rawQ.toLowerCase();
      const exact: typeof list = [];
      const partial: typeof list = [];
      for (const b of list) {
        const nameLower = (b.name || "").toLowerCase();
        if (nameLower === qLower) exact.push(b);
        else if (nameLower.includes(qLower)) partial.push(b);
      }
      list = [...exact, ...partial];
    }
  }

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
        remarks: data.remarks || null,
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
