import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./db";

export type Role = "MASTER" | "OPERATOR";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const COOKIE_NAME = "gaddes_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "gaddes-foundation-local-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || !payload.email || !payload.role) return null;
    return {
      id: String(payload.sub),
      name: String(payload.name || ""),
      email: String(payload.email),
      role: payload.role === "MASTER" ? "MASTER" : "OPERATOR",
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: parsed.id },
    select: { id: true, name: true, email: true, role: true, active: true },
  });

  if (!dbUser || !dbUser.active) return null;

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role === "MASTER" ? "MASTER" : "OPERATOR",
  };
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.COOKIE_SECURE === "true",
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function requireAuth(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getSession();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { user };
}

export async function requireMaster(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (auth.user.role !== "MASTER") {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Master access required" },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}
