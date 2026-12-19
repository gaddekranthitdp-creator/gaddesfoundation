"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Check } from "lucide-react";

export interface PickerReference {
  id: string;
  name: string;
  phone: string;
  relation: string;
  address: string;
}

export function ReferencePicker({
  value,
  onSelect,
  label = "Reference",
  required = false,
}: {
  value: PickerReference | null;
  onSelect: (r: PickerReference) => void;
  label?: string;
  required?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickerReference[]>([]);
  const [open, setOpen] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    relation: "",
    address: "",
  });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const run = () => {
      fetch(`/api/references?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setResults(d.references || []))
        .catch(() => {});
    };
    if (!query) {
      run();
      return;
    }
    const t = setTimeout(run, 150);
    return () => clearTimeout(t);
  }, [query]);

  async function handleAddRef(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      const res = await fetch("/api/references", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to add reference");
        return;
      }
      onSelect(data.reference);
      setShowAdd(false);
      setOpen(false);
      setForm({ name: "", phone: "", relation: "", address: "" });
    } catch {
      setErr("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-[#1F1410]">
          {label} {required && <span className="text-[#B3261E]">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3261E] hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          Add new reference
        </button>
      </div>

      {value ? (
        <div className="rounded-xl border border-[#EADFCB] bg-[#FFFBF2] p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1410] truncate">
              {value.name}
            </p>
            <p className="text-xs text-[#6B5E57]">
              {value.phone} • {value.relation}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setQuery("");
            }}
            className="btn-secondary text-xs py-1.5 px-3 min-h-[36px] shrink-0"
          >
            Change
          </button>
        </div>
      ) : null}

      {(!value || open) && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#6B5E57]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference by name or phone..."
              className="input-field !pl-10"
            />
          </div>
          <div className="max-h-48 overflow-y-auto rounded-xl border border-[#EADFCB] bg-white divide-y divide-[#FFFBF2]">
            {results.length === 0 ? (
              <p className="p-3 text-xs text-[#6B5E57]">No references found.</p>
            ) : (
              results.map((r) => {
                const selected = value?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onSelect(r);
                      setOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#FFFBF2] transition-colors ${
                      selected ? "bg-[#F5B700]/20" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1410] truncate">
                        {r.name}
                      </p>
                      <p className="text-[11px] text-[#6B5E57]">
                        {r.phone} • {r.relation}
                      </p>
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#B3261E]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#EADFCB] bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold mb-4">Add New Reference</h3>
            <form onSubmit={handleAddRef} className="space-y-3">
              <input
                placeholder="Reference Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="10-digit Mobile"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="Relation"
                value={form.relation}
                onChange={(e) => setForm({ ...form, relation: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field"
              />
              {err && <p className="text-xs font-medium text-[#B3261E]">{err}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : "Save Reference"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
