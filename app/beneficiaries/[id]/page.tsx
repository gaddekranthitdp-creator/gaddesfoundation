"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Trash2, Flag, Eye, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { CorrectionModal } from "@/components/CorrectionModal";
import { FileUploadField, type UploadedFileMeta } from "@/components/FileUploadField";
import { formatCategory, formatIST } from "@/lib/format";
import { formatRupees } from "@/lib/stock";

interface BeneficiaryDetail {
  id: string;
  name: string;
  fatherOrSpouseName: string;
  dob: string;
  gender: string;
  phone: string;
  address: string;
  divisionNumber: string;
  category: string;
  aadhaarNumber: string;
  formattedAadhaar: string;
  voterIdNumber: string | null;
  aadhaarDoc: UploadedFileMeta | null;
  remarks: string | null;
  createdAt: string;
  createdBy: { name: string };
  distributions: Array<{
    id: string;
    receiptNo: string;
    createdAt: string;
    createdBy: { name: string };
    items: Array<{
      id: string;
      quantity: number;
      amountPaise: number | null;
      note: string | null;
      item: { code: string; name: string; unit: string; isFinancial: boolean };
    }>;
  }>;
  referralLetters: Array<{
    id: string;
    letterNo: string;
    to: string;
    issuedAt: string;
    issuedBy: { name: string };
    reference: { name: string } | null;
  }>;
  ttdBookings: Array<{
    id: string;
    kind: string;
    date: string;
    createdAt: string;
    reference: { name: string };
    createdBy: { name: string };
  }>;
}

export default function BeneficiaryProfilePage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [ben, setBen] = useState<BeneficiaryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    divisionNumber: "",
    address: "",
    voterIdNumber: "",
    remarks: "",
  });
  const [editDoc, setEditDoc] = useState<UploadedFileMeta | null>(null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctionSent, setCorrectionSent] = useState(false);
  const [msg, setMsg] = useState("");

  function load() {
    fetch(`/api/beneficiaries/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.beneficiary) {
          setBen(d.beneficiary);
          setEditForm({
            name: d.beneficiary.name,
            phone: d.beneficiary.phone,
            divisionNumber: d.beneficiary.divisionNumber,
            address: d.beneficiary.address,
            voterIdNumber: d.beneficiary.voterIdNumber || "",
            remarks: d.beneficiary.remarks || "",
          });
          setEditDoc(d.beneficiary.aadhaarDoc);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [params.id]);

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch(`/api/beneficiaries/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editForm,
        voterIdNumber: editForm.voterIdNumber || null,
        remarks: editForm.remarks || null,
        aadhaarDocId: editDoc?.id || null,
      }),
    });
    if (res.ok) {
      setEditing(false);
      load();
    } else {
      const d = await res.json();
      setMsg(d.error || "Update failed");
    }
  }

  async function handleDelete() {
    if (!confirm("Soft delete this beneficiary record?")) return;
    const res = await fetch(`/api/beneficiaries/${params.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.replace("/beneficiaries");
    }
  }

  return (
    <AppShell>
      {(user) => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <Link href="/beneficiaries" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Beneficiaries
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {ben && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-secondary"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </button>
              )}

              {ben && user.role === "MASTER" && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="btn-secondary"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="btn-secondary text-[#B3261E]"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </>
              )}

              {ben && user.role === "OPERATOR" && (
                <button
                  type="button"
                  onClick={() => setShowCorrection(true)}
                  className="btn-secondary"
                >
                  <Flag className="h-4 w-4" />
                  Request Correction
                </button>
              )}
            </div>
          </div>

          {correctionSent && (
            <div className="rounded-xl border border-[#F5B700] bg-[#F5B700]/15 px-4 py-3 text-xs font-medium">
              Correction request submitted to Master queue.
            </div>
          )}

          {loading || !ben ? (
            <CardSkeleton rows={4} />
          ) : (
            <>
              <div className="card print-clean p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EADFCB] pb-4">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#B3261E]">
                      {ben.formattedAadhaar}
                    </p>
                    <h1 className="text-2xl font-semibold text-[#1F1410]">
                      {ben.name}
                    </h1>
                    <p className="text-sm text-[#6B5E57]">
                      {ben.fatherOrSpouseName} • {ben.gender} • DOB: {ben.dob}
                    </p>
                  </div>
                  <span className="self-start rounded-md bg-[#F5B700] px-2.5 py-1 text-xs font-bold text-[#1F1410]">
                    {formatCategory(ben.category)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-[#6B5E57]">Phone</p>
                    <p className="font-medium">{ben.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B5E57]">Division Number</p>
                    <p className="font-medium">{ben.divisionNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B5E57]">Voter ID</p>
                    <p className="font-mono font-medium">
                      {ben.voterIdNumber || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B5E57]">Aadhaar Document</p>
                    {ben.aadhaarDoc ? (
                      <a
                        href={`/api/files/${ben.aadhaarDoc.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3261E] hover:underline mt-0.5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Document
                      </a>
                    ) : (
                      <p className="text-xs text-[#6B5E57]">Not uploaded</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-[#6B5E57]">Address</p>
                    <p>{ben.address}</p>
                  </div>
                  {ben.remarks && (
                    <div>
                      <p className="text-xs text-[#6B5E57]">Remarks / Reference</p>
                      <p>{ben.remarks}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Full History Timeline */}
              <div className="card print-clean p-6 space-y-5">
                <h2 className="text-base font-semibold">History Timeline</h2>
                <div className="space-y-4 border-l-2 border-[#EADFCB] pl-5 ml-2">
                  {[
                    ...ben.distributions.map((d) => ({
                      id: `d-${d.id}`,
                      time: d.createdAt,
                      title: `Distribution ${d.receiptNo}`,
                      detail: d.items
                        .map((i) =>
                          i.item.isFinancial && i.amountPaise
                            ? `${i.item.name} (${formatRupees(i.amountPaise)} — ${i.note || ""})`
                            : `${i.item.name} × ${i.quantity} ${i.item.unit}`
                        )
                        .join(", "),
                      by: d.createdBy.name,
                      href: `/distribute/receipt/${d.id}`,
                    })),
                    ...ben.referralLetters.map((l) => ({
                      id: `l-${l.id}`,
                      time: l.issuedAt,
                      title: `Recommendation Letter ${l.letterNo}`,
                      detail: `To: ${l.to}${l.reference ? ` • Ref: ${l.reference.name}` : ""}`,
                      by: l.issuedBy.name,
                      href: `/recommendation-letters`,
                    })),
                    ...ben.ttdBookings.map((t) => ({
                      id: `t-${t.id}`,
                      time: t.createdAt,
                      title: `TTD ${t.kind === "BREAK" ? "Break" : "Suprabhatam"} Darshan (${t.date})`,
                      detail: `Ref: ${t.reference.name}`,
                      by: t.createdBy.name,
                      href: `/ttd/history`,
                    })),
                    {
                      id: "reg",
                      time: ben.createdAt,
                      title: `Registered`,
                      detail: `Division ${ben.divisionNumber}`,
                      by: ben.createdBy.name,
                      href: "",
                    },
                  ]
                    .sort(
                      (a, b) =>
                        new Date(b.time).getTime() - new Date(a.time).getTime()
                    )
                    .map((ev) => (
                      <div key={ev.id} className="relative">
                        <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#B3261E]" />
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          {ev.href ? (
                            <Link
                              href={ev.href}
                              className="text-sm font-semibold hover:text-[#B3261E] hover:underline"
                            >
                              {ev.title}
                            </Link>
                          ) : (
                            <p className="text-sm font-semibold">{ev.title}</p>
                          )}
                          <span className="text-xs text-[#6B5E57]">
                            {formatIST(ev.time)}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B5E57] mt-0.5">
                          {ev.detail} • by {ev.by}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </>
          )}

          {/* Master Edit Modal */}
          {editing && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
              <div className="w-full max-w-md rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl my-8">
                <h3 className="text-base font-semibold mb-4">
                  Edit Beneficiary (Master)
                </h3>
                <form onSubmit={handleSaveEdit} className="space-y-3">
                  <input
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm({ ...editForm, name: e.target.value })
                    }
                    placeholder="Full Name"
                    className="input-field"
                  />
                  <input
                    required
                    value={editForm.phone}
                    onChange={(e) =>
                      setEditForm({ ...editForm, phone: e.target.value })
                    }
                    placeholder="Phone *"
                    className="input-field"
                  />
                  <input
                    maxLength={20}
                    value={editForm.divisionNumber}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        divisionNumber: e.target.value,
                      })
                    }
                    placeholder="Division Number"
                    className="input-field"
                  />
                  <input
                    value={editForm.voterIdNumber}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        voterIdNumber: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="Voter ID (Optional)"
                    className="input-field"
                  />
                  <input
                    value={editForm.address}
                    onChange={(e) =>
                      setEditForm({ ...editForm, address: e.target.value })
                    }
                    placeholder="Address"
                    className="input-field"
                  />
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={editForm.remarks}
                    onChange={(e) =>
                      setEditForm({ ...editForm, remarks: e.target.value })
                    }
                    placeholder="Remarks / Reference"
                    className="input-field resize-none"
                  />
                  <FileUploadField
                    label="Aadhaar Document (Master can replace)"
                    value={editDoc}
                    onChange={setEditDoc}
                  />
                  {msg && <p className="text-xs font-medium text-[#B3261E]">{msg}</p>}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {ben && (
            <CorrectionModal
              open={showCorrection}
              onClose={() => setShowCorrection(false)}
              entityType="Beneficiary"
              entityId={ben.id}
              entityLabel={`${ben.formattedAadhaar} — ${ben.name}`}
              onSubmitted={() => setCorrectionSent(true)}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
