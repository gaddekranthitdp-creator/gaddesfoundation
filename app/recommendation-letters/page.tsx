"use client";

import { useEffect, useState } from "react";
import { FilePlus2, Eye, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton, EmptyState } from "@/components/Skeleton";
import {
  BeneficiaryPicker,
  type PickerBeneficiary,
} from "@/components/BeneficiaryPicker";
import { ReferencePicker, type PickerReference } from "@/components/ReferencePicker";
import { FileUploadField, type UploadedFileMeta } from "@/components/FileUploadField";
import { formatIST } from "@/lib/format";

interface LetterRow {
  id: string;
  letterNo: string;
  to: string;
  isLegacy: boolean;
  issuedAt: string;
  beneficiary: { id: string; name: string; maskedAadhaar: string };
  reference: { id: string; name: string } | null;
  file: UploadedFileMeta | null;
  issuedBy: { name: string };
}

export default function RecommendationLettersPage() {
  const [letters, setLetters] = useState<LetterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const [ben, setBen] = useState<PickerBeneficiary | null>(null);
  const [refPerson, setRefPerson] = useState<PickerReference | null>(null);
  const [to, setTo] = useState("");
  const [file, setFile] = useState<UploadedFileMeta | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/recommendation-letters")
      .then((r) => r.json())
      .then((d) => {
        setLetters(d.letters || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("new") === "1") setShowNew(true);
    }
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/recommendation-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          beneficiaryId: ben?.id || null,
          referenceId: refPerson?.id || null,
          to: to || null,
          fileId: file?.id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to issue letter");
        return;
      }
      setShowNew(false);
      setBen(null);
      setRefPerson(null);
      setTo("");
      setFile(null);
      load();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this recommendation letter?")) return;
    const res = await fetch(`/api/recommendation-letters/${id}`, {
      method: "DELETE",
    });
    if (res.ok) load();
  }

  return (
    <AppShell>
      {(user) => (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              Recommendation Letters
            </h1>
            <button
              type="button"
              onClick={() => setShowNew(true)}
              className="btn-primary"
            >
              <FilePlus2 className="h-4 w-4" />
              New Letter
            </button>
          </div>

          {loading ? (
            <CardSkeleton rows={4} />
          ) : letters.length === 0 ? (
            <EmptyState
              message="No recommendation letters issued yet."
              actionLabel="Issue New Letter"
              onAction={() => setShowNew(true)}
            />
          ) : (
            <>
              <div className="hidden md:block card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">
                        Date &amp; Time
                      </th>
                      <th className="px-4 py-3 text-left font-medium">
                        Beneficiary
                      </th>
                      <th className="px-4 py-3 text-left font-medium">
                        Reference
                      </th>
                      <th className="px-4 py-3 text-left font-medium">To</th>
                      <th className="px-4 py-3 text-right font-medium">File</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADFCB]/50">
                    {letters.map((l) => (
                      <tr key={l.id} className="hover:bg-[#FFFBF2]">
                        <td className="px-4 py-3 text-xs text-[#6B5E57]">
                          <p className="font-mono font-semibold text-[#1F1410]">
                            {l.letterNo}
                          </p>
                          <p>{formatIST(l.issuedAt)}</p>
                        </td>
                        <td className="px-4 py-3">
                          {l.beneficiary ? (
                            <>
                              <p className="font-medium">
                                {l.beneficiary.name || "Unnamed"}
                              </p>
                              <p className="font-mono text-xs text-[#B3261E]">
                                {l.beneficiary.maskedAadhaar}
                              </p>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {l.reference?.name || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">
                          {l.to || "—"}
                          {l.isLegacy && (
                            <span className="ml-2 rounded bg-[#F5B700]/30 px-1.5 py-0.5 text-[10px]">
                              Legacy
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {l.file ? (
                            <a
                              href={`/api/files/${l.file.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3261E] hover:underline"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </a>
                          ) : (
                            <span className="text-xs text-[#6B5E57]">—</span>
                          )}
                          {user.role === "MASTER" && (
                            <button
                              type="button"
                              onClick={() => handleDelete(l.id)}
                              className="inline-flex items-center text-xs text-[#6B5E57] hover:text-[#B3261E]"
                              aria-label="Delete letter"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden space-y-3">
                {letters.map((l) => (
                  <div key={l.id} className="card p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#B3261E]">
                        {l.letterNo}
                      </span>
                      <span className="text-[11px] text-[#6B5E57]">
                        {formatIST(l.issuedAt)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">
                      {l.beneficiary
                        ? `${l.beneficiary.name || "Unnamed"} (${l.beneficiary.maskedAadhaar})`
                        : "—"}
                    </p>
                    <p className="text-xs text-[#6B5E57]">
                      To: {l.to || "—"} • Ref: {l.reference?.name || "—"}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      {l.file ? (
                        <a
                          href={`/api/files/${l.file.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3261E] hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Document
                        </a>
                      ) : (
                        <span className="text-xs text-[#6B5E57]">No file</span>
                      )}
                      {user.role === "MASTER" && (
                        <button
                          type="button"
                          onClick={() => handleDelete(l.id)}
                          className="text-xs text-[#B3261E]"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {showNew && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
              <div className="w-full max-w-lg rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl my-8">
                <h2 className="text-base font-semibold mb-4">
                  Issue Recommendation Letter
                </h2>
                <form onSubmit={handleCreate} className="space-y-4">
                  <BeneficiaryPicker value={ben} onSelect={setBen} />
                  <ReferencePicker value={refPerson} onSelect={setRefPerson} />
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      To
                    </label>
                    <input
                      maxLength={120}
                      placeholder="Recipient name / office (optional)"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <FileUploadField
                    label="Letter Document (Camera or File)"
                    value={file}
                    onChange={setFile}
                  />
                  {error && (
                    <p className="text-xs font-medium text-[#B3261E]">
                      {error}
                    </p>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowNew(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      {saving ? "Issuing..." : "Issue Letter"}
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
