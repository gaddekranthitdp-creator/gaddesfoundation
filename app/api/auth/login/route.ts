import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const identifier = parsed.data.username.trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { name: { equals: identifier, mode: "insensitive" } },
          { email: { equals: identifier.toLowerCase(), mode: "insensitive" } },
        ],
      },
    });

    if (!user || !user.active) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: (user.role === "MASTER" ? "MASTER" : "OPERATOR") as
        | "MASTER"
        | "OPERATOR",
    };

    const token = await signSessionToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser });
    setSessionCookie(res, token);
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
