import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { getAllItemsWithStock } from "@/lib/stock";

export async function GET(req: Request) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");

  const distWhere: Record<string, unknown> = {};
  const letterWhere: Record<string, unknown> = {};

  if (dateFrom || dateTo) {
    const range: Record<string, Date> = {};
    if (dateFrom) range.gte = new Date(`${dateFrom}T00:00:00+05:30`);
    if (dateTo) range.lte = new Date(`${dateTo}T23:59:59+05:30`);
    distWhere.createdAt = range;
    letterWhere.issuedAt = range;
  }

  const [items, distributions, letters] = await Promise.all([
    getAllItemsWithStock(false),
    prisma.distribution.findMany({
      where: distWhere,
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        items: {
          include: {
            item: {
              select: { id: true, code: true, name: true, category: true, isFinancial: true },
            },
          },
        },
      },
    }),
    prisma.referralLetter.findMany({
      where: letterWhere,
      include: {
        beneficiary: { select: { name: true, divisionNumber: true } },
        reference: { select: { name: true } },
        issuedBy: { select: { name: true } },
      },
      orderBy: { issuedAt: "desc" },
    }),
  ]);

  const byCategoryMap = new Map<string, number>();
  const byOperatorMap = new Map<
    string,
    { name: string; distributions: number; totalUnits: number; totalPaise: number }
  >();

  for (const d of distributions) {
    const op = byOperatorMap.get(d.createdBy.id) ?? {
      name: d.createdBy.name,
      distributions: 0,
      totalUnits: 0,
      totalPaise: 0,
    };
    op.distributions += 1;

    for (const line of d.items) {
      op.totalUnits += line.quantity;
      op.totalPaise += line.amountPaise ?? 0;

      byCategoryMap.set(
        line.item.category,
        (byCategoryMap.get(line.item.category) ?? 0) + line.quantity
      );
    }

    byOperatorMap.set(d.createdBy.id, op);
  }

  return NextResponse.json({
    stockSummary: items,
    distributionsByCategory: Array.from(byCategoryMap.entries()).map(
      ([category, quantity]) => ({ category, quantity })
    ),
    distributionsByOperator: Array.from(byOperatorMap.values()),
    lettersSummary: {
      total: letters.length,
      list: letters,
    },
    totalDistributions: distributions.length,
  });
}
