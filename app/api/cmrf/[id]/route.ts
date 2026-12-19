import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth, requireMaster } from "@/lib/auth";
import { updateCmrfSchema } from "@/lib/validators";
import { logAudit, type AuditChange } from "@/lib/audit";
import { deriveCmrfStatus } from "@/lib/format";

async function handleUpdate(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const existing = await prisma.cmrfRecord.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "CMRF record not found" }, { status: 404 });
  }

  const currentStatus = deriveCmrfStatus(existing);
  const isMaster = auth.user.role === "MASTER";

  // Operator may ONLY add approval details ONCE while record is PENDING, filling empty fields only
  if (!isMaster && currentStatus !== "PENDING") {
    return NextResponse.json(
      { error: "Forbidden: Master access required to edit sanctioned records" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateCmrfSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    if (!isMaster) {
      // Operator: only fill empty approval fields (receivedLetterFileId, sanctionedAmount, or empty chequeNumber)
      const updateData: Record<string, unknown> = {};
      if (!existing.receivedLetterFileId && d.receivedLetterFileId) {
        updateData.receivedLetterFileId = d.receivedLetterFileId;
      }
      if (existing.sanctionedAmount === null && d.sanctionedRupees !== null) {
        updateData.sanctionedAmount = d.sanctionedRupees * 100;
      }
      if (!existing.chequeNumber && d.chequeNumber) {
        updateData.chequeNumber = d.chequeNumber;
      }
      if (
        !updateData.receivedLetterFileId &&
        updateData.sanctionedAmount === undefined
      ) {
        return NextResponse.json(
          { error: "Provide received letter or sanctioned amount to complete approval" },
          { status: 400 }
        );
      }
      updateData.receivedAt = new Date();

      const updated = await prisma.cmrfRecord.update({
        where: { id: params.id },
        data: updateData,
      });
      return NextResponse.json({
        record: { ...updated, status: deriveCmrfStatus(updated) },
      });
    }

    // Master: full edit + AuditLog
    const nextData = {
      beneficiaryId:
        d.beneficiaryId !== undefined ? d.beneficiaryId : existing.beneficiaryId,
      cmrfNumber:
        d.cmrfNumber !== undefined ? d.cmrfNumber : existing.cmrfNumber,
      chequeNumber:
        d.chequeNumber !== undefined ? d.chequeNumber : existing.chequeNumber,
      type: d.type !== undefined ? d.type : existing.type,
      requestedAmount:
        d.requestedRupees !== undefined
          ? d.requestedRupees !== null
            ? d.requestedRupees * 100
            : null
          : existing.requestedAmount,
      sanctionedAmount:
        d.sanctionedRupees !== undefined
          ? d.sanctionedRupees !== null
            ? d.sanctionedRupees * 100
            : null
          : existing.sanctionedAmount,
      sentLetterFileId:
        d.sentLetterFileId !== undefined
          ? d.sentLetterFileId
          : existing.sentLetterFileId,
      receivedLetterFileId:
        d.receivedLetterFileId !== undefined
          ? d.receivedLetterFileId
          : existing.receivedLetterFileId,
      receivedAt:
        existing.receivedAt ??
        (d.receivedLetterFileId || d.sanctionedRupees !== null
          ? new Date()
          : null),
    };

    const changes: AuditChange[] = [];
    if (nextData.cmrfNumber !== existing.cmrfNumber)
      changes.push({
        field: "CMRF No",
        from: existing.cmrfNumber || "—",
        to: nextData.cmrfNumber || "—",
      });
    if (nextData.chequeNumber !== existing.chequeNumber)
      changes.push({
        field: "Cheque No",
        from: existing.chequeNumber || "—",
        to: nextData.chequeNumber || "—",
      });
    if (nextData.type !== existing.type)
      changes.push({
        field: "Type",
        from: existing.type || "—",
        to: nextData.type || "—",
      });
    if (nextData.requestedAmount !== existing.requestedAmount)
      changes.push({
        field: "Requested ₹",
        from:
          existing.requestedAmount !== null
            ? String(existing.requestedAmount / 100)
            : "—",
        to:
          nextData.requestedAmount !== null
            ? String(nextData.requestedAmount / 100)
            : "—",
      });
    if (nextData.sanctionedAmount !== existing.sanctionedAmount)
      changes.push({
        field: "Sanctioned ₹",
        from:
          existing.sanctionedAmount !== null
            ? String(existing.sanctionedAmount / 100)
            : "—",
        to:
          nextData.sanctionedAmount !== null
            ? String(nextData.sanctionedAmount / 100)
            : "—",
      });

    const updated = await prisma.$transaction(async (tx) => {
      const rec = await tx.cmrfRecord.update({
        where: { id: params.id },
        data: nextData,
      });

      if (changes.length > 0) {
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "EDIT",
            entity: "CmrfRecord",
            entityId: rec.id,
            changes,
          },
          tx
        );
      }

      return rec;
    });

    return NextResponse.json({
      record: { ...updated, status: deriveCmrfStatus(updated) },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update CMRF record" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  return handleUpdate(req, ctx);
}

export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  return handleUpdate(req, ctx);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  const existing = await prisma.cmrfRecord.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "CMRF record not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.cmrfRecord.delete({ where: { id: params.id } });
    await logAudit(
      {
        actorId: auth.user.id,
        actorRole: auth.user.role,
        action: "DELETE",
        entity: "CmrfRecord",
        entityId: params.id,
        changes: [
          {
            field: "CMRF Record",
            from: existing.cmrfNumber || existing.id,
            to: "Deleted",
          },
        ],
      },
      tx
    );
  });

  return NextResponse.json({ ok: true });
}
