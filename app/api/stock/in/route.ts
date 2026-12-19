import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireMaster } from "@/lib/auth";
import { addStockInSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";
import { getStock } from "@/lib/stock";

export async function POST(req: Request) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = addStockInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid stock entry" },
        { status: 400 }
      );
    }

    const { itemId, quantity, supplier, reason } = parsed.data;
    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item || !item.isActive) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    if (item.isFinancial) {
      return NextResponse.json(
        { error: "Financial Help is not stock-tracked" },
        { status: 400 }
      );
    }

    const movement = await prisma.$transaction(async (tx) => {
      const before = await getStock(itemId, tx);
      const m = await tx.stockMovement.create({
        data: {
          itemId,
          type: "IN",
          quantity,
          supplier: supplier || null,
          reason: reason || "Stock added",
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
              from: String(before),
              to: `${before + quantity} (+${quantity}${reason ? `, ${reason}` : ""})`,
            },
          ],
        },
        tx
      );

      return m;
    });

    return NextResponse.json({ movement }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add stock entry" },
      { status: 500 }
    );
  }
}
