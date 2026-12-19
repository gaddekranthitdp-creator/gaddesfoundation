import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createCmrfSchema } from "@/lib/validators";
import { maskAadhaar } from "@/lib/aadhaar";
import { deriveCmrfStatus } from "@/lib/format";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get("status") || "ALL";

  const rows = await prisma.cmrfRecord.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      beneficiary: {
        select: { id: true, name: true, aadhaarNumber: true, divisionNumber: true },
      },
      sentLetterFile: {
        select: { id: true, originalName: true, mime: true, size: true },
      },
      receivedLetterFile: {
        select: { id: true, originalName: true, mime: true, size: true },
      },
      createdBy: { select: { name: true } },
    },
  });

  const mapped = rows
    .map((r) => ({
      ...r,
      status: deriveCmrfStatus(r),
      beneficiary: r.beneficiary
        ? {
            ...r.beneficiary,
            maskedAadhaar: maskAadhaar(r.beneficiary.aadhaarNumber),
          }
        : null,
    }))
    .filter((r) => statusFilter === "ALL" || r.status === statusFilter);

  return NextResponse.json({ records: mapped });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createCmrfSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid CMRF entry" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const hasStep2 =
      Boolean(d.receivedLetterFileId) || d.sanctionedRupees !== null;

    const record = await prisma.cmrfRecord.create({
      data: {
        beneficiaryId: d.beneficiaryId || null,
        cmrfNumber: d.cmrfNumber || null,
        chequeNumber: d.chequeNumber || null,
        type: d.type || null,
        requestedAmount:
          d.requestedRupees !== null ? d.requestedRupees * 100 : null,
        sanctionedAmount:
          d.sanctionedRupees !== null ? d.sanctionedRupees * 100 : null,
        sentLetterFileId: d.sentLetterFileId || null,
        receivedLetterFileId: d.receivedLetterFileId || null,
        receivedAt: hasStep2 ? new Date() : null,
        createdById: auth.user.id,
      },
    });

    return NextResponse.json(
      { record: { ...record, status: deriveCmrfStatus(record) } },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create CMRF entry" },
      { status: 500 }
    );
  }
}
