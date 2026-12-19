import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth, requireMaster } from "@/lib/auth";
import { updateSettingsSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let settings = await prisma.orgSettings.findUnique({
    where: { id: "default" },
  });
  if (!settings) {
    settings = await prisma.orgSettings.create({
      data: { id: "default" },
    });
  }
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings" },
        { status: 400 }
      );
    }

    const settings = await prisma.$transaction(async (tx) => {
      const prev = await tx.orgSettings.findUnique({ where: { id: "default" } });
      const s = await tx.orgSettings.upsert({
        where: { id: "default" },
        update: parsed.data,
        create: { id: "default", ...parsed.data },
      });

      if (prev && prev.orgName !== s.orgName) {
        await logAudit(
          {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "EDIT",
            entity: "OrgSettings",
            entityId: "default",
            changes: [{ field: "Org Name", from: prev.orgName, to: s.orgName }],
          },
          tx
        );
      }

      return s;
    });

    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
