import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { computeMovementDelta, getStockStatus } from "@/lib/stock";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const item = await prisma.item.findUnique({
    where: { id: params.id },
    include: {
      stockMovements: {
        orderBy: { createdAt: "asc" },
        include: {
          createdBy: { select: { name: true } },
          refDistribution: {
            select: {
              id: true,
              receiptNo: true,
              beneficiary: { select: { name: true } },
            },
          },
        },
      },
      distributionItems: {
        orderBy: { distribution: { createdAt: "desc" } },
        include: {
          distribution: {
            select: {
              id: true,
              receiptNo: true,
              createdAt: true,
              beneficiary: { select: { name: true } },
              createdBy: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  let runningBalance = 0;
  const ledger = item.stockMovements.map((m) => {
    const delta = computeMovementDelta(m.type, m.quantity);
    runningBalance += delta;
    return {
      id: m.id,
      type: m.type,
      quantity: m.quantity,
      delta,
      runningBalance,
      reason: m.reason,
      supplier: m.supplier,
      refDistribution: m.refDistribution,
      createdBy: m.createdBy.name,
      createdAt: m.createdAt,
    };
  });

  const totalGivenCount = item.distributionItems.reduce(
    (s, d) => s + d.quantity,
    0
  );
  const totalAmountPaise = item.distributionItems.reduce(
    (s, d) => s + (d.amountPaise ?? 0),
    0
  );

  return NextResponse.json({
    item: {
      id: item.id,
      code: item.code,
      name: item.name,
      category: item.category,
      unit: item.unit,
      description: item.description,
      reorderLevel: item.reorderLevel,
      isActive: item.isActive,
      isFinancial: item.isFinancial,
      stock: item.isFinancial ? 0 : runningBalance,
      totalGivenCount,
      totalAmountPaise,
      status: getStockStatus(runningBalance, item.reorderLevel, item.isFinancial),
    },
    ledger: ledger.reverse(),
    financialEntries: item.isFinancial ? item.distributionItems : [],
  });
}
