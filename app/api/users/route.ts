import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { createUserSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user fields" },
        { status: 400 }
      );
    }

    const existingByName = await prisma.user.findFirst({
      where: { name: { equals: parsed.data.name, mode: "insensitive" } },
    });
    if (existingByName) {
      return NextResponse.json(
        { error: "A user with this username already exists" },
        { status: 409 }
      );
    }

    const rawEmail = parsed.data.email?.trim().toLowerCase();
    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "user";
    const email = rawEmail || `${slug}@gaddes.local`;

    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail) {
      return NextResponse.json(
        { error: "A user with this username or email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          passwordHash,
          role: parsed.data.role,
          active: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });

      await logAudit(
        {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "EDIT",
          entity: "User",
          entityId: u.id,
          changes: [{ field: "Account", from: "None", to: `${u.email} (${u.role})` }],
        },
        tx
      );

      return u;
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
