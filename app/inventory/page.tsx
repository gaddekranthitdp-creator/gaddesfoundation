"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatRupees } from "@/lib/stock";

interface ItemRow {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  reorderLevel: number;
  isFinancial: boolean;
  stock: number;
  totalGivenCount: number;
  totalAmountPaise: number;
  status: "IN_STOCK" | "LOW" | "OUT" | "FINANCIAL";
}

function StatusBadge({ status }: { status: ItemRow["status"] }) {
  if (status === "FINANCIAL") {
    return (
      <span className="rounded-md bg-[#F5B700]/30 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1F1410]">
        Financial
      </span>
    );
  }
  if (status === "IN_STOCK") {
    return (
      <span className="rounded-md bg-[#2E7D32]/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#2E7D32]">
        In Stock
      </span>
    );
  }
  if (status === "LOW") {
    return (
      <span className="rounded-md bg-[#F5B700] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1F1410]">
        LOW
      </span>
    );
  }
  return (
    <span className="rounded-md bg-[#B3261E]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#B3261E]">
      OUT
    </span>
  );
}

export default function InventoryPage() {
  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddStock, setShowAddStock] = useState(false);
  const [showAddType, setShowAddType] = useState(false);

  const [stockForm, setStockForm] = useState({
    itemId: "",
    quantity: "10",
    supplier: "",
    reason: "",
  });
  const [typeForm, setTypeForm] = useState({
    name: "",
    openingStock: "",
  });
  const [error, setError] = useState("");
  const [typeError, setTypeError] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/items")
      .then((r) => r.json())
      .then((d) => {
        const list: ItemRow[] = d.items || [];
        setItems(list);
        const firstPhysical = list.find((i) => !i.isFinancial);
        if (firstPhysical && !stockForm.itemId) {
          setStockForm((f) => ({ ...f, itemId: firstPhysical.id }));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleStockIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/stock/in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stockForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add stock");
        return;
      }
      setShowAddStock(false);
      setStockForm((f) => ({ ...f, quantity: "10", supplier: "" }));
      load();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddType(e: React.FormEvent) {
    e.preventDefault();
    setTypeError("");
    setSaving(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(typeForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setTypeError(data.error || "Failed to add item type");
        return;
      }
      setShowAddType(false);
      setTypeForm({ name: "", openingStock: "" });
      load();
    } catch {
      setTypeError("Network error");
    } finally {
      setSaving(false);
    }
  }

  const physicalItems = items.filter((i) => !i.isFinancial);

  return (
    <AppShell>
      {(user) => (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
            {user.role === "MASTER" && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddType(true)}
                  className="btn-secondary"
                >
                  <Plus className="h-4 w-4" />
                  Add item type
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStock(true)}
                  className="btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  Add stock
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <CardSkeleton rows={4} />
          ) : (
            <>
              {/* Desktop Plain List Table */}
              <div className="hidden md:block card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Name</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">
                        In Stock
                      </th>
                      <th className="px-4 py-3 text-right font-medium">Given</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Ledger
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADFCB]/60">
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#FFFBF2] transition-colors"
                      >
                        <td className="px-4 py-3.5 font-semibold text-[#1F1410]">
                          <Link
                            href={`/inventory/${item.id}`}
                            className="hover:text-[#B3261E] hover:underline"
                          >
                            {item.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold">
                          {item.isFinancial
                            ? "—"
                            : `${item.stock} ${item.unit}`}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {item.isFinancial ? (
                            <span className="font-semibold text-[#B3261E]">
                              {formatRupees(item.totalAmountPaise)} (
                              {item.totalGivenCount})
                            </span>
                          ) : (
                            <span>
                              {item.totalGivenCount} {item.unit}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={`/inventory/${item.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B3261E] hover:underline"
                          >
                            View
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Plain Cards */}
              <div className="md:hidden space-y-2.5">
                {items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/inventory/${item.id}`}
                    className="card p-4 flex items-center justify-between gap-3 hover:border-[#B3261E] transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold">{item.name}</p>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="text-xs text-[#6B5E57]">
                        {item.isFinancial
                          ? `Given: ${formatRupees(item.totalAmountPaise)} (${item.totalGivenCount} entries)`
                          : `In stock: ${item.stock} ${item.unit} • Given: ${item.totalGivenCount}`}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#6B5E57] shrink-0" />
                  </Link>
                ))}
              </div>
            </>
          )}

          {/* Add Stock Modal */}
          {showAddStock && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl">
                <h2 className="text-base font-semibold mb-4">
                  Add Stock Entry (IN)
                </h2>
                <form onSubmit={handleStockIn} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Item</label>
                    <select
                      value={stockForm.itemId}
                      onChange={(e) =>
                        setStockForm({ ...stockForm, itemId: e.target.value })
                      }
                      className="input-field"
                    >
                      {physicalItems.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} (In stock: {it.stock})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={stockForm.quantity}
                      onChange={(e) =>
                        setStockForm({ ...stockForm, quantity: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Supplier (Optional)
                    </label>
                    <input
                      placeholder="Supplier / Store name"
                      value={stockForm.supplier}
                      onChange={(e) =>
                        setStockForm({ ...stockForm, supplier: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Note (Optional)
                    </label>
                    <input
                      placeholder="Notes"
                      value={stockForm.reason}
                      onChange={(e) =>
                        setStockForm({ ...stockForm, reason: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  {error && (
                    <p className="text-xs font-medium text-[#B3261E]">
                      {error}
                    </p>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddStock(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      {saving ? "Saving..." : "Record Stock In"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Add Item Type Modal */}
          {showAddType && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl">
                <h2 className="text-base font-semibold mb-4">Add Item Type</h2>
                <form onSubmit={handleAddType} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Item Name *
                    </label>
                    <input
                      required
                      placeholder="e.g. Wheelchair, School Kit"
                      value={typeForm.name}
                      onChange={(e) =>
                        setTypeForm({ ...typeForm, name: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Opening Stock (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={typeForm.openingStock}
                      onChange={(e) =>
                        setTypeForm({
                          ...typeForm,
                          openingStock: e.target.value,
                        })
                      }
                      className="input-field"
                    />
                  </div>
                  {typeError && (
                    <p className="text-xs font-medium text-[#B3261E]">
                      {typeError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddType(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      {saving ? "Saving..." : "Create Item Type"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
