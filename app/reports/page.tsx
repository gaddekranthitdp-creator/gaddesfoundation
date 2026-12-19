"use client";

import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatIST } from "@/lib/format";
import { formatRupees } from "@/lib/stock";

interface ReportsData {
  stockSummary: Array<{
    code: string;
    name: string;
    category: string;
    isFinancial: boolean;
    totalIn: number;
    totalOut: number;
    totalAdjustment: number;
    stock: number;
    totalGivenCount: number;
    totalAmountPaise: number;
  }>;
  distributionsByCategory: Array<{ category: string; quantity: number }>;
  distributionsByOperator: Array<{
    name: string;
    distributions: number;
    totalUnits: number;
    totalPaise: number;
  }>;
  lettersSummary: {
    total: number;
    list: Array<{
      id: string;
      letterNo: string;
      to: string;
      issuedAt: string;
      beneficiary: { name: string | null; divisionNumber: string | null } | null;
      reference: { name: string } | null;
    }>;
  };
  totalDistributions: number;
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    fetch(`/api/reports?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [dateFrom, dateTo]);

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["Name", "Category", "In Stock", "Given", "Financial Total (INR)"],
      ...data.stockSummary.map((s) => [
        `"${s.name}"`,
        s.category,
        s.isFinancial ? "N/A" : String(s.stock),
        String(s.totalGivenCount),
        s.isFinancial ? String(Math.round(s.totalAmountPaise / 100)) : "0",
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gaddes-foundation-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      {(user) => {
        if (user.role !== "MASTER") {
          return (
            <div className="card p-6 text-sm">
              Forbidden: Reports are accessible to Master users only.
            </div>
          );
        }

        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
              <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="btn-secondary"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-primary"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </button>
              </div>
            </div>

            <div className="card p-4 flex flex-col sm:flex-row gap-3 no-print">
              <div className="flex-1">
                <label className="block text-xs text-[#6B5E57] mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-[#6B5E57] mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {loading || !data ? (
              <CardSkeleton rows={5} />
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="card p-5 space-y-3">
                    <h2 className="text-sm font-semibold">
                      Distributions by Category ({data.totalDistributions} receipts)
                    </h2>
                    <div className="space-y-2">
                      {data.distributionsByCategory.map((c) => (
                        <div
                          key={c.category}
                          className="flex items-center justify-between text-sm py-1 border-b border-[#EADFCB]/50 last:border-0"
                        >
                          <span>{c.category}</span>
                          <span className="font-semibold">{c.quantity} units</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card p-5 space-y-3">
                    <h2 className="text-sm font-semibold">
                      Distributions by Operator
                    </h2>
                    <div className="space-y-2">
                      {data.distributionsByOperator.map((op) => (
                        <div
                          key={op.name}
                          className="flex items-center justify-between text-sm py-1 border-b border-[#EADFCB]/50 last:border-0"
                        >
                          <span>{op.name}</span>
                          <span className="font-semibold">
                            {op.distributions} receipts ({op.totalUnits} units
                            {op.totalPaise > 0
                              ? ` • ${formatRupees(op.totalPaise)}`
                              : ""}
                            )
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="card p-5 space-y-3">
                  <h2 className="text-sm font-semibold">Stock &amp; Aid Summary</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                        <tr>
                          <th className="px-3 py-2 text-left">Item</th>
                          <th className="px-3 py-2 text-right">IN</th>
                          <th className="px-3 py-2 text-right">OUT</th>
                          <th className="px-3 py-2 text-right">In Stock</th>
                          <th className="px-3 py-2 text-right">Given</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EADFCB]/50">
                        {data.stockSummary.map((s) => (
                          <tr key={s.code}>
                            <td className="px-3 py-2 font-medium">{s.name}</td>
                            <td className="px-3 py-2 text-right">
                              {s.isFinancial ? "—" : s.totalIn}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {s.isFinancial ? "—" : s.totalOut}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold">
                              {s.isFinancial ? "—" : s.stock}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold">
                              {s.isFinancial
                                ? formatRupees(s.totalAmountPaise)
                                : s.totalGivenCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card p-5 space-y-3">
                  <h2 className="text-sm font-semibold">
                    Recommendation Letters Issued ({data.lettersSummary.total})
                  </h2>
                  <div className="divide-y divide-[#EADFCB]/50 text-xs">
                    {data.lettersSummary.list.slice(0, 15).map((l) => (
                      <div
                        key={l.id}
                        className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <span>
                          <strong className="font-mono">{l.letterNo}</strong> —{" "}
                          {l.beneficiary?.name || "Unnamed"} (Div{" "}
                          {l.beneficiary?.divisionNumber || "—"}) →{" "}
                          {l.to || "—"}
                        </span>
                        <span className="text-[#6B5E57]">
                          {formatIST(l.issuedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }}
    </AppShell>
  );
}
