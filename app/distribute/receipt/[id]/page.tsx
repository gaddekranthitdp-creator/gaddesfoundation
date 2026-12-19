"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatIST, formatCategory } from "@/lib/format";
import { formatRupees } from "@/lib/stock";

interface ReceiptData {
  distribution: {
    id: string;
    receiptNo: string;
    notes: string | null;
    createdAt: string;
    createdBy: { name: string; role: string };
    beneficiary: {
      id: string;
      name: string;
      fatherOrSpouseName: string;
      phone: string;
      divisionNumber: string;
      address: string;
      category: string;
      maskedAadhaar: string;
    };
    items: Array<{
      id: string;
      quantity: number;
      amountPaise: number | null;
      note: string | null;
      item: { code: string; name: string; unit: string; isFinancial: boolean };
    }>;
  };
  settings: {
    orgName: string;
    orgAddress: string;
    letterheadHeader: string;
    signatoryTitle: string;
  } | null;
}

export default function ReceiptPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<ReceiptData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/distributions/${params.id}`)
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
        <div className="space-y-5 max-w-2xl mx-auto">
          <div className="flex items-center justify-between no-print">
            <Link href="/distribute" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              New Distribution
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary"
            >
              <Printer className="h-4 w-4" />
              Print Receipt
            </button>
          </div>

          {loading || !data?.distribution ? (
            <CardSkeleton rows={3} />
          ) : (
            <div className="card print-clean p-6 sm:p-8 space-y-6">
              <div className="border-b-2 border-[#B3261E] pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B3261E]">
                    {data.settings?.letterheadHeader || "GADDES FOUNDATION"}
                  </p>
                  <h1 className="text-xl font-bold text-[#1F1410] mt-1">
                    {data.settings?.orgName || "Gaddes Foundation"}
                  </h1>
                  <p className="text-xs text-[#6B5E57] mt-0.5">
                    {data.settings?.orgAddress}
                  </p>
                </div>
                <div className="sm:text-right shrink-0">
                  <p className="font-mono text-base font-bold text-[#B3261E]">
                    {data.distribution.receiptNo}
                  </p>
                  <p className="text-xs text-[#6B5E57]">
                    {formatIST(data.distribution.createdAt)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#6B5E57]">Beneficiary</p>
                  <p className="font-semibold">
                    {data.distribution.beneficiary?.name || "—"}
                  </p>
                  <p className="text-xs text-[#6B5E57]">
                    {data.distribution.beneficiary?.fatherOrSpouseName || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B5E57]">Identification</p>
                  <p className="font-mono text-xs font-medium">
                    Aadhaar:{" "}
                    {data.distribution.beneficiary?.maskedAadhaar || "—"}
                  </p>
                  <p className="text-xs text-[#6B5E57]">
                    {data.distribution.beneficiary?.category
                      ? formatCategory(data.distribution.beneficiary.category)
                      : "—"}{" "}
                    • Div {data.distribution.beneficiary?.divisionNumber || "—"}
                  </p>
                </div>
              </div>

              <div className="border border-[#EADFCB] rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">Item</th>
                      <th className="px-4 py-2.5 text-left font-medium">Note</th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        Qty / Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADFCB]/60">
                    {data.distribution.items.map((line) => (
                      <tr key={line.id}>
                        <td className="px-4 py-2.5 font-medium">
                          {line.item.name}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#6B5E57]">
                          {line.note || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold">
                          {line.item.isFinancial && line.amountPaise
                            ? formatRupees(line.amountPaise)
                            : `${line.quantity} ${line.item.unit}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {data.distribution.notes && (
                <p className="text-xs text-[#6B5E57]">
                  Notes: {data.distribution.notes}
                </p>
              )}

              <div className="pt-8 grid grid-cols-2 gap-8 text-xs">
                <div>
                  <div className="border-b border-[#1F1410] h-8 mb-1.5" />
                  <p className="font-medium">Beneficiary Signature / Thumb</p>
                </div>
                <div className="text-right">
                  <div className="border-b border-[#1F1410] h-8 mb-1.5" />
                  <p className="font-medium">
                    Issued by: {data.distribution.createdBy.name}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
