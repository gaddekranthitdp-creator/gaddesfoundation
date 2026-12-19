import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { getAllItemsWithStock, getStock } from "@/lib/stock";
import { reconciliationAdjustSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  const items = (await getAllItemsWithStock(false)).filter((i) => !i.isFinancial);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [todayIn, todayOut, recentAdjustments] = await Promise.all([
    prisma.stockMovement.aggregate({
      where: { type: "IN", createdAt: { gte: todayStart } },
      _sum: { quantity: true },
    }),
    prisma.stockMovement.aggregate({
      where: { type: "OUT", createdAt: { gte: todayStart } },
      _sum: { quantity: true },
    }),
    prisma.stockMovement.findMany({
      where: { type: "ADJUSTMENT" },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        item: { select: { code: true, name: true } },
        createdBy: { select: { name: true } },
      },
    }),
  ]);

  return NextResponse.json({
    items: items.map((item) => ({
      ...item,
      suggestedPhysicalCount: item.stock,
    })),
    dailySummary: {
      todayIn: todayIn._sum.quantity ?? 0,
      todayOut: todayOut._sum.quantity ?? 0,
      totalSystemStock: items.reduce((s, i) => s + i.stock, 0),
    },
    recentAdjustments,
  });
}

export async function POST(req: Request) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = reconciliationAdjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid adjustment" },
        { status: 400 }
      );
    }

    const { itemId, physicalCount, reason } = parsed.data;
    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item || item.isFinancial) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const systemStock = await getStock(itemId, tx);
      const delta = physicalCount - systemStock;
      if (delta === 0) {
        return { noChange: true as const };
      }

      const movement = await tx.stockMovement.create({
        data: {
          itemId,
          type: "ADJUSTMENT",
          quantity: delta,
          reason: `Reconciliation: ${reason}`,
          createdById: auth.user.id,
        },
      });

      await logAudit(
        {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "EDIT",
          entity: "Item",
          entityId: item.id,
          changes: [
            {
              field: `${item.name} Stock`,
              from: String(systemStock),
              to: `${physicalCount} (${reason})`,
            },
          ],
        },
        tx
      );

      return { noChange: false as const, movement };
    });

    if (result.noChange) {
      return NextResponse.json(
        { error: "Physical count matches system stock (0 variance)" },
        { status: 400 }
      );
    }

    return NextResponse.json({ movement: result.movement }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to record adjustment" },
      { status: 500 }
    );
  }
}
