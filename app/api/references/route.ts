import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createReferenceSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/aadhaar";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();

  let list = await prisma.reference.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { referralLetters: true, ttdBookings: true } },
    },
  });

  if (q) {
    const qLower = q.toLowerCase();
    const digits = normalizePhone(q);
    list = list.filter(
      (r) =>
        (r.name || "").toLowerCase().includes(qLower) ||
        (r.phone || "").includes(digits || q) ||
        (r.relation || "").toLowerCase().includes(qLower)
    );
  }

  return NextResponse.json({ references: list });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createReferenceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reference" },
        { status: 400 }
      );
    }

    const reference = await prisma.reference.create({
      data: {
        ...parsed.data,
        createdById: auth.user.id,
      },
    });

    return NextResponse.json({ reference }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create reference" },
      { status: 500 }
    );
  }
}
