import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { updateReferenceSchema } from "@/lib/validators";
import { logAudit, type AuditChange } from "@/lib/audit";

export async function PUT(
  req: Request,
  ctx: { params: { id: string } }
) {
  return PATCH(req, ctx);
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateReferenceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reference" },
        { status: 400 }
      );
    }

    const existing = await prisma.reference.findUnique({
      where: { id: params.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Reference not found" }, { status: 404 });
    }

    const d = parsed.data;
    const changes: AuditChange[] = [];
    if (d.name !== undefined && d.name !== existing.name)
      changes.push({ field: "Name", from: existing.name || "—", to: d.name || "—" });
    if (d.phone !== undefined && d.phone !== existing.phone)
      changes.push({ field: "Phone", from: existing.phone || "—", to: d.phone || "—" });
    if (d.relation !== undefined && d.relation !== existing.relation)
      changes.push({ field: "Relation", from: existing.relation || "—", to: d.relation || "—" });
    if (d.address !== undefined && d.address !== existing.address)
      changes.push({ field: "Address", from: existing.address || "—", to: d.address || "—" });

    const reference = await prisma.$transaction(async (tx) => {
      const updated = await tx.reference.update({
        where: { id: params.id },
        data: d,
      });

      if (changes.length > 0) {
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "EDIT",
            entity: "Reference",
            entityId: updated.id,
            changes,
          },
          tx
        );
      }

      return updated;
    });

    return NextResponse.json({ reference });
  } catch {
    return NextResponse.json(
      { error: "Failed to update reference" },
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

  const existing = await prisma.reference.findUnique({
    where: { id: params.id },
    include: {
      _count: { select: { referralLetters: true, ttdBookings: true } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Reference not found" }, { status: 404 });
  }

  if (existing._count.referralLetters > 0 || existing._count.ttdBookings > 0) {
    return NextResponse.json(
      { error: "Reference is in use by existing recommendation letters or TTD bookings" },
      { status: 409 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.reference.delete({ where: { id: params.id } });
    await logAudit(
      {
        actorId: auth.user.id,
        actorRole: auth.user.role,
        action: "DELETE",
        entity: "Reference",
        entityId: params.id,
        changes: [{ field: "Reference", from: existing.name || "Unnamed", to: "Deleted" }],
      },
      tx
    );
  });

  return NextResponse.json({ ok: true });
}
