import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { ttdBookingSchema } from "@/lib/validators";
import { isDateDisabled, isDisabledWeekday, isPastDateIST } from "@/lib/ttd";
import { maskAadhaar } from "@/lib/aadhaar";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind");
  const month = searchParams.get("month");

  const where: Record<string, unknown> = {};
  if (kind === "BREAK" || kind === "SUPRABHATAM") where.kind = kind;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    where.date = { startsWith: month };
  }

  const bookings = await prisma.ttdBooking.findMany({
    where,
    orderBy: { date: "asc" },
    include: {
      beneficiary: {
        select: { id: true, name: true, aadhaarNumber: true, divisionNumber: true },
      },
      reference: { select: { id: true, name: true, phone: true } },
      file: { select: { id: true, originalName: true, mime: true, size: true } },
      createdBy: { select: { name: true } },
    },
  });

  const formattedBookings = bookings.map((b) => ({
    ...b,
    edited: b.updatedAt.getTime() - b.createdAt.getTime() > 2000,
    beneficiary: b.beneficiary
      ? {
          ...b.beneficiary,
          maskedAadhaar: maskAadhaar(b.beneficiary.aadhaarNumber),
        }
      : null,
  }));

  return NextResponse.json({
    bookings: formattedBookings,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = ttdBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking data" },
        { status: 400 }
      );
    }

    const { kind, date, beneficiaryId, referenceId, fileId } = parsed.data;

    if (isDisabledWeekday(kind, date)) {
      return NextResponse.json(
        { error: `Darshan is not available on this weekday for ${kind}` },
        { status: 400 }
      );
    }
    if (isPastDateIST(date) || isDateDisabled(kind, date)) {
      return NextResponse.json(
        { error: "Cannot book a past or disabled date" },
        { status: 400 }
      );
    }

    if (beneficiaryId) {
      const ben = await prisma.beneficiary.findFirst({
        where: { id: beneficiaryId, deletedAt: null },
      });
      if (!ben) {
        return NextResponse.json({ error: "Beneficiary not found" }, { status: 404 });
      }
    }

    if (referenceId) {
      const ref = await prisma.reference.findUnique({ where: { id: referenceId } });
      if (!ref) {
        return NextResponse.json({ error: "Reference not found" }, { status: 404 });
      }
    }

    const booking = await prisma.ttdBooking.create({
      data: {
        kind,
        date,
        beneficiaryId: beneficiaryId || null,
        referenceId: referenceId || null,
        fileId: fileId || null,
        createdById: auth.user.id,
      },
      include: {
        beneficiary: { select: { id: true, name: true, aadhaarNumber: true } },
        reference: { select: { id: true, name: true } },
        createdBy: { select: { name: true } },
      },
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "This date already has a booking" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create TTD booking" },
      { status: 500 }
    );
  }
}
