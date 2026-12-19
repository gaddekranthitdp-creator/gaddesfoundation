import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createLetterSchema } from "@/lib/validators";
import { formatSeqCode } from "@/lib/stock";
import { maskAadhaar } from "@/lib/aadhaar";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const letters = await prisma.referralLetter.findMany({
    orderBy: { issuedAt: "desc" },
    include: {
      beneficiary: {
        select: { id: true, name: true, aadhaarNumber: true, divisionNumber: true },
      },
      reference: { select: { id: true, name: true, phone: true } },
      file: { select: { id: true, originalName: true, mime: true, size: true } },
      issuedBy: { select: { name: true } },
    },
  });

  return NextResponse.json({
    letters: letters.map((l) => ({
      ...l,
      beneficiary: l.beneficiary
        ? {
            ...l.beneficiary,
            maskedAadhaar: maskAadhaar(l.beneficiary.aadhaarNumber),
          }
        : null,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createLetterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid letter fields" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.beneficiaryId) {
      const beneficiary = await prisma.beneficiary.findFirst({
        where: { id: data.beneficiaryId, deletedAt: null },
      });
      if (!beneficiary) {
        return NextResponse.json({ error: "Beneficiary not found" }, { status: 404 });
      }
    }
    if (data.referenceId) {
      const reference = await prisma.reference.findUnique({
        where: { id: data.referenceId },
      });
      if (!reference) {
        return NextResponse.json({ error: "Reference not found" }, { status: 404 });
      }
    }
    if (data.fileId) {
      const file = await prisma.fileAsset.findUnique({ where: { id: data.fileId } });
      if (!file) {
        return NextResponse.json({ error: "Uploaded file not found" }, { status: 404 });
      }
    }

    const letter = await prisma.$transaction(async (tx) => {
      const count = await tx.referralLetter.count();
      const letterNo = formatSeqCode("REC", count + 1);

      return tx.referralLetter.create({
        data: {
          letterNo,
          beneficiaryId: data.beneficiaryId || null,
          referenceId: data.referenceId || null,
          to: data.to || null,
          fileId: data.fileId || null,
          isLegacy: false,
          issuedById: auth.user.id,
        },
      });
    });

    return NextResponse.json({ letter }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to issue recommendation letter" },
      { status: 500 }
    );
  }
}
