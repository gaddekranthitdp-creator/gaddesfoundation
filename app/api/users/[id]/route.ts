import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { updateUserSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  if (params.id === auth.user.id) {
    return NextResponse.json(
      { error: "You cannot deactivate or demote your own active account" },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    const prev = await prisma.user.findUnique({ where: { id: params.id } });
    if (!prev) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: params.id },
        data: parsed.data,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });

      const changes = [];
      if (parsed.data.active !== undefined && parsed.data.active !== prev.active) {
        changes.push({
          field: "Active",
          from: String(prev.active),
          to: String(parsed.data.active),
        });
      }
      if (parsed.data.role !== undefined && parsed.data.role !== prev.role) {
        changes.push({
          field: "Role",
          from: prev.role,
          to: parsed.data.role,
        });
      }
      if (changes.length > 0) {
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "EDIT",
            entity: "User",
            entityId: u.id,
            changes,
          },
          tx
        );
      }

      return u;
    });

    return NextResponse.json({ user });
  } catch {
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}
