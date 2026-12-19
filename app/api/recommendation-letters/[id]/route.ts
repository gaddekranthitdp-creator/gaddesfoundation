import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { updateLetterSchema } from "@/lib/validators";
import { logAudit, type AuditChange } from "@/lib/audit";

async function handleUpdate(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateLetterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const existing = await prisma.referralLetter.findUnique({
      where: { id: params.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Letter not found" }, { status: 404 });
    }

    const d = parsed.data;
    const changes: AuditChange[] = [];
    if (d.to !== undefined && d.to !== existing.to) {
      changes.push({ field: "To", from: existing.to || "—", to: d.to || "—" });
    }
    if (d.referenceId !== undefined && d.referenceId !== existing.referenceId) {
      changes.push({
        field: "Reference",
        from: existing.referenceId || "None",
        to: d.referenceId || "None",
      });
    }
    if (d.fileId !== undefined && d.fileId !== existing.fileId) {
      changes.push({
        field: "File",
        from: existing.fileId || "None",
        to: d.fileId || "None",
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const l = await tx.referralLetter.update({
        where: { id: params.id },
        data: d,
      });

      if (changes.length > 0) {
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "EDIT",
            entity: "ReferralLetter",
            entityId: l.id,
            changes,
          },
          tx
        );
      }

      return l;
    });

    return NextResponse.json({ letter: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update recommendation letter" },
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

  const existing = await prisma.referralLetter.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Letter not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.referralLetter.delete({ where: { id: params.id } });
    await logAudit(
      {
        actorId: auth.user.id,
        actorRole: auth.user.role,
        action: "DELETE",
        entity: "ReferralLetter",
        entityId: params.id,
        changes: [
          {
            field: "Letter",
            from: `${existing.letterNo} (To: ${existing.to})`,
            to: "Deleted",
          },
        ],
      },
      tx
    );
  });

  return NextResponse.json({ ok: true });
}
