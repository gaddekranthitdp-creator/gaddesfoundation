import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth, requireMaster } from "@/lib/auth";
import { getAllItemsWithStock } from "@/lib/stock";
import { createItemSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const items = await getAllItemsWithStock(false);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const auth = await requireMaster();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item type" },
        { status: 400 }
      );
    }

    const { name, openingStock } = parsed.data;
    const allItems = await prisma.item.findMany({
      select: { name: true },
    });
    const dup = allItems.find(
      (i) => i.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (dup) {
      return NextResponse.json(
        { error: `Item "${dup.name}" already exists` },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.item.count();
      const code = `GF-${String(count + 1).padStart(2, "0")}`;

      const item = await tx.item.create({
        data: {
          code,
          name,
          category: "General",
          unit: "pcs",
          isActive: true,
          isFinancial: false,
        },
      });

      if (openingStock > 0) {
        await tx.stockMovement.create({
          data: {
            itemId: item.id,
            type: "IN",
            quantity: openingStock,
            reason: "Opening stock for new item type",
            createdById: auth.user.id,
          },
        });
      }

      await logAudit(
        {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "EDIT",
          entity: "Item",
          entityId: item.id,
          changes: [
            {
              field: "New Item Type",
              from: "None",
              to: `${item.name} (Opening stock: ${openingStock})`,
            },
          ],
        },
        tx
      );

      return item;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add item type" },
      { status: 500 }
    );
  }
}
