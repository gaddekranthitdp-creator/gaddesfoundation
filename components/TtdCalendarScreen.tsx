"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Printer,
  FileText,
  Pencil,
  Trash2,
} from "lucide-react";
import { AppShell } from "./AppShell";
import {
  BeneficiaryPicker,
  type PickerBeneficiary,
} from "./BeneficiaryPicker";
import { ReferencePicker, type PickerReference } from "./ReferencePicker";
import { FileUploadField, type UploadedFileMeta } from "./FileUploadField";
import {
  formatDateOnlyDisplay,
  getTodayIST,
  isDateDisabled,
  type TtdKind,
} from "@/lib/ttd";
import { formatIST } from "@/lib/format";

interface ExistingBooking {
  id: string;
  kind: string;
  date: string;
  beneficiaryId: string | null;
  referenceId: string | null;
  fileId: string | null;
  createdAt: string;
  edited: boolean;
  beneficiary: {
    id: string;
    name: string | null;
    maskedAadhaar: string;
    divisionNumber: string | null;
  } | null;
  reference: {
    id: string;
    name: string | null;
    phone: string | null;
  } | null;
  file: UploadedFileMeta | null;
  createdBy: { name: string };
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatMonthHeading(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

function formatShortDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
  }).format(dt);
  const month = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    month: "short",
  }).format(dt);
  return `${weekday} ${d} ${month}`;
}

export function TtdCalendarScreen({ kind }: { kind: TtdKind }) {
  const todayIST = getTodayIST();
  const currentYM = todayIST.slice(0, 7);
  const [yearMonth, setYearMonth] = useState(currentYM);
  const [allBookings, setAllBookings] = useState<ExistingBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedFreeDate, setSelectedFreeDate] = useState<string | null>(null);
  const [takenBooking, setTakenBooking] = useState<ExistingBooking | null>(null);
  const [editingRow, setEditingRow] = useState<ExistingBooking | null>(null);

  const [ben, setBen] = useState<PickerBeneficiary | null>(null);
  const [refPerson, setRefPerson] = useState<PickerReference | null>(null);
  const [file, setFile] = useState<UploadedFileMeta | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({
    [currentYM]: true,
  });
  const [printingMonth, setPrintingMonth] = useState<string | null>(null);

  function loadAll() {
    setLoading(true);
    fetch(`/api/ttd?kind=${kind}`)
      .then((r) => r.json())
      .then((d) => {
        setAllBookings(d.bookings || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    loadAll();
  }, [kind]);

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, ExistingBooking>();
    for (const b of allBookings) map.set(b.date, b);
    return map;
  }, [allBookings]);

  const groupedByMonth = useMemo(() => {
    const groups = new Map<string, ExistingBooking[]>();
    const sorted = [...allBookings].sort((a, b) => a.date.localeCompare(b.date));
    for (const b of sorted) {
      const ym = b.date.slice(0, 7);
      const arr = groups.get(ym) ?? [];
      arr.push(b);
      groups.set(ym, arr);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allBookings]);

  const [year, month] = yearMonth.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(year, month - 1 + delta, 1));
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(
      2,
      "0"
    )}`;
    setYearMonth(ym);
  }

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, 1)));

  function handleDayClick(dateStr: string) {
    setError("");
    setSuccessMsg("");
    setEditingRow(null);
    const existing = bookingsByDate.get(dateStr);
    if (existing) {
      setSelectedFreeDate(null);
      setTakenBooking(existing);
      return;
    }
    setTakenBooking(null);
    setSelectedFreeDate(dateStr);
    setBen(null);
    setRefPerson(null);
    setFile(null);
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFreeDate) return;
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/ttd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          date: selectedFreeDate,
          beneficiaryId: ben?.id || null,
          referenceId: refPerson?.id || null,
          fileId: file?.id || null,
        }),
      });
      const data = await res.json();
      if (res.status === 409) {
        const refreshed = await fetch(`/api/ttd?kind=${kind}`).then((r) =>
          r.json()
        );
        const list: ExistingBooking[] = refreshed.bookings || [];
        setAllBookings(list);
        const match = list.find((b) => b.date === selectedFreeDate) || null;
        setSelectedFreeDate(null);
        setTakenBooking(match);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Failed to save booking");
        return;
      }
      setSuccessMsg(
        `Booked ${kind === "BREAK" ? "Break Darshan" : "Suprabhatam Darshan"} for ${formatDateOnlyDisplay(selectedFreeDate)}.`
      );
      setSelectedFreeDate(null);
      loadAll();
    } catch {
      setError("Network error saving booking");
    } finally {
      setSaving(false);
    }
  }

  function startEditRow(b: ExistingBooking) {
    setEditingRow(b);
    setTakenBooking(null);
    setSelectedFreeDate(null);
    setBen(
      b.beneficiary
        ? {
            id: b.beneficiary.id,
            name: b.beneficiary.name || "Unnamed",
            maskedAadhaar: b.beneficiary.maskedAadhaar,
            phone: "",
            divisionNumber: b.beneficiary.divisionNumber || "—",
            category: "",
          }
        : null
    );
    setRefPerson(
      b.reference
        ? {
            id: b.reference.id,
            name: b.reference.name || "—",
            phone: b.reference.phone || "",
            relation: "",
            address: "",
          }
        : null
    );
    setFile(b.file);
    setError("");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRow) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/ttd/${editingRow.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          beneficiaryId: ben?.id || null,
          referenceId: refPerson?.id || null,
          fileId: file?.id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update booking");
        return;
      }
      setSuccessMsg(`Updated booking for ${formatDateOnlyDisplay(editingRow.date)}.`);
      setEditingRow(null);
      loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this TTD booking?")) return;
    const res = await fetch(`/api/ttd/${id}`, { method: "DELETE" });
    if (res.ok) loadAll();
  }

  function triggerPrint(monthFilter: string | null) {
    setPrintingMonth(monthFilter);
    setTimeout(() => {
      window.print();
      setPrintingMonth(null);
    }, 80);
  }

  const titleText =
    kind === "BREAK" ? "Break Darshan" : "Suprabhatam Darshan";

  return (
    <AppShell>
      {(user) => (
        <div className="space-y-6">
          {/* Screen UI (hidden when printing) */}
          <div className="space-y-6 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Book {titleText}
                </h1>
                <p className="text-xs text-[#6B5E57]">
                  {kind === "BREAK"
                    ? "Closed on Mon, Fri & Sat"
                    : "Closed on Sun, Fri & Sat"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => triggerPrint(null)}
                className="btn-secondary text-xs"
              >
                <Printer className="h-4 w-4" />
                Print all
              </button>
            </div>

            {successMsg && (
              <div className="rounded-xl border border-[#2E7D32]/30 bg-[#2E7D32]/10 px-4 py-3 text-xs font-medium text-[#2E7D32]">
                {successMsg}
              </div>
            )}

            {/* Month Calendar */}
            <div className="card p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="btn-secondary px-3 py-2 min-h-[40px]"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h2 className="text-base font-semibold">{monthLabel}</h2>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="btn-secondary px-3 py-2 min-h-[40px]"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#6B5E57]">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-1.5">
                    {w}
                  </div>
                ))}
              </div>

              {loading ? (
                <div className="h-64 rounded-xl bg-[#FFFBF2] animate-pulse" />
              ) : (
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: firstWeekday }).map((_, idx) => (
                    <div key={`pad-${idx}`} className="h-12 sm:h-14" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const dateStr = `${yearMonth}-${String(day).padStart(2, "0")}`;
                    const disabled = isDateDisabled(kind, dateStr);
                    const booked = bookingsByDate.has(dateStr);
                    const isSelected = selectedFreeDate === dateStr;

                    if (disabled) {
                      return (
                        <div
                          key={dateStr}
                          aria-disabled="true"
                          tabIndex={-1}
                          className="h-12 sm:h-14 rounded-xl border border-transparent bg-[#f3ede0]/60 text-[#a89c94] flex flex-col items-center justify-center text-sm select-none cursor-default"
                        >
                          <span>{day}</span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        data-date={dateStr}
                        onClick={() => handleDayClick(dateStr)}
                        className={`h-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center text-sm font-medium transition-colors duration-150 ${
                          isSelected
                            ? "border-[#B3261E] bg-[#F5B700] text-[#1F1410] font-bold"
                            : booked
                            ? "border-[#F5B700] bg-[#FFFBF2] text-[#1F1410] hover:border-[#B3261E]"
                            : "border-[#EADFCB] bg-white text-[#1F1410] hover:border-[#B3261E] hover:bg-[#FFFBF2]"
                        }`}
                      >
                        <span>{day}</span>
                        {booked && (
                          <span
                            className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[#F5B700] ring-1 ring-[#1F1410]/30"
                            title="Booked"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Free Date Entry Form */}
            {selectedFreeDate && (
              <div className="card p-5 sm:p-6 space-y-4 max-w-2xl">
                <div className="flex items-center justify-between border-b border-[#EADFCB] pb-3">
                  <h3 className="text-base font-semibold">
                    Book {formatDateOnlyDisplay(selectedFreeDate)}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedFreeDate(null)}
                    className="text-xs text-[#6B5E57] hover:text-[#1F1410]"
                  >
                    Cancel
                  </button>
                </div>
                <form onSubmit={handleCreateBooking} className="space-y-4">
                  <BeneficiaryPicker value={ben} onSelect={setBen} />
                  <ReferencePicker value={refPerson} onSelect={setRefPerson} />
                  <FileUploadField
                    label="Supporting Document (Optional)"
                    value={file}
                    onChange={setFile}
                  />
                  {error && (
                    <p className="text-xs font-medium text-[#B3261E]">{error}</p>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary w-full sm:w-auto"
                  >
                    {saving ? "Saving..." : "Confirm TTD Booking"}
                  </button>
                </form>
              </div>
            )}

            {/* Taken Date Alert */}
            {takenBooking && (
              <div className="card border-[#B3261E] p-5 sm:p-6 space-y-4 max-w-2xl">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-[#B3261E] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#B3261E]">
                      This date already has a booking
                    </h3>
                    <p className="text-xs text-[#6B5E57]">
                      {formatDateOnlyDisplay(takenBooking.date)}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#FFFBF2] border border-[#EADFCB] p-4 text-sm space-y-1.5">
                  <p>
                    <span className="text-[#6B5E57]">Beneficiary:</span>{" "}
                    <strong>{takenBooking.beneficiary?.name || "—"}</strong>
                  </p>
                  <p>
                    <span className="text-[#6B5E57]">Reference:</span>{" "}
                    <strong>{takenBooking.reference?.name || "—"}</strong>
                  </p>
                  <p className="text-xs text-[#6B5E57]">
                    Booked by {takenBooking.createdBy.name} on{" "}
                    {formatIST(takenBooking.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTakenBooking(null)}
                    className="btn-secondary"
                  >
                    OK, choose another date
                  </button>
                  {user.role === "MASTER" && (
                    <button
                      type="button"
                      onClick={() => startEditRow(takenBooking)}
                      className="btn-primary"
                    >
                      Edit this booking
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Master Inline Edit Form */}
            {editingRow && (
              <div className="card border-[#F5B700] p-5 sm:p-6 space-y-4 max-w-2xl">
                <div className="flex items-center justify-between border-b border-[#EADFCB] pb-3">
                  <h3 className="text-base font-semibold">
                    Edit Booking — {formatDateOnlyDisplay(editingRow.date)}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingRow(null)}
                    className="text-xs text-[#6B5E57]"
                  >
                    Cancel
                  </button>
                </div>
                <form onSubmit={handleSaveEdit} className="space-y-4">
                  <BeneficiaryPicker value={ben} onSelect={setBen} />
                  <ReferencePicker value={refPerson} onSelect={setRefPerson} />
                  <FileUploadField
                    label="Supporting Document (Optional)"
                    value={file}
                    onChange={setFile}
                  />
                  {error && (
                    <p className="text-xs font-medium text-[#B3261E]">{error}</p>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </form>
              </div>
            )}

            {/* Inline History Below Calendar (Month-Grouped Ascending, No Filters) */}
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-[#1F1410]">
                Bookings
              </h2>

              {groupedByMonth.length === 0 ? (
                <div className="card p-6 text-center text-xs text-[#6B5E57]">
                  No bookings recorded yet.
                </div>
              ) : (
                groupedByMonth.map(([ym, rows]) => {
                  const isExpanded = Boolean(expandedMonths[ym]);
                  return (
                    <div key={ym} className="card overflow-hidden">
                      <div className="flex items-center justify-between bg-[#FFFBF2] px-4 py-3 border-b border-[#EADFCB]/60">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMonths((prev) => ({
                              ...prev,
                              [ym]: !prev[ym],
                            }))
                          }
                          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1F1410]"
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-[#B3261E]" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-[#6B5E57]" />
                          )}
                          <span>{formatMonthHeading(ym)}</span>
                          <span className="rounded bg-[#F5B700]/40 px-2 py-0.5 text-[11px] font-bold">
                            {rows.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => triggerPrint(ym)}
                          className="btn-secondary px-2.5 py-1 min-h-[34px] text-xs"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Print month
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="divide-y divide-[#EADFCB]/50">
                          {rows.map((b) => (
                            <div
                              key={b.id}
                              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                            >
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <span className="font-semibold text-[#B3261E] min-w-[100px]">
                                  {formatShortDay(b.date)}
                                </span>
                                <span className="font-medium text-[#1F1410]">
                                  {b.beneficiary?.name || "—"}
                                </span>
                                <span className="text-xs text-[#6B5E57]">
                                  Ref: {b.reference?.name || "—"}
                                </span>
                                {b.edited && (
                                  <span className="rounded border border-[#EADFCB] px-1.5 py-0.5 text-[10px] text-[#6B5E57]">
                                    edited
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {b.file && (
                                  <a
                                    href={`/api/files/${b.file.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[#B3261E] hover:underline"
                                    title={b.file.originalName}
                                  >
                                    <FileText className="h-4 w-4" />
                                  </a>
                                )}
                                {user.role === "MASTER" && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => startEditRow(b)}
                                      className="text-[#6B5E57] hover:text-[#1F1410]"
                                      aria-label="Edit booking"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(b.id)}
                                      className="text-[#6B5E57] hover:text-[#B3261E]"
                                      aria-label="Delete booking"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Dedicated A4 Print View */}
          <div className="hidden print:block text-black bg-white">
            <style>{`@page { size: A4; margin: 14mm; }`}</style>
            {groupedByMonth
              .filter(([ym]) => !printingMonth || printingMonth === ym)
              .map(([ym, rows], idx) => (
                <div
                  key={ym}
                  style={idx > 0 ? { pageBreakBefore: "always" } : undefined}
                  className="space-y-4"
                >
                  <div className="border-b border-black pb-2 flex items-baseline justify-between">
                    <h1 className="text-lg font-bold">
                      Gaddes Foundation · {titleText} Bookings
                    </h1>
                    <span className="text-xs">
                      Printed: {formatDateOnlyDisplay(todayIST)}
                    </span>
                  </div>

                  <h2 className="text-sm font-bold">{formatMonthHeading(ym)}</h2>

                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-black">
                        <th className="py-2 text-left font-bold">Date</th>
                        <th className="py-2 text-left font-bold">Beneficiary</th>
                        <th className="py-2 text-left font-bold">Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((b) => (
                        <tr key={b.id} className="border-b border-neutral-300">
                          <td className="py-2 pr-4">{formatShortDay(b.date)}</td>
                          <td className="py-2 pr-4">
                            {b.beneficiary?.name || "—"}
                          </td>
                          <td className="py-2">{b.reference?.name || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
