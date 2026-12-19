"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Plus, Minus, Check, AlertTriangle, UserPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatCategory } from "@/lib/format";

interface BeneficiarySummary {
  id: string;
  name: string;
  phone: string;
  divisionNumber: string;
  category: string;
  maskedAadhaar: string;
}

interface StockItem {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  isFinancial: boolean;
  stock: number;
}

export default function DistributePage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [query, setQuery] = useState("");
  const [beneficiaries, setBeneficiaries] = useState<BeneficiarySummary[]>([]);
  const [selectedBen, setSelectedBen] = useState<BeneficiarySummary | null>(
    null
  );
  const [items, setItems] = useState<StockItem[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [financialAmount, setFinancialAmount] = useState("");
  const [financialNote, setFinancialNote] = useState("");
  const [othersNote, setOthersNote] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmRepeat, setConfirmRepeat] = useState(false);
  const [repeatWarning, setRepeatWarning] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      fetch(`/api/beneficiaries?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setBeneficiaries(d.beneficiaries || []))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    fetch("/api/items")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .catch(() => {});
  }, []);

  function updateQty(itemId: string, delta: number, maxStock: number) {
    setCart((prev) => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: Math.min(next, maxStock) };
    });
  }

  function toggleFinancial(itemId: string) {
    setCart((prev) => {
      if (prev[itemId]) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: 1 };
    });
  }

  const selectedItems = Object.entries(cart)
    .map(([itemId, quantity]) => {
      const item = items.find((i) => i.id === itemId);
      return item ? { item, quantity } : null;
    })
    .filter((x): x is { item: StockItem; quantity: number } => x !== null);

  const hasFinancial = selectedItems.some((s) => s.item.isFinancial);
  const hasOthers = selectedItems.some((s) => s.item.name === "Others");

  async function handleConfirmDistribution() {
    if (selectedItems.length === 0) return;
    setError("");
    setSubmitting(true);
    try {
      const payloadItems = selectedItems.map((s) => {
        if (s.item.isFinancial) {
          return {
            itemId: s.item.id,
            quantity: 1,
            amountRupees: financialAmount ? Number(financialAmount) : undefined,
            note: financialNote.trim() || null,
          };
        }
        if (s.item.name === "Others" && othersNote.trim()) {
          return {
            itemId: s.item.id,
            quantity: s.quantity,
            note: othersNote.trim(),
          };
        }
        return { itemId: s.item.id, quantity: s.quantity };
      });

      const res = await fetch("/api/distributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          beneficiaryId: selectedBen?.id || null,
          items: payloadItems,
          notes: notes || null,
          confirmRepeat,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.warning === "REPEAT_ITEM") {
        setRepeatWarning(data.message);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Failed to record distribution");
        return;
      }
      router.push(`/distribute/receipt/${data.distribution.id}`);
    } catch {
      setError("Network error recording distribution");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      {() => (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Distribute
            </h1>
            <div className="flex items-center gap-2 text-xs font-medium">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`rounded-lg px-3 py-1.5 border ${
                    step === n
                      ? "bg-[#B3261E] text-white border-[#B3261E]"
                      : step > n
                      ? "bg-[#F5B700] text-[#1F1410] border-[#F5B700] font-semibold"
                      : "bg-white text-[#6B5E57] border-[#EADFCB]"
                  }`}
                >
                  {n}. {n === 1 ? "Beneficiary" : n === 2 ? "Items" : "Confirm"}
                </span>
              ))}
            </div>
          </div>

          {/* STEP 1: Find Beneficiary */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#6B5E57]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search 12-digit Aadhaar, 10-digit phone, or name..."
                    className="input-field !pl-10 text-base min-h-[48px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBen(null);
                    setStep(2);
                  }}
                  className="btn-secondary shrink-0"
                >
                  Skip Beneficiary
                </button>
              </div>

              {beneficiaries.length === 0 ? (
                <div className="card flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
                  <p className="text-sm text-[#6B5E57]">
                    No beneficiaries found{query ? ` for "${query}"` : ""}.
                  </p>
                  <Link href="/beneficiaries?new=1" className="btn-primary text-xs">
                    <UserPlus className="h-4 w-4" />
                    Add Beneficiary
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {beneficiaries.slice(0, 12).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedBen(b);
                        setStep(2);
                      }}
                      className="card p-4 text-left transition-colors hover:border-[#B3261E] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#B3261E]">
                            {b.maskedAadhaar}
                          </span>
                          <span className="rounded bg-[#F5B700]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#1F1410]">
                            {b.category ? formatCategory(b.category) : "—"}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#1F1410] truncate">
                          {b.name || "Unnamed"}
                        </p>
                        <p className="text-xs text-[#6B5E57] truncate">
                          {b.phone} • Div {b.divisionNumber || "—"}
                        </p>
                      </div>
                      <span className="btn-secondary text-xs py-1.5 px-3 min-h-[36px]">
                        Select
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Pick Items (Plain List, No Photos) */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFBF2]">
                <div>
                  <p className="text-xs text-[#6B5E57]">Selected Beneficiary</p>
                  <p className="text-sm font-semibold">
                    {selectedBen
                      ? `${selectedBen.maskedAadhaar} — ${selectedBen.name || "Unnamed"} (Div ${selectedBen.divisionNumber || "—"})`
                      : "None (Optional)"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary text-xs py-1.5 min-h-[36px]"
                >
                  Change
                </button>
              </div>

              <div className="card divide-y divide-[#EADFCB]/60">
                {items.map((item) => {
                  const qty = cart[item.id] || 0;
                  const out = !item.isFinancial && item.stock <= 0;
                  return (
                    <div
                      key={item.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        qty > 0 ? "bg-[#F5B700]/10" : ""
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1F1410]">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#6B5E57]">
                          {item.isFinancial
                            ? "Requires Amount (₹) and Note"
                            : out
                            ? "Out of stock"
                            : `In stock: ${item.stock} ${item.unit}`}
                        </p>
                      </div>

                      {item.isFinancial ? (
                        <button
                          type="button"
                          onClick={() => toggleFinancial(item.id)}
                          className={
                            qty > 0 ? "btn-accent text-xs" : "btn-secondary text-xs"
                          }
                        >
                          {qty > 0 ? "Selected (₹)" : "Add Financial Help"}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={qty <= 0}
                            onClick={() => updateQty(item.id, -1, item.stock)}
                            className="btn-secondary h-10 w-10 min-h-[40px] p-0"
                            aria-label={`Decrease ${item.name}`}
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="text-sm font-semibold w-8 text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={out || qty >= item.stock}
                            onClick={() => updateQty(item.id, 1, item.stock)}
                            className="btn-primary h-10 w-10 min-h-[40px] p-0"
                            aria-label={`Increase ${item.name}`}
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {hasFinancial && (
                <div className="card p-4 space-y-3 border-[#F5B700]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B3261E]">
                    Financial Help Details (Optional)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      placeholder="Amount in ₹ (Optional)"
                      value={financialAmount}
                      onChange={(e) => setFinancialAmount(e.target.value)}
                      className="input-field"
                    />
                    <input
                      type="text"
                      placeholder="Note (Optional)"
                      value={financialNote}
                      onChange={(e) => setFinancialNote(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>
              )}

              {hasOthers && (
                <div className="card p-4 space-y-2">
                  <label className="block text-xs font-medium">
                    Others — Description Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Describe item given under Others..."
                    value={othersNote}
                    onChange={(e) => setOthersNote(e.target.value)}
                    className="input-field"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={selectedItems.length === 0}
                  onClick={() => {
                    setRepeatWarning(null);
                    setConfirmRepeat(false);
                    setStep(3);
                  }}
                  className="btn-primary"
                >
                  Review ({selectedItems.length} selected)
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Review & Confirm */}
          {step === 3 && (
            <div className="max-w-2xl space-y-5">
              <div className="card p-5 space-y-4">
                <div>
                  <p className="text-xs text-[#6B5E57]">Beneficiary</p>
                  <p className="text-base font-semibold">
                    {selectedBen
                      ? `${selectedBen.name || "Unnamed"} (${selectedBen.maskedAadhaar})`
                      : "—"}
                  </p>
                  {selectedBen && (
                    <p className="text-xs text-[#6B5E57]">
                      {selectedBen.phone} • Div {selectedBen.divisionNumber || "—"}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#EADFCB] pt-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57]">
                    Items to Issue
                  </p>
                  {selectedItems.map(({ item, quantity }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-sm py-1.5"
                    >
                      <span>{item.name}</span>
                      <span className="font-semibold">
                        {item.isFinancial
                          ? `₹${Number(financialAmount || 0).toLocaleString("en-IN")} (${financialNote})`
                          : `${quantity} ${item.unit}`}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#EADFCB] pt-4">
                  <label className="block text-xs font-medium mb-1.5">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Counter verification notes..."
                    className="input-field"
                  />
                </div>

                {repeatWarning && (
                  <div className="rounded-xl border border-[#F5B700] bg-[#F5B700]/15 p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#B3261E]" />
                      <p className="text-xs font-medium text-[#1F1410]">
                        {repeatWarning}
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmRepeat}
                        onChange={(e) => setConfirmRepeat(e.target.checked)}
                        className="h-4 w-4 accent-[#B3261E]"
                      />
                      I confirm issuing this repeat item to the beneficiary.
                    </label>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-[#B3261E] bg-[#B3261E]/10 p-3 text-xs font-medium text-[#B3261E]">
                    {error}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-secondary"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting || (!!repeatWarning && !confirmRepeat)}
                  onClick={handleConfirmDistribution}
                  className="btn-primary"
                >
                  <Check className="h-4 w-4" />
                  {submitting ? "Recording..." : "Confirm & Issue Receipt"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
