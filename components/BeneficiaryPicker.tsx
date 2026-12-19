"use client";

import { useEffect, useState } from "react";
import { Search, Check } from "lucide-react";

export interface PickerBeneficiary {
  id: string;
  name: string;
  maskedAadhaar: string;
  phone: string;
  divisionNumber: string;
  category: string;
}

export function BeneficiaryPicker({
  value,
  onSelect,
  label = "Beneficiary",
  required = false,
}: {
  value: PickerBeneficiary | null;
  onSelect: (b: PickerBeneficiary) => void;
  label?: string;
  required?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickerBeneficiary[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const run = () => {
      fetch(`/api/beneficiaries?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setResults((d.beneficiaries || []).slice(0, 8)))
        .catch(() => {});
    };
    if (!query) {
      run();
      return;
    }
    const t = setTimeout(run, 150);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-[#1F1410]">
        {label} {required && <span className="text-[#B3261E]">*</span>}
      </label>

      {value ? (
        <div className="rounded-xl border border-[#EADFCB] bg-[#FFFBF2] p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-[#B3261E]">
              {value.maskedAadhaar}
            </p>
            <p className="text-sm font-semibold text-[#1F1410] truncate">
              {value.name}
            </p>
            <p className="text-xs text-[#6B5E57]">
              {value.phone} • Div {value.divisionNumber}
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
              placeholder="Search Aadhaar (12 digits), phone, or name..."
              className="input-field !pl-10"
            />
          </div>
          <div className="max-h-52 overflow-y-auto rounded-xl border border-[#EADFCB] bg-white divide-y divide-[#FFFBF2]">
            {results.length === 0 ? (
              <p className="p-3 text-xs text-[#6B5E57]">
                No matching beneficiaries.
              </p>
            ) : (
              results.map((b) => {
                const selected = value?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      onSelect(b);
                      setOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#FFFBF2] transition-colors ${
                      selected ? "bg-[#F5B700]/20" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1410] truncate">
                        <span className="font-mono text-[#B3261E] mr-2">
                          {b.maskedAadhaar}
                        </span>
                        {b.name}
                      </p>
                      <p className="text-[11px] text-[#6B5E57]">
                        {b.phone} • Div {b.divisionNumber}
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
    </div>
  );
}
