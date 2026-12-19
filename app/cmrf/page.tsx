"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Eye, Pencil, Trash2, CheckCircle2, Download } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton, EmptyState } from "@/components/Skeleton";
import {
  BeneficiaryPicker,
  type PickerBeneficiary,
} from "@/components/BeneficiaryPicker";
import { FileUploadField, type UploadedFileMeta } from "@/components/FileUploadField";
import { formatIST } from "@/lib/format";
import { formatRupees } from "@/lib/stock";

interface CmrfRow {
  id: string;
  cmrfNumber: string | null;
  chequeNumber: string | null;
  type: "R" | "FA" | null;
  requestedAmount: number | null;
  sanctionedAmount: number | null;
  status: "PENDING" | "SANCTIONED";
  createdAt: string;
  receivedAt: string | null;
  beneficiary: { id: string; name: string | null; maskedAadhaar: string } | null;
  sentLetterFile: UploadedFileMeta | null;
  receivedLetterFile: UploadedFileMeta | null;
}

export default function CmrfPage() {
  const [records, setRecords] = useState<CmrfRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "SANCTIONED">("ALL");

  // New CMRF Entry Form
  const [ben, setBen] = useState<PickerBeneficiary | null>(null);
  const [cmrfNumber, setCmrfNumber] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [type, setType] = useState<"" | "R" | "FA">("");
  const [requestedRupees, setRequestedRupees] = useState("");
  const [sentFile, setSentFile] = useState<UploadedFileMeta | null>(null);

  const [showStep2, setShowStep2] = useState(false);
  const [sanctionedRupees, setSanctionedRupees] = useState("");
  const [receivedFile, setReceivedFile] = useState<UploadedFileMeta | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  // Approval / Master Edit Modal
  const [activeRow, setActiveRow] = useState<CmrfRow | null>(null);
  const [modalMode, setModalMode] = useState<"APPROVE" | "EDIT">("APPROVE");
  const [mCmrfNo, setMCmrfNo] = useState("");
  const [mChequeNo, setMChequeNo] = useState("");
  const [mType, setMType] = useState<"" | "R" | "FA">("");
  const [mRequested, setMRequested] = useState("");
  const [mSanctioned, setMSanctioned] = useState("");
  const [mReceivedFile, setMReceivedFile] = useState<UploadedFileMeta | null>(null);
  const [mErr, setMErr] = useState("");
  const [mSaving, setMSaving] = useState(false);

  function load(st = statusFilter) {
    setLoading(true);
    fetch(`/api/cmrf?status=${st}`)
      .then((r) => r.json())
      .then((d) => {
        setRecords(d.records || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    load(statusFilter);
  }, [statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      const res = await fetch("/api/cmrf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          beneficiaryId: ben?.id || null,
          cmrfNumber: cmrfNumber || null,
          chequeNumber: chequeNumber || null,
          type: type || null,
          requestedRupees: requestedRupees || null,
          sanctionedRupees: showStep2 ? sanctionedRupees || null : null,
          sentLetterFileId: sentFile?.id || null,
          receivedLetterFileId: showStep2 ? receivedFile?.id || null : null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Failed to save CMRF record");
        return;
      }
      setBen(null);
      setCmrfNumber("");
      setChequeNumber("");
      setType("");
      setRequestedRupees("");
      setSentFile(null);
      setShowStep2(false);
      setSanctionedRupees("");
      setReceivedFile(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  function openModal(row: CmrfRow, mode: "APPROVE" | "EDIT") {
    setActiveRow(row);
    setModalMode(mode);
    setMCmrfNo(row.cmrfNumber || "");
    setMChequeNo(row.chequeNumber || "");
    setMType(row.type || "");
    setMRequested(
      row.requestedAmount !== null ? String(Math.round(row.requestedAmount / 100)) : ""
    );
    setMSanctioned(
      row.sanctionedAmount !== null ? String(Math.round(row.sanctionedAmount / 100)) : ""
    );
    setMReceivedFile(row.receivedLetterFile);
    setMErr("");
  }

  async function handleModalSave(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRow) return;
    setMErr("");
    setMSaving(true);
    try {
      const payload =
        modalMode === "APPROVE"
          ? {
              chequeNumber: !activeRow.chequeNumber ? mChequeNo || null : undefined,
              sanctionedRupees: mSanctioned || null,
              receivedLetterFileId: mReceivedFile?.id || null,
            }
          : {
              cmrfNumber: mCmrfNo || null,
              chequeNumber: mChequeNo || null,
              type: mType || null,
              requestedRupees: mRequested || null,
              sanctionedRupees: mSanctioned || null,
              receivedLetterFileId: mReceivedFile?.id || null,
            };

      const res = await fetch(`/api/cmrf/${activeRow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        setMErr(d.error || "Update failed");
        return;
      }
      setActiveRow(null);
      load();
    } finally {
      setMSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this CMRF record?")) return;
    const res = await fetch(`/api/cmrf/${id}`, { method: "DELETE" });
    if (res.ok) load();
  }

  const totalRequestedPaise = records.reduce(
    (sum, r) => sum + (r.requestedAmount ?? 0),
    0
  );
  const totalSanctionedPaise = records.reduce(
    (sum, r) => sum + (r.sanctionedAmount ?? 0),
    0
  );
  const pendingCount = records.filter((r) => r.status === "PENDING").length;

  function exportCsv() {
    const csvEscape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Beneficiary", "Aadhaar (Masked)", "CMRF No", "Cheque No", "Type", "Requested (INR)", "Sanctioned (INR)", "Status"],
      ...records.map((r) => [
        csvEscape(formatIST(r.createdAt)),
        csvEscape(r.beneficiary?.name || "Unnamed"),
        csvEscape(r.beneficiary?.maskedAadhaar || "—"),
        csvEscape(r.cmrfNumber || "—"),
        csvEscape(r.chequeNumber || "—"),
        csvEscape(r.type || "—"),
        r.requestedAmount !== null ? String(Math.round(r.requestedAmount / 100)) : "",
        r.sanctionedAmount !== null ? String(Math.round(r.sanctionedAmount / 100)) : "",
        r.status === "SANCTIONED" ? "Sanctioned" : "Pending",
      ]),
    ];
    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gaddes-foundation-cmrf.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      {(user) => (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">CMRF</h1>
            <p className="text-xs text-[#6B5E57]">CM Relief Fund</p>
          </div>

          {/* New CMRF entry form */}
          <form onSubmit={handleCreate} className="card p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#1F1410]">
              New CMRF entry
            </h2>

            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B3261E]">
                Step 1 — Application
              </p>

              <BeneficiaryPicker value={ben} onSelect={setBen} required={false} />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  placeholder="CMRF Number"
                  value={cmrfNumber}
                  onChange={(e) => setCmrfNumber(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Cheque Number"
                  value={chequeNumber}
                  onChange={(e) => setChequeNumber(e.target.value)}
                  className="input-field"
                />
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as "" | "R" | "FA")}
                  className="input-field"
                >
                  <option value="">Select Type</option>
                  <option value="R">R (Reimbursement)</option>
                  <option value="FA">FA (Financial Assistance)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step={1}
                  placeholder="Requested Amount (₹)"
                  value={requestedRupees}
                  onChange={(e) => setRequestedRupees(e.target.value)}
                  className="input-field"
                />
              </div>

              <FileUploadField
                label="Covering Letter (Sent)"
                value={sentFile}
                onChange={setSentFile}
              />
            </div>

            <div className="border-t border-[#EADFCB] pt-4 space-y-3">
              <button
                type="button"
                onClick={() => setShowStep2((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3261E] hover:underline"
              >
                {showStep2 ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                Add approval details now (optional)
              </button>

              {showStep2 && (
                <div className="space-y-4 rounded-xl border border-[#EADFCB] bg-[#FFFBF2] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2E7D32]">
                    Step 2 — Approval
                  </p>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Sanctioned Amount (₹)"
                    value={sanctionedRupees}
                    onChange={(e) => setSanctionedRupees(e.target.value)}
                    className="input-field sm:max-w-xs"
                  />
                  <FileUploadField
                    label="Covering Letter (Received)"
                    value={receivedFile}
                    onChange={setReceivedFile}
                  />
                </div>
              )}
            </div>

            {err && <p className="text-xs font-medium text-[#B3261E]">{err}</p>}

            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save CMRF Entry"}
            </button>
          </form>

          {/* Totals Strip + Export CSV */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
            <div className="card p-4 border-t-4 border-t-[#B3261E]">
              <p className="text-xs font-medium text-[#6B5E57]">Total Requested</p>
              <p className="mt-1 text-xl font-bold tracking-tight text-[#1F1410]">
                {formatRupees(totalRequestedPaise)}
              </p>
            </div>
            <div className="card p-4 border-t-4 border-t-[#2E7D32]">
              <p className="text-xs font-medium text-[#6B5E57]">Total Sanctioned</p>
              <p className="mt-1 text-xl font-bold tracking-tight text-[#2E7D32]">
                {formatRupees(totalSanctionedPaise)}
              </p>
            </div>
            <div className="card p-4 border-t-4 border-t-[#F5B700]">
              <p className="text-xs font-medium text-[#6B5E57]">Pending</p>
              <p className="mt-1 text-xl font-bold tracking-tight text-[#1F1410]">
                {pendingCount}
              </p>
            </div>
            <div className="card p-4 flex items-center justify-center">
              <button
                type="button"
                onClick={exportCsv}
                disabled={records.length === 0}
                className="btn-secondary w-full text-xs"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Status Chips */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["ALL", "All"],
                ["PENDING", "Pending"],
                ["SANCTIONED", "Sanctioned"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  statusFilter === key
                    ? "bg-[#B3261E] text-white border-[#B3261E]"
                    : "bg-white text-[#1F1410] border-[#EADFCB] hover:border-[#B3261E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* History Table / Cards */}
          {loading ? (
            <CardSkeleton rows={4} />
          ) : records.length === 0 ? (
            <EmptyState message="No CMRF records found." />
          ) : (
            <>
              <div className="hidden lg:block card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                    <tr>
                      <th className="px-3 py-3 text-left font-medium">Date</th>
                      <th className="px-3 py-3 text-left font-medium">Beneficiary</th>
                      <th className="px-3 py-3 text-left font-medium">CMRF No</th>
                      <th className="px-3 py-3 text-left font-medium">Cheque No</th>
                      <th className="px-3 py-3 text-left font-medium">Type</th>
                      <th className="px-3 py-3 text-right font-medium">Requested ₹</th>
                      <th className="px-3 py-3 text-right font-medium">Sanctioned ₹</th>
                      <th className="px-3 py-3 text-center font-medium">Sent</th>
                      <th className="px-3 py-3 text-center font-medium">Received</th>
                      <th className="px-3 py-3 text-left font-medium">Status</th>
                      <th className="px-3 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADFCB]/50">
                    {records.map((r) => (
                      <tr key={r.id} className="hover:bg-[#FFFBF2]">
                        <td className="px-3 py-3 text-xs text-[#6B5E57]">
                          {formatIST(r.createdAt)}
                        </td>
                        <td className="px-3 py-3 text-xs font-medium">
                          {r.beneficiary ? (
                            <>
                              <p>{r.beneficiary.name || "Unnamed"}</p>
                              <p className="font-mono text-[11px] text-[#B3261E]">
                                {r.beneficiary.maskedAadhaar}
                              </p>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs">{r.cmrfNumber || "—"}</td>
                        <td className="px-3 py-3 text-xs">{r.chequeNumber || "—"}</td>
                        <td className="px-3 py-3 text-xs">{r.type || "—"}</td>
                        <td className="px-3 py-3 text-right text-xs font-medium">
                          {r.requestedAmount !== null
                            ? formatRupees(r.requestedAmount)
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-right text-xs font-semibold">
                          {r.sanctionedAmount !== null
                            ? formatRupees(r.sanctionedAmount)
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {r.sentLetterFile ? (
                            <a
                              href={`/api/files/${r.sentLetterFile.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3261E] hover:underline"
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {r.receivedLetterFile ? (
                            <a
                              href={`/api/files/${r.receivedLetterFile.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D32] hover:underline"
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              r.status === "SANCTIONED"
                                ? "bg-[#2E7D32]/15 text-[#2E7D32]"
                                : "bg-[#F5B700] text-[#1F1410]"
                            }`}
                          >
                            {r.status === "SANCTIONED" ? "Sanctioned" : "Pending"}
                          </span>
                          {r.requestedAmount !== null &&
                            r.sanctionedAmount !== null && (
                              <p className="text-[10px] text-[#6B5E57] mt-1">
                                Requested {formatRupees(r.requestedAmount)} ·
                                Sanctioned {formatRupees(r.sanctionedAmount)}
                              </p>
                            )}
                        </td>
                        <td className="px-3 py-3 text-right space-x-1.5">
                          {r.status === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => openModal(r, "APPROVE")}
                              className="btn-accent px-2.5 py-1 min-h-[32px] text-[11px]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Add approval details
                            </button>
                          )}
                          {user.role === "MASTER" && (
                            <>
                              <button
                                type="button"
                                onClick={() => openModal(r, "EDIT")}
                                className="p-1 text-[#6B5E57] hover:text-[#1F1410]"
                                aria-label="Edit CMRF"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(r.id)}
                                className="p-1 text-[#6B5E57] hover:text-[#B3261E]"
                                aria-label="Delete CMRF"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:hidden space-y-3">
                {records.map((r) => (
                  <div key={r.id} className="card p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">
                        {r.cmrfNumber || "No CMRF No"}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          r.status === "SANCTIONED"
                            ? "bg-[#2E7D32]/15 text-[#2E7D32]"
                            : "bg-[#F5B700] text-[#1F1410]"
                        }`}
                      >
                        {r.status === "SANCTIONED" ? "Sanctioned" : "Pending"}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">
                      {r.beneficiary?.name || "Unnamed"}
                    </p>
                    <p className="text-xs text-[#6B5E57]">
                      {r.requestedAmount !== null && r.sanctionedAmount !== null
                        ? `Requested ${formatRupees(r.requestedAmount)} · Sanctioned ${formatRupees(r.sanctionedAmount)}`
                        : r.requestedAmount !== null
                        ? `Requested ${formatRupees(r.requestedAmount)}`
                        : "Amount —"}{" "}
                      • {formatIST(r.createdAt)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {r.sentLetterFile && (
                        <a
                          href={`/api/files/${r.sentLetterFile.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-[#B3261E] underline"
                        >
                          Sent Letter
                        </a>
                      )}
                      {r.receivedLetterFile && (
                        <a
                          href={`/api/files/${r.receivedLetterFile.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-[#2E7D32] underline"
                        >
                          Received Letter
                        </a>
                      )}
                      {r.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => openModal(r, "APPROVE")}
                          className="btn-accent px-2.5 py-1 min-h-[34px] text-xs ml-auto"
                        >
                          Add approval details
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Approval / Edit Modal */}
          {activeRow && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
              <div className="w-full max-w-md rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl my-8">
                <h3 className="text-base font-semibold mb-4">
                  {modalMode === "APPROVE"
                    ? "Add Approval Details"
                    : "Edit CMRF Record (Master)"}
                </h3>
                <form onSubmit={handleModalSave} className="space-y-3">
                  {modalMode === "EDIT" && (
                    <>
                      <input
                        placeholder="CMRF Number"
                        value={mCmrfNo}
                        onChange={(e) => setMCmrfNo(e.target.value)}
                        className="input-field"
                      />
                      <select
                        value={mType}
                        onChange={(e) =>
                          setMType(e.target.value as "" | "R" | "FA")
                        }
                        className="input-field"
                      >
                        <option value="">Type</option>
                        <option value="R">R (Reimbursement)</option>
                        <option value="FA">FA (Financial Assistance)</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        placeholder="Requested Amount (₹)"
                        value={mRequested}
                        onChange={(e) => setMRequested(e.target.value)}
                        className="input-field"
                      />
                    </>
                  )}
                  {(modalMode === "EDIT" || !activeRow.chequeNumber) && (
                    <input
                      placeholder="Cheque Number"
                      value={mChequeNo}
                      onChange={(e) => setMChequeNo(e.target.value)}
                      className="input-field"
                    />
                  )}
                  <input
                    type="number"
                    min={0}
                    placeholder="Sanctioned Amount (₹)"
                    value={mSanctioned}
                    onChange={(e) => setMSanctioned(e.target.value)}
                    className="input-field"
                  />
                  <FileUploadField
                    label="Covering Letter (Received)"
                    value={mReceivedFile}
                    onChange={setMReceivedFile}
                  />
                  {mErr && (
                    <p className="text-xs font-medium text-[#B3261E]">{mErr}</p>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveRow(null)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={mSaving}
                      className="btn-primary"
                    >
                      {mSaving ? "Saving..." : "Save"}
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
