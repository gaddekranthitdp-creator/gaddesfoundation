"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatIST } from "@/lib/format";
import { formatRupees } from "@/lib/stock";

interface ItemLedgerData {
  item: {
    id: string;
    code: string;
    name: string;
    category: string;
    unit: string;
    isFinancial: boolean;
    reorderLevel: number;
    stock: number;
    totalGivenCount: number;
    totalAmountPaise: number;
  };
  ledger: Array<{
    id: string;
    type: string;
    quantity: number;
    delta: number;
    runningBalance: number;
    reason: string;
    supplier: string | null;
    createdBy: string;
    createdAt: string;
    refDistribution: {
      id: string;
      receiptNo: string;
      beneficiary: { name: string };
    } | null;
  }>;
  financialEntries: Array<{
    id: string;
    amountPaise: number | null;
    note: string | null;
    distribution: {
      id: string;
      receiptNo: string;
      createdAt: string;
      beneficiary: { name: string };
      createdBy: { name: string };
    };
  }>;
}

export default function ItemDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [data, setData] = useState<ItemLedgerData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/items/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.id]);

  return (
    <AppShell>
      {() => (
        <div className="space-y-6">
          <Link href="/inventory" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Inventory
          </Link>

          {loading || !data?.item ? (
            <CardSkeleton rows={4} />
          ) : (
            <>
              <div className="card p-5 space-y-2">
                <span className="rounded bg-[#F5B700]/30 px-2 py-0.5 text-xs font-semibold text-[#1F1410]">
                  {data.item.category}
                </span>
                <h1 className="text-2xl font-semibold">{data.item.name}</h1>
                <div className="pt-1 flex flex-wrap gap-6 text-sm">
                  {data.item.isFinancial ? (
                    <span>
                      Total Financial Help Given:{" "}
                      <strong className="text-[#B3261E]">
                        {formatRupees(data.item.totalAmountPaise)}
                      </strong>{" "}
                      ({data.item.totalGivenCount} distributions)
                    </span>
                  ) : (
                    <>
                      <span>
                        In Stock:{" "}
                        <strong>
                          {data.item.stock} {data.item.unit}
                        </strong>
                      </span>
                      <span>
                        Given:{" "}
                        <strong>
                          {data.item.totalGivenCount} {data.item.unit}
                        </strong>
                      </span>
                      <span>
                        Reorder Level: <strong>{data.item.reorderLevel}</strong>
                      </span>
                    </>
                  )}
                </div>
              </div>

              {data.item.isFinancial ? (
                <div className="space-y-3">
                  <h2 className="text-base font-semibold">
                    Financial Help Entries
                  </h2>
                  <div className="card divide-y divide-[#EADFCB]/60">
                    {data.financialEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <Link
                            href={`/distribute/receipt/${entry.distribution.id}`}
                            className="text-sm font-semibold hover:text-[#B3261E] hover:underline"
                          >
                            {entry.distribution.receiptNo} —{" "}
                            {entry.distribution.beneficiary.name}
                          </Link>
                          <p className="text-xs text-[#6B5E57]">
                            {entry.note || "—"} • by{" "}
                            {entry.distribution.createdBy.name}
                          </p>
                        </div>
                        <div className="sm:text-right">
                          <p className="text-sm font-bold text-[#B3261E]">
                            {formatRupees(entry.amountPaise ?? 0)}
                          </p>
                          <p className="text-[11px] text-[#6B5E57]">
                            {formatIST(entry.distribution.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <h2 className="text-base font-semibold">
                    Stock Ledger (Running Balance)
                  </h2>
                  <div className="hidden md:block card overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium">
                            Date &amp; Time
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Type
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Reason / Receipt
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            By
                          </th>
                          <th className="px-4 py-3 text-right font-medium">
                            Qty
                          </th>
                          <th className="px-4 py-3 text-right font-medium">
                            Balance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EADFCB]/50">
                        {data.ledger.map((row) => (
                          <tr key={row.id}>
                            <td className="px-4 py-3 text-xs text-[#6B5E57]">
                              {formatIST(row.createdAt)}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded bg-[#F5B700]/30 px-2 py-0.5 text-[10px] font-semibold">
                                {row.type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <p className="font-medium text-[#1F1410]">
                                {row.reason}
                              </p>
                              {row.supplier && (
                                <p className="text-[#6B5E57]">
                                  Supplier: {row.supplier}
                                </p>
                              )}
                              {row.refDistribution && (
                                <Link
                                  href={`/distribute/receipt/${row.refDistribution.id}`}
                                  className="underline text-[#B3261E]"
                                >
                                  {row.refDistribution.receiptNo}
                                </Link>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#6B5E57]">
                              {row.createdBy}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-semibold">
                              {row.delta > 0 ? `+${row.delta}` : row.delta}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold">
                              {row.runningBalance}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden space-y-2.5">
                    {data.ledger.map((row) => (
                      <div key={row.id} className="card p-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-[#F5B700]/30 px-2 py-0.5 text-[10px] font-semibold">
                            {row.type}
                          </span>
                          <span className="font-mono text-sm font-bold">
                            {row.delta > 0 ? `+${row.delta}` : row.delta} (Bal:{" "}
                            {row.runningBalance})
                          </span>
                        </div>
                        <p className="text-xs font-medium">{row.reason}</p>
                        <p className="text-[11px] text-[#6B5E57]">
                          {formatIST(row.createdAt)} • {row.createdBy}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
