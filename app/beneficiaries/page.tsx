"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, UserPlus, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton, EmptyState } from "@/components/Skeleton";
import { FileUploadField, type UploadedFileMeta } from "@/components/FileUploadField";
import { formatCategory } from "@/lib/format";

interface BeneficiaryRow {
  id: string;
  name: string | null;
  phone: string;
  divisionNumber: string | null;
  category: string | null;
  maskedAadhaar: string;
  maskedVoterId: string;
  hasAadhaarDoc: boolean;
  remarks: string | null;
  createdAt: string;
  _count: { distributions: number; referralLetters: number; ttdBookings: number };
}

export default function BeneficiariesPage() {
  const [list, setList] = useState<BeneficiaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("ALL");
  const [division, setDivision] = useState("");
  const [sort, setSort] = useState("newest");
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    name: "",
    fatherOrSpouseName: "",
    dob: "",
    gender: "Female",
    phone: "",
    address: "",
    divisionNumber: "",
    category: "PWD",
    categoryOther: "",
    aadhaarNumber: "",
    voterIdNumber: "",
    remarks: "",
  });
  const [aadhaarDoc, setAadhaarDoc] = useState<UploadedFileMeta | null>(null);
  const [formError, setFormError] = useState("");
  const [duplicateLink, setDuplicateLink] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  function loadList(
    search = q,
    cat = category,
    div = division,
    sortBy = sort
  ) {
    setLoading(true);
    const params = new URLSearchParams({
      q: search,
      category: cat,
      division: div,
      sort: sortBy,
    });
    fetch(`/api/beneficiaries?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setList(d.beneficiaries || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("new") === "1") setShowAdd(true);
    }
  }, []);

  useEffect(() => {
    if (!q && !division) {
      loadList(q, category, division, sort);
      return;
    }
    const t = setTimeout(() => loadList(q, category, division, sort), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, division, sort]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setDuplicateLink(null);
    setSaving(true);
    try {
      const res = await fetch("/api/beneficiaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          aadhaarDocId: aadhaarDoc?.id || null,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.existingId) {
        setFormError("Beneficiary already exists");
        setDuplicateLink({ id: data.existingId, name: data.existingName });
        return;
      }
      if (!res.ok) {
        setFormError(data.error || "Failed to register beneficiary");
        return;
      }
      setShowAdd(false);
      setForm({
        name: "",
        fatherOrSpouseName: "",
        dob: "",
        gender: "Female",
        phone: "",
        address: "",
        divisionNumber: "",
        category: "PWD",
        categoryOther: "",
        aadhaarNumber: "",
        voterIdNumber: "",
        remarks: "",
      });
      setAadhaarDoc(null);
      loadList();
    } catch {
      setFormError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      {() => (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              Beneficiaries
            </h1>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="btn-primary"
            >
              <UserPlus className="h-4 w-4" />
              Add Beneficiary
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#6B5E57]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search Aadhaar, phone, name, or division number..."
                className="input-field !pl-10"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
                aria-label="Filter by category"
              >
                <option value="ALL">All Categories</option>
                <option value="PWD">PwD</option>
                <option value="BACKWARD_CLASS">Backward Class</option>
                <option value="OFFICE">Office</option>
                <option value="OTHER">Other</option>
              </select>

              <input
                type="text"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                placeholder="Division (e.g. 5 or 2-10)"
                className="input-field"
                aria-label="Filter by division number or range"
              />

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="input-field"
                aria-label="Sort beneficiaries"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="div_asc">Division low-high</option>
                <option value="div_desc">Division high-low</option>
                <option value="name_asc">Name A-Z</option>
                <option value="name_desc">Name Z-A</option>
              </select>
            </div>
          </div>

          {loading ? (
            <CardSkeleton rows={5} />
          ) : list.length === 0 ? (
            <EmptyState
              message="No beneficiaries match your search."
              actionLabel="Add Beneficiary"
              onAction={() => setShowAdd(true)}
            />
          ) : (
            <>
              {/* Desktop Table — Aadhaar FIRST */}
              <div className="hidden md:block card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#FFFBF2] border-b border-[#EADFCB] text-xs text-[#6B5E57]">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Aadhaar</th>
                      <th className="px-4 py-3 text-left font-medium">Name</th>
                      <th className="px-4 py-3 text-left font-medium">Phone</th>
                      <th className="px-4 py-3 text-left font-medium">Division</th>
                      <th className="px-4 py-3 text-left font-medium">Category</th>
                      <th className="px-4 py-3 text-right font-medium">History</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADFCB]/50">
                    {list.map((b) => (
                      <tr
                        key={b.id}
                        className="hover:bg-[#FFFBF2] transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#B3261E]">
                          {b.maskedAadhaar}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/beneficiaries/${b.id}`}
                            className="font-medium text-[#1F1410] hover:text-[#B3261E] hover:underline"
                          >
                            {b.name || "Unnamed"}
                          </Link>
                          {b.maskedVoterId && (
                            <p className="font-mono text-[11px] text-[#6B5E57]">
                              Voter: {b.maskedVoterId}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#1F1410]">
                          {b.phone}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">
                          {b.divisionNumber || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-[#F5B700]/25 px-2 py-0.5 text-xs font-medium text-[#1F1410]">
                            {b.category ? formatCategory(b.category) : "—"}
                          </span>
                          {b.category === "OTHER" && b.remarks && (
                            <p className="text-[11px] text-[#6B5E57] mt-0.5 max-w-[180px] truncate">
                              {b.remarks}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/beneficiaries/${b.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B3261E] hover:underline"
                          >
                            {b._count.distributions} dist •{" "}
                            {b._count.referralLetters} ref •{" "}
                            {b._count.ttdBookings} ttd
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards — Aadhaar FIRST */}
              <div className="md:hidden space-y-3">
                {list.map((b) => (
                  <Link
                    key={b.id}
                    href={`/beneficiaries/${b.id}`}
                    className="card p-4 block space-y-2 hover:border-[#B3261E] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#B3261E]">
                        {b.maskedAadhaar}
                      </span>
                      <span className="rounded-md bg-[#F5B700]/30 px-2 py-0.5 text-[11px] font-semibold text-[#1F1410]">
                        {b.category ? formatCategory(b.category) : "—"}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">
                      {b.name || "Unnamed"}
                    </p>
                    {b.category === "OTHER" && b.remarks && (
                      <p className="text-xs text-[#6B5E57]">{b.remarks}</p>
                    )}
                    <div className="flex items-center justify-between pt-1 text-xs text-[#6B5E57]">
                      <span>
                        {b.phone} • Div {b.divisionNumber || "—"}
                      </span>
                      <span className="font-medium text-[#B3261E]">
                        {b._count.distributions} dist • {b._count.referralLetters} ref
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}

          {/* Add Beneficiary Modal */}
          {showAdd && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
              <div className="w-full max-w-lg rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl my-8">
                <h2 className="text-base font-semibold mb-4">
                  Register New Beneficiary
                </h2>
                <form onSubmit={handleAdd} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="12-digit Aadhaar Number *"
                      value={form.aadhaarNumber}
                      onChange={(e) =>
                        setForm({ ...form, aadhaarNumber: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      placeholder="Full Name"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      placeholder="Father / Spouse Name"
                      value={form.fatherOrSpouseName}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          fatherOrSpouseName: e.target.value,
                        })
                      }
                      className="input-field"
                    />
                    <input
                      type="date"
                      value={form.dob}
                      onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="input-field"
                    />
                    <select
                      value={form.gender}
                      onChange={(e) =>
                        setForm({ ...form, gender: e.target.value })
                      }
                      className="input-field"
                    >
                      <option value="">Gender (Optional)</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                    <input
                      required
                      placeholder="10-digit Mobile *"
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      maxLength={20}
                      placeholder="Division Number (e.g. 07A, D-14)"
                      value={form.divisionNumber}
                      onChange={(e) =>
                        setForm({ ...form, divisionNumber: e.target.value })
                      }
                      className="input-field"
                    />
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                      }
                      className="input-field"
                    >
                      <option value="">Category (Optional)</option>
                      <option value="PWD">PwD</option>
                      <option value="BACKWARD_CLASS">Backward Class</option>
                      <option value="OFFICE">Office</option>
                      <option value="OTHER">Other</option>
                    </select>
                    {form.category === "OTHER" && (
                      <input
                        placeholder="Specify category"
                        value={form.categoryOther}
                        onChange={(e) =>
                          setForm({ ...form, categoryOther: e.target.value })
                        }
                        className="input-field sm:col-span-2"
                      />
                    )}
                    <input
                      placeholder="Voter ID (Optional, 6-15 chars)"
                      value={form.voterIdNumber}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          voterIdNumber: e.target.value.toUpperCase(),
                        })
                      }
                      className="input-field sm:col-span-2"
                    />
                  </div>
                  <input
                    placeholder="Full Address"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    className="input-field"
                  />
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Remarks / Reference
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      placeholder="Optional notes (max 500 chars)"
                      value={form.remarks}
                      onChange={(e) =>
                        setForm({ ...form, remarks: e.target.value })
                      }
                      className="input-field resize-none"
                    />
                  </div>

                  <FileUploadField
                    label="Aadhaar Document (Optional)"
                    value={aadhaarDoc}
                    onChange={setAadhaarDoc}
                  />

                  {formError && (
                    <div className="rounded-xl border border-[#B3261E] bg-[#B3261E]/10 p-3 text-xs font-medium text-[#B3261E]">
                      {formError}{" "}
                      {duplicateLink && (
                        <Link
                          href={`/beneficiaries/${duplicateLink.id}`}
                          className="underline font-bold ml-1"
                        >
                          Open {duplicateLink.name}
                        </Link>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAdd(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      {saving ? "Saving..." : "Register Beneficiary"}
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
