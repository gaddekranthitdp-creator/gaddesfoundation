import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createCorrectionSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const corrections = await prisma.correctionRequest.findMany({
    where:
      auth.user.role === "MASTER"
        ? undefined
        : { requestedById: auth.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      requestedBy: { select: { name: true, email: true } },
      resolvedBy: { select: { name: true } },
    },
  });

  return NextResponse.json({ corrections });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createCorrectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid correction request" },
        { status: 400 }
      );
    }

    const created = await prisma.correctionRequest.create({
      data: {
        entityType: parsed.data.entityType,
        entityId: parsed.data.entityId,
        note: parsed.data.note,
        status: "PENDING",
        requestedById: auth.user.id,
      },
    });

    return NextResponse.json({ correction: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to submit correction request" },
      { status: 500 }
    );
  }
}
