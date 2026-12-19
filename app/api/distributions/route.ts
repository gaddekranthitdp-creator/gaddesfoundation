import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { addDistributionSchema } from "@/lib/validators";
import { formatSeqCode, getStock } from "@/lib/stock";
import { formatIST } from "@/lib/format";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const beneficiaryId = searchParams.get("beneficiaryId");

  const distributions = await prisma.distribution.findMany({
    where: beneficiaryId ? { beneficiaryId } : undefined,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      beneficiary: { select: { id: true, name: true, divisionNumber: true } },
      createdBy: { select: { name: true } },
      items: {
        include: {
          item: { select: { id: true, code: true, name: true, unit: true, isFinancial: true } },
        },
      },
    },
  });

  return NextResponse.json({ distributions });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = addDistributionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid distribution data" },
        { status: 400 }
      );
    }

    const { beneficiaryId, items, notes, confirmRepeat } = parsed.data;

    let beneficiaryName = "Unnamed";
    if (beneficiaryId) {
      const beneficiary = await prisma.beneficiary.findFirst({
        where: { id: beneficiaryId, deletedAt: null },
      });
      if (!beneficiary) {
        return NextResponse.json(
          { error: "Beneficiary not found" },
          { status: 404 }
        );
      }
      beneficiaryName = beneficiary.name || "Unnamed";
    }

    const dbItems = await prisma.item.findMany({
      where: { id: { in: items.map((l) => l.itemId) }, isActive: true },
    });
    const itemMap = new Map(dbItems.map((i) => [i.id, i]));

    for (const line of items) {
      if (!itemMap.get(line.itemId)) {
        return NextResponse.json(
          { error: "Selected item not found or inactive" },
          { status: 404 }
        );
      }
    }

    if (beneficiaryId && !confirmRepeat) {
      const previousItems = await prisma.distributionItem.findMany({
        where: {
          itemId: { in: items.map((l) => l.itemId) },
          distribution: { beneficiaryId },
        },
        orderBy: { distribution: { createdAt: "desc" } },
        include: {
          item: { select: { name: true } },
          distribution: { select: { createdAt: true, receiptNo: true } },
        },
      });

      if (previousItems.length > 0) {
        const first = previousItems[0];
        return NextResponse.json(
          {
            warning: "REPEAT_ITEM",
            message: `${beneficiaryName} already received ${first.item.name} on ${formatIST(first.distribution.createdAt)} (${first.distribution.receiptNo}). Tick confirmation to proceed.`,
          },
          { status: 409 }
        );
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const qtyByPhysicalItem = new Map<string, number>();
      for (const line of items) {
        const dbItem = itemMap.get(line.itemId)!;
        if (!dbItem.isFinancial) {
          qtyByPhysicalItem.set(
            line.itemId,
            (qtyByPhysicalItem.get(line.itemId) ?? 0) + line.quantity
          );
        }
      }

      for (const [itemId, needed] of Array.from(qtyByPhysicalItem.entries())) {
        const dbItem = itemMap.get(itemId)!;
        const available = await getStock(itemId, tx);
        if (available < needed) {
          throw new Error(
            `INSUFFICIENT_STOCK:${dbItem.name} (available ${available}, requested ${needed})`
          );
        }
      }

      const count = await tx.distribution.count();
      const receiptNo = formatSeqCode("DST", count + 1);

      const dist = await tx.distribution.create({
        data: {
          receiptNo,
          beneficiaryId: beneficiaryId || null,
          notes: notes || null,
          createdById: auth.user.id,
        },
      });

      for (const line of items) {
        const dbItem = itemMap.get(line.itemId)!;
        await tx.distributionItem.create({
          data: {
            distributionId: dist.id,
            itemId: line.itemId,
            quantity: dbItem.isFinancial ? 1 : line.quantity,
            amountPaise:
              dbItem.isFinancial && line.amountRupees !== undefined
                ? Math.round(line.amountRupees * 100)
                : null,
            note: line.note || null,
          },
        });

        if (!dbItem.isFinancial) {
          await tx.stockMovement.create({
            data: {
              itemId: line.itemId,
              type: "OUT",
              quantity: line.quantity,
              reason: `Distribution ${receiptNo} to ${beneficiaryName}`,
              refDistributionId: dist.id,
              createdById: auth.user.id,
            },
          });
        }
      }

      return dist;
    });

    return NextResponse.json({ distribution: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("INSUFFICIENT_STOCK:")) {
      return NextResponse.json(
        { error: `Insufficient stock for ${msg.replace("INSUFFICIENT_STOCK:", "")}` },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to record distribution" },
      { status: 500 }
    );
  }
}
