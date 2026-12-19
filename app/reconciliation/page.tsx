"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatIST } from "@/lib/format";

interface ReconItem {
  id: string;
  code: string;
  name: string;
  unit: string;
  totalIn: number;
  totalOut: number;
  totalAdjustment: number;
  stock: number;
  suggestedPhysicalCount: number;
}

interface ReconData {
  items: ReconItem[];
  dailySummary: {
    todayIn: number;
    todayOut: number;
    totalSystemStock: number;
  };
  recentAdjustments: Array<{
    id: string;
    quantity: number;
    reason: string;
    createdAt: string;
    item: { code: string; name: string };
    createdBy: { name: string };
  }>;
}

export default function ReconciliationPage() {
  const [data, setData] = useState<ReconData | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  function load() {
    setLoading(true);
    fetch("/api/reconciliation")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ReconData | null) => {
        if (d) {
          setData(d);
          const initCounts: Record<string, number> = {};
          for (const it of d.items) {
            initCounts[it.id] = it.suggestedPhysicalCount;
          }
          setCounts(initCounts);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function approveAdjustment(item: ReconItem) {
    const physicalCount = counts[item.id] ?? item.stock;
    const reason = (reasons[item.id] || "").trim() || "Physical count variance";
    setMsg("");
    setSavingId(item.id);
    try {
      const res = await fetch("/api/reconciliation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, physicalCount, reason }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg(d.error || "Failed to record adjustment");
        return;
      }
      setMsg(`Adjustment approved for ${item.code} (${item.name}).`);
      load();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AppShell>
      {(user) => {
        if (user.role !== "MASTER") {
          return (
            <div className="card p-6 text-sm">
              Forbidden: Reconciliation is accessible to Master users only.
            </div>
          );
        }

        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-semibold tracking-tight">
              Reconciliation
            </h1>

            {msg && (
              <div className="rounded-xl border border-[#111111] bg-[#fafafa] px-4 py-3 text-xs font-medium">
                {msg}
              </div>
            )}

            {loading || !data ? (
              <CardSkeleton rows={5} />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="card p-4">
                    <p className="text-xs text-[#737373]">Today Stock IN</p>
                    <p className="mt-1 text-2xl font-semibold">
                      {data.dailySummary.todayIn}
                    </p>
                  </div>
                  <div className="card p-4">
                    <p className="text-xs text-[#737373]">Today Stock OUT</p>
                    <p className="mt-1 text-2xl font-semibold">
                      {data.dailySummary.todayOut}
                    </p>
                  </div>
                  <div className="card p-4">
                    <p className="text-xs text-[#737373]">
                      Total System Stock
                    </p>
                    <p className="mt-1 text-2xl font-semibold">
                      {data.dailySummary.totalSystemStock}
                    </p>
                  </div>
                </div>

                {/* Desktop Table */}
                <div className="hidden lg:block card overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-[#fafafa] border-b border-[#d4d4d4] text-xs text-[#737373]">
                      <tr>
                        <th className="px-3 py-3 text-left">Item</th>
                        <th className="px-3 py-3 text-right">IN</th>
                        <th className="px-3 py-3 text-right">OUT</th>
                        <th className="px-3 py-3 text-right">Adj</th>
                        <th className="px-3 py-3 text-right">System</th>
                        <th className="px-3 py-3 text-right">Physical</th>
                        <th className="px-3 py-3 text-right">Variance</th>
                        <th className="px-3 py-3 text-left">Reason &amp; Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f0f0]">
                      {data.items.map((it) => {
                        const phys = counts[it.id] ?? it.stock;
                        const variance = phys - it.stock;
                        const mismatch = variance !== 0 || it.stock < 0;
                        return (
                          <tr key={it.id}>
                            <td className="px-3 py-3">
                              <p className="font-medium">{it.name}</p>
                              <p className="font-mono text-xs text-[#737373]">
                                {it.code}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-right">{it.totalIn}</td>
                            <td className="px-3 py-3 text-right">{it.totalOut}</td>
                            <td className="px-3 py-3 text-right">
                              {it.totalAdjustment}
                            </td>
                            <td className="px-3 py-3 text-right font-semibold">
                              {it.stock}
                              {it.stock < 0 && (
                                <span className="ml-1 text-[10px] font-bold">
                                  [NEGATIVE]
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={phys}
                                onChange={(e) =>
                                  setCounts({
                                    ...counts,
                                    [it.id]: Number(e.target.value),
                                  })
                                }
                                className="input-field w-20 text-right py-1.5 min-h-[36px]"
                              />
                            </td>
                            <td className="px-3 py-3 text-right font-mono">
                              {mismatch ? (
                                <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                                  {variance > 0 ? `+${variance}` : variance}{" "}
                                  MISMATCH
                                </span>
                              ) : (
                                <span className="text-[#64748b]">0</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              {variance !== 0 ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    placeholder="Adjustment reason"
                                    value={reasons[it.id] || ""}
                                    onChange={(e) =>
                                      setReasons({
                                        ...reasons,
                                        [it.id]: e.target.value,
                                      })
                                    }
                                    className="input-field min-w-[160px] py-1.5 min-h-[36px] text-xs"
                                  />
                                  <button
                                    type="button"
                                    disabled={savingId === it.id}
                                    onClick={() => approveAdjustment(it)}
                                    className="btn-primary py-1.5 px-3 min-h-[36px] text-xs shrink-0"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-[#737373]">
                                  Reconciled
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="lg:hidden space-y-3">
                  {data.items.map((it) => {
                    const phys = counts[it.id] ?? it.stock;
                    const variance = phys - it.stock;
                    return (
                      <div key={it.id} className="card p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-mono text-xs text-[#737373]">
                              {it.code}
                            </p>
                            <p className="text-sm font-semibold">{it.name}</p>
                          </div>
                          <span className="text-xs font-bold">
                            {variance === 0
                              ? "RECONCILED"
                              : `MISMATCH (${variance > 0 ? `+${variance}` : variance})`}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <p className="text-[#737373]">System Stock</p>
                            <p className="text-base font-semibold">{it.stock}</p>
                          </div>
                          <div>
                            <label className="text-[#737373]">
                              Physical Count
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={phys}
                              onChange={(e) =>
                                setCounts({
                                  ...counts,
                                  [it.id]: Number(e.target.value),
                                })
                              }
                              className="input-field mt-1 py-1.5 min-h-[38px]"
                            />
                          </div>
                        </div>
                        {variance !== 0 && (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Reason"
                              value={reasons[it.id] || ""}
                              onChange={(e) =>
                                setReasons({
                                  ...reasons,
                                  [it.id]: e.target.value,
                                })
                              }
                              className="input-field py-1.5 min-h-[38px] text-xs"
                            />
                            <button
                              type="button"
                              disabled={savingId === it.id}
                              onClick={() => approveAdjustment(it)}
                              className="btn-primary py-1.5 px-3 min-h-[38px] text-xs shrink-0"
                            >
                              Approve
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Recent Adjustments */}
                <div className="card p-5 space-y-3">
                  <h2 className="text-sm font-semibold">
                    Recent Reconciliation Adjustments
                  </h2>
                  <div className="divide-y divide-[#f0f0f0] text-xs">
                    {data.recentAdjustments.map((adj) => (
                      <div
                        key={adj.id}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <span>
                          <strong className="font-mono">{adj.item.code}</strong>{" "}
                          {adj.item.name} ({adj.quantity > 0 ? `+${adj.quantity}` : adj.quantity}) — {adj.reason}
                        </span>
                        <span className="text-[#737373]">
                          {adj.createdBy.name} • {formatIST(adj.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        );
      }}
    </AppShell>
  );
}
