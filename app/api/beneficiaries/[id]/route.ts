import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth, requireMaster } from "@/lib/auth";
import { updateBeneficiarySchema } from "@/lib/validators";
import {
  formatAadhaarGrouped,
  maskAadhaar,
  maskVoterId,
} from "@/lib/aadhaar";
import { logAudit, type AuditChange } from "@/lib/audit";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const ben = await prisma.beneficiary.findFirst({
    where: { id: params.id, deletedAt: null },
    include: {
      createdBy: { select: { name: true } },
      aadhaarDoc: {
        select: { id: true, originalName: true, mime: true, size: true },
      },
      distributions: {
        orderBy: { createdAt: "desc" },
        include: {
          createdBy: { select: { name: true } },
          items: {
            include: {
              item: {
                select: { id: true, code: true, name: true, unit: true, isFinancial: true },
              },
            },
          },
        },
      },
      referralLetters: {
        orderBy: { issuedAt: "desc" },
        include: {
          issuedBy: { select: { name: true } },
          reference: { select: { id: true, name: true } },
          file: { select: { id: true, originalName: true, mime: true, size: true } },
        },
      },
      ttdBookings: {
        orderBy: { date: "desc" },
        include: {
          reference: { select: { id: true, name: true } },
          createdBy: { select: { name: true } },
        },
      },
    },
  });

  if (!ben) {
    return NextResponse.json({ error: "Beneficiary not found" }, { status: 404 });
  }

  return NextResponse.json({
    beneficiary: {
      id: ben.id,
      name: ben.name,
      fatherOrSpouseName: ben.fatherOrSpouseName,
      dob: ben.dob,
      gender: ben.gender,
      phone: ben.phone,
      address: ben.address,
      divisionNumber: ben.divisionNumber,
      category: ben.category,
      aadhaarNumber: ben.aadhaarNumber,
      formattedAadhaar: formatAadhaarGrouped(ben.aadhaarNumber),
      maskedAadhaar: maskAadhaar(ben.aadhaarNumber),
      voterIdNumber: ben.voterIdNumber,
      maskedVoterId: maskVoterId(ben.voterIdNumber),
      aadhaarDoc: ben.aadhaarDoc,
      remarks: ben.remarks,
      createdAt: ben.createdAt,
      createdBy: ben.createdBy,
      distributions: ben.distributions,
      referralLetters: ben.referralLetters,
      ttdBookings: ben.ttdBookings,
    },
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateBeneficiarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const existing = await prisma.beneficiary.findFirst({
      where: { id: params.id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Beneficiary not found" },
        { status: 404 }
      );
    }

    const d = parsed.data;
    const changes: AuditChange[] = [];
    const fieldLabels: Array<[keyof typeof d, string, unknown]> = [
      ["name", "Name", existing.name],
      ["fatherOrSpouseName", "Father / Spouse", existing.fatherOrSpouseName],
      ["dob", "DOB", existing.dob],
      ["gender", "Gender", existing.gender],
      ["phone", "Phone", existing.phone],
      ["address", "Address", existing.address],
      ["divisionNumber", "Division", existing.divisionNumber],
      ["category", "Category", existing.category],
      ["voterIdNumber", "Voter ID", existing.voterIdNumber],
      ["aadhaarDocId", "Aadhaar Doc", existing.aadhaarDocId],
      ["remarks", "Remarks", existing.remarks],
    ];

    for (const [key, label, prev] of fieldLabels) {
      if (d[key] !== undefined && String(d[key] ?? "") !== String(prev ?? "")) {
        changes.push({
          field: label,
          from: String(prev ?? ""),
          to: String(d[key] ?? ""),
        });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.beneficiary.update({
        where: { id: params.id },
        data: d,
      });

      if (changes.length > 0) {
        const isDocReplace =
          changes.length === 1 && changes[0].field === "Aadhaar Doc";
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: isDocReplace ? "REPLACE" : "EDIT",
            entity: "Beneficiary",
            entityId: b.id,
            changes,
          },
          tx
        );
      }

      return b;
    });

    return NextResponse.json({
      beneficiary: {
        ...updated,
        formattedAadhaar: formatAadhaarGrouped(updated.aadhaarNumber),
        maskedAadhaar: maskAadhaar(updated.aadhaarNumber),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update beneficiary" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  const existing = await prisma.beneficiary.findFirst({
    where: { id: params.id, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: "Beneficiary not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.beneficiary.update({
      where: { id: params.id },
      data: { deletedAt: new Date() },
    });

    await logAudit(
      {
        actorId: auth.user.id,
        actorRole: auth.user.role,
        action: "DELETE",
        entity: "Beneficiary",
        entityId: params.id,
        changes: [
          {
            field: "Record",
            from: `${existing.name} (${maskAadhaar(existing.aadhaarNumber)})`,
            to: "Deleted",
          },
        ],
      },
      tx
    );
  });

  return NextResponse.json({ ok: true });
}
