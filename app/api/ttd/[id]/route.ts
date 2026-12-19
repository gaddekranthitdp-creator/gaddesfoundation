import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { updateTtdBookingSchema } from "@/lib/validators";
import { logAudit, type AuditChange } from "@/lib/audit";

async function handleUpdate(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateTtdBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking update" },
        { status: 400 }
      );
    }

    const existing = await prisma.ttdBooking.findUnique({
      where: { id: params.id },
      include: {
        beneficiary: { select: { name: true } },
        reference: { select: { name: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const d = parsed.data;
    const changes: AuditChange[] = [];

    if (d.beneficiaryId !== undefined && d.beneficiaryId !== existing.beneficiaryId) {
      const nextBen = d.beneficiaryId
        ? await prisma.beneficiary.findUnique({
            where: { id: d.beneficiaryId },
            select: { name: true },
          })
        : null;
      changes.push({
        field: "Beneficiary",
        from: existing.beneficiary?.name || "—",
        to: nextBen?.name || "—",
      });
    }

    if (d.referenceId !== undefined && d.referenceId !== existing.referenceId) {
      const nextRef = d.referenceId
        ? await prisma.reference.findUnique({
            where: { id: d.referenceId },
            select: { name: true },
          })
        : null;
      changes.push({
        field: "Reference",
        from: existing.reference?.name || "—",
        to: nextRef?.name || "—",
      });
    }

    if (d.fileId !== undefined && d.fileId !== existing.fileId) {
      changes.push({
        field: "Document",
        from: existing.fileId || "None",
        to: d.fileId || "None",
      });
    }

    const booking = await prisma.$transaction(async (tx) => {
      const updated = await tx.ttdBooking.update({
        where: { id: params.id },
        data: d,
      });

      if (changes.length > 0) {
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "EDIT",
            entity: "TtdBooking",
            entityId: updated.id,
            changes,
          },
          tx
        );
      }

      return updated;
    });

    return NextResponse.json({ booking });
  } catch {
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  ctx: { params: { id: string } }
) {
  return handleUpdate(req, ctx);
}

export async function PATCH(
  req: Request,
  ctx: { params: { id: string } }
) {
  return handleUpdate(req, ctx);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  const existing = await prisma.ttdBooking.findUnique({
    where: { id: params.id },
    include: { beneficiary: { select: { name: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.ttdBooking.delete({ where: { id: params.id } });
    await logAudit(
      {
        actorId: auth.user.id,
        actorRole: auth.user.role,
        action: "DELETE",
        entity: "TtdBooking",
        entityId: params.id,
        changes: [
          {
            field: "Booking",
            from: `${existing.kind} ${existing.date} (${existing.beneficiary?.name || "—"})`,
            to: "Deleted",
          },
        ],
      },
      tx
    );
  });

  return NextResponse.json({ ok: true });
}
