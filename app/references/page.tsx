"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Pencil, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton, EmptyState } from "@/components/Skeleton";

interface ReferenceRow {
  id: string;
  name: string;
  phone: string;
  relation: string;
  address: string;
  _count: { referralLetters: number; ttdBookings: number };
}

export default function ReferencesPage() {
  const [list, setList] = useState<ReferenceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ReferenceRow | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    relation: "",
    address: "",
  });
  const [err, setErr] = useState("");
  const [bannerErr, setBannerErr] = useState("");
  const [saving, setSaving] = useState(false);

  function load(search = q) {
    setLoading(true);
    fetch(`/api/references?q=${encodeURIComponent(search)}`)
      .then((r) => r.json())
      .then((d) => {
        setList(d.references || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    if (!q) {
      load(q);
      return;
    }
    const t = setTimeout(() => load(q), 150);
    return () => clearTimeout(t);
  }, [q]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      const url = editing ? `/api/references/${editing.id}` : "/api/references";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to save reference");
        return;
      }
      setShowAdd(false);
      setEditing(null);
      setForm({ name: "", phone: "", relation: "", address: "" });
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(refRow: ReferenceRow) {
    setBannerErr("");
    if (!confirm(`Delete reference ${refRow.name}?`)) return;
    const res = await fetch(`/api/references/${refRow.id}`, {
      method: "DELETE",
    });
    const d = await res.json();
    if (!res.ok) {
      setBannerErr(d.error || "Cannot delete reference");
      return;
    }
    load();
  }

  return (
    <AppShell>
      {(user) => (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              References
            </h1>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm({ name: "", phone: "", relation: "", address: "" });
                setErr("");
                setShowAdd(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Reference
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#6B5E57]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search reference by name or phone..."
              className="input-field !pl-10"
            />
          </div>

          {bannerErr && (
            <div className="rounded-xl border border-[#B3261E] bg-[#B3261E]/10 px-4 py-3 text-xs font-medium text-[#B3261E]">
              {bannerErr}
            </div>
          )}

          {loading ? (
            <CardSkeleton rows={4} />
          ) : list.length === 0 ? (
            <EmptyState
              message="No references found."
              actionLabel="Add Reference"
              onAction={() => setShowAdd(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {list.map((r) => (
                <div key={r.id} className="card p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#1F1410]">
                        {r.name}
                      </p>
                      <p className="text-xs font-medium text-[#B3261E]">
                        {r.phone} • {r.relation}
                      </p>
                    </div>
                    {user.role === "MASTER" && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(r);
                            setForm({
                              name: r.name,
                              phone: r.phone,
                              relation: r.relation,
                              address: r.address,
                            });
                            setErr("");
                            setShowAdd(true);
                          }}
                          className="rounded-lg p-1.5 text-[#6B5E57] hover:bg-[#FFFBF2] hover:text-[#1F1410]"
                          aria-label={`Edit ${r.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          className="rounded-lg p-1.5 text-[#6B5E57] hover:bg-[#B3261E]/10 hover:text-[#B3261E]"
                          aria-label={`Delete ${r.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#6B5E57]">{r.address}</p>
                  <p className="text-[11px] text-[#6B5E57]">
                    Used in {r._count.referralLetters} letters •{" "}
                    {r._count.ttdBookings} TTD bookings
                  </p>
                </div>
              ))}
            </div>
          )}

          {showAdd && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl">
                <h2 className="text-base font-semibold mb-4">
                  {editing ? "Edit Reference" : "Add Reference"}
                </h2>
                <form onSubmit={handleSave} className="space-y-3">
                  <input
                    placeholder="Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                  />
                  <input
                    placeholder="10-digit Mobile"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="input-field"
                  />
                  <input
                    placeholder="Relation"
                    value={form.relation}
                    onChange={(e) =>
                      setForm({ ...form, relation: e.target.value })
                    }
                    className="input-field"
                  />
                  <input
                    placeholder="Address"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    className="input-field"
                  />
                  {err && (
                    <p className="text-xs font-medium text-[#B3261E]">{err}</p>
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
                      {saving ? "Saving..." : "Save"}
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
