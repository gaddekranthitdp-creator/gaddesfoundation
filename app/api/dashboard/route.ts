import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { getAllItemsWithStock } from "@/lib/stock";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalBeneficiaries,
    distributionsThisMonth,
    items,
    distItems,
    recentDistributions,
    recentStockIn,
    recentLetters,
    recentTtd,
  ] = await Promise.all([
    prisma.beneficiary.count({ where: { deletedAt: null } }),
    prisma.distribution.count({ where: { createdAt: { gte: monthStart } } }),
    getAllItemsWithStock(),
    prisma.distributionItem.findMany({
      include: { item: { select: { name: true, code: true, isFinancial: true } } },
    }),
    prisma.distribution.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        beneficiary: { select: { name: true } },
        createdBy: { select: { name: true } },
        items: { include: { item: { select: { name: true } } } },
      },
    }),
    prisma.stockMovement.findMany({
      where: { type: "IN" },
      take: 4,
      orderBy: { createdAt: "desc" },
      include: {
        item: { select: { name: true, code: true } },
        createdBy: { select: { name: true } },
      },
    }),
    prisma.referralLetter.findMany({
      take: 4,
      orderBy: { issuedAt: "desc" },
      include: {
        beneficiary: { select: { name: true } },
        issuedBy: { select: { name: true } },
      },
    }),
    prisma.ttdBooking.findMany({
      take: 4,
      orderBy: { createdAt: "desc" },
      include: {
        beneficiary: { select: { name: true } },
        createdBy: { select: { name: true } },
      },
    }),
  ]);

  const totalStockUnits = items
    .filter((i) => !i.isFinancial)
    .reduce((s, i) => s + i.stock, 0);
  const lowStockItems = items.filter(
    (i) => !i.isFinancial && i.status !== "IN_STOCK"
  );
  const totalFinancialPaise = distItems.reduce(
    (s, di) => s + (di.amountPaise ?? 0),
    0
  );

  const chartMap = new Map<string, { name: string; distributed: number }>();
  for (const di of distItems) {
    const key = di.item.code;
    const prev = chartMap.get(key) ?? {
      name: di.item.name,
      distributed: 0,
    };
    prev.distributed += di.quantity;
    chartMap.set(key, prev);
  }
  const chartData = Array.from(chartMap.values())
    .sort((a, b) => b.distributed - a.distributed)
    .slice(0, 9);

  const recentActivity = [
    ...recentDistributions.map((d) => ({
      id: `dist-${d.id}`,
      type: "DISTRIBUTION" as const,
      title: `${d.receiptNo} — ${d.beneficiary?.name || "Unnamed"}`,
      subtitle: d.items.map((i) => `${i.item.name} × ${i.quantity}`).join(", "),
      actor: d.createdBy.name,
      timestamp: d.createdAt.toISOString(),
      href: `/distribute/receipt/${d.id}`,
    })),
    ...recentStockIn.map((s) => ({
      id: `in-${s.id}`,
      type: "STOCK_IN" as const,
      title: `Stock In — ${s.item.name} (+${s.quantity})`,
      subtitle: s.supplier || s.reason || "—",
      actor: s.createdBy.name,
      timestamp: s.createdAt.toISOString(),
      href: `/inventory/${s.itemId}`,
    })),
    ...recentLetters.map((l) => ({
      id: `ref-${l.id}`,
      type: "LETTER" as const,
      title: `${l.letterNo} — ${l.beneficiary?.name || "Unnamed"}`,
      subtitle: `To: ${l.to || "—"}`,
      actor: l.issuedBy.name,
      timestamp: l.issuedAt.toISOString(),
      href: `/recommendation-letters`,
    })),
    ...recentTtd.map((t) => ({
      id: `ttd-${t.id}`,
      type: "TTD" as const,
      title: `TTD ${t.kind === "BREAK" ? "Break" : "Suprabhatam"} — ${t.beneficiary?.name || "Unnamed"}`,
      subtitle: `Darshan: ${t.date}`,
      actor: t.createdBy.name,
      timestamp: t.createdAt.toISOString(),
      href: t.kind === "BREAK" ? "/ttd/break" : "/ttd/suprabhatam",
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 10);

  return NextResponse.json({
    stats: {
      totalBeneficiaries,
      distributionsThisMonth,
      totalStockUnits,
      lowStockCount: lowStockItems.length,
      totalFinancialPaise,
    },
    chartData,
    lowStockItems,
    recentActivity,
  });
}
