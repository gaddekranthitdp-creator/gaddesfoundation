import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { resolveCorrectionSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = resolveCorrectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.correctionRequest.update({
        where: { id: params.id },
        data: {
          status: parsed.data.status,
          resolvedById: auth.user.id,
        },
      });

      await logAudit(
        {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "EDIT",
          entity: c.entityType,
          entityId: c.entityId,
          changes: [
            {
              field: "Correction Request",
              from: "PENDING",
              to: parsed.data.status,
            },
          ],
        },
        tx
      );

      return c;
    });

    return NextResponse.json({ correction: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to resolve correction request" },
      { status: 500 }
    );
  }
}
