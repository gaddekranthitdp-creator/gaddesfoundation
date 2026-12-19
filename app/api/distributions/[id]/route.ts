import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { maskAadhaar } from "@/lib/aadhaar";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const [dist, settings] = await Promise.all([
    prisma.distribution.findUnique({
      where: { id: params.id },
      include: {
        beneficiary: true,
        createdBy: { select: { name: true, role: true } },
        items: {
          include: {
            item: { select: { code: true, name: true, unit: true, isFinancial: true } },
          },
        },
      },
    }),
    prisma.orgSettings.findUnique({ where: { id: "default" } }),
  ]);

  if (!dist) {
    return NextResponse.json(
      { error: "Distribution receipt not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    distribution: {
      ...dist,
      beneficiary: dist.beneficiary
        ? {
            id: dist.beneficiary.id,
            name: dist.beneficiary.name,
            fatherOrSpouseName: dist.beneficiary.fatherOrSpouseName,
            phone: dist.beneficiary.phone,
            divisionNumber: dist.beneficiary.divisionNumber,
            address: dist.beneficiary.address,
            category: dist.beneficiary.category,
            maskedAadhaar: maskAadhaar(dist.beneficiary.aadhaarNumber),
          }
        : null,
    },
    settings,
  });
}
