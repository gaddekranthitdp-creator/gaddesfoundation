"use client";

import { useState } from "react";
import { X } from "lucide-react";

export function CorrectionModal({
  open,
  onClose,
  entityType,
  entityId,
  entityLabel,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string;
  entityLabel: string;
  onSubmitted?: () => void;
}) {
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType, entityId, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit request");
        return;
      }
      setNote("");
      onSubmitted?.();
      onClose();
    } catch {
      setError("Network error submitting request");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 no-print">
      <div className="w-full max-w-md rounded-xl border border-[#d4d4d4] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-[#f0f0f0]">
          <h3 className="text-base font-semibold text-[#111111]">
            Request Correction
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#737373] hover:bg-[#f0f0f0] hover:text-[#111111]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[#737373]">
            Target: <span className="font-medium text-[#111111]">{entityLabel}</span>
          </p>
          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Correction Note
            </label>
            <textarea
              rows={4}
              required
              minLength={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe the exact change needed for Master review..."
              className="input-field resize-none"
            />
          </div>
          {error && <p className="text-xs font-medium text-[#111111]">{error}</p>}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
