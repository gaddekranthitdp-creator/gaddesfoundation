import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

export type StockStatus = "IN_STOCK" | "LOW" | "OUT" | "FINANCIAL";

export interface ItemWithStock {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  description: string;
  reorderLevel: number;
  isActive: boolean;
  isFinancial: boolean;
  stock: number;
  totalIn: number;
  totalOut: number;
  totalAdjustment: number;
  totalGivenCount: number;
  totalAmountPaise: number;
  status: StockStatus;
}

export function computeMovementDelta(type: string, quantity: number): number {
  if (type === "IN") return quantity;
  if (type === "OUT") return -quantity;
  return quantity;
}

export function getStockStatus(
  stock: number,
  reorderLevel: number,
  isFinancial = false
): StockStatus {
  if (isFinancial) return "FINANCIAL";
  if (stock <= 0) return "OUT";
  if (stock <= reorderLevel) return "LOW";
  return "IN_STOCK";
}

export async function getStock(
  itemId: string,
  tx?: Prisma.TransactionClient
): Promise<number> {
  const client = tx ?? prisma;
  const movements = await client.stockMovement.findMany({
    where: { itemId },
    select: { type: true, quantity: true },
  });
  return movements.reduce(
    (sum, m) => sum + computeMovementDelta(m.type, m.quantity),
    0
  );
}

export async function getAllItemsWithStock(
  includeArchived = false
): Promise<ItemWithStock[]> {
  const [items, movementGroups, distGroups] = await Promise.all([
    prisma.item.findMany({
      where: includeArchived ? undefined : { isActive: true },
      orderBy: { code: "asc" },
    }),
    prisma.stockMovement.groupBy({
      by: ["itemId", "type"],
      _sum: { quantity: true },
    }),
    prisma.distributionItem.groupBy({
      by: ["itemId"],
      _sum: { quantity: true, amountPaise: true },
    }),
  ]);

  const totals = new Map<
    string,
    { inQty: number; outQty: number; adjQty: number }
  >();
  for (const g of movementGroups) {
    const entry = totals.get(g.itemId) ?? { inQty: 0, outQty: 0, adjQty: 0 };
    const qty = g._sum.quantity ?? 0;
    if (g.type === "IN") entry.inQty += qty;
    else if (g.type === "OUT") entry.outQty += qty;
    else if (g.type === "ADJUSTMENT") entry.adjQty += qty;
    totals.set(g.itemId, entry);
  }

  const givenTotals = new Map<string, { qty: number; paise: number }>();
  for (const d of distGroups) {
    givenTotals.set(d.itemId, {
      qty: d._sum.quantity ?? 0,
      paise: d._sum.amountPaise ?? 0,
    });
  }

  return items.map((item) => {
    const t = totals.get(item.id) ?? { inQty: 0, outQty: 0, adjQty: 0 };
    const g = givenTotals.get(item.id) ?? { qty: 0, paise: 0 };
    const stock = item.isFinancial ? 0 : t.inQty - t.outQty + t.adjQty;
    return {
      id: item.id,
      code: item.code,
      name: item.name,
      category: item.category,
      unit: item.unit,
      description: item.description,
      reorderLevel: item.reorderLevel,
      isActive: item.isActive,
      isFinancial: item.isFinancial,
      stock,
      totalIn: t.inQty,
      totalOut: t.outQty,
      totalAdjustment: t.adjQty,
      totalGivenCount: g.qty,
      totalAmountPaise: g.paise,
      status: getStockStatus(stock, item.reorderLevel, item.isFinancial),
    };
  });
}

export function formatSeqCode(prefix: string, count: number): string {
  return `${prefix}-${String(count).padStart(4, "0")}`;
}

export function formatRupees(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}
