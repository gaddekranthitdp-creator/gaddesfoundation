"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton, EmptyState } from "@/components/Skeleton";
import { formatIST } from "@/lib/format";

interface HistoryEvent {
  id: string;
  type: string;
  entity: string;
  title: string;
  detail: string;
  actorName: string;
  timestamp: string;
  href: string;
}

const CHIPS = [
  { key: "ALL", label: "All" },
  { key: "DISTRIBUTION", label: "Distributions" },
  { key: "LETTER", label: "Letters" },
  { key: "TTD", label: "TTD" },
  { key: "AUDIT", label: "Edit history" },
];

export default function HistoryPage() {
  const [events, setEvents] = useState<HistoryEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState("ALL");
  const [entity, setEntity] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const run = () => {
      setLoading(true);
      const params = new URLSearchParams({ type, entity, q });
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      fetch(`/api/history?${params.toString()}`)
        .then((r) => r.json())
        .then((d) => {
          setEvents(d.events || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    };
    if (!q) {
      run();
      return;
    }
    const t = setTimeout(run, 150);
    return () => clearTimeout(t);
  }, [type, entity, dateFrom, dateTo, q]);

  return (
    <AppShell>
      {() => (
        <div className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>

          {/* Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setType(c.key)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  type === c.key
                    ? "bg-[#B3261E] text-white border-[#B3261E]"
                    : "bg-white text-[#1F1410] border-[#EADFCB] hover:border-[#B3261E]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#6B5E57]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search receipts, beneficiaries, edits..."
                className="input-field !pl-10"
              />
            </div>

            {type === "AUDIT" ? (
              <select
                value={entity}
                onChange={(e) => setEntity(e.target.value)}
                className="input-field"
              >
                <option value="ALL">All Entities</option>
                <option value="Beneficiary">Beneficiaries</option>
                <option value="Reference">References</option>
                <option value="Item">Items / Stock</option>
                <option value="ReferralLetter">Recommendation Letters</option>
                <option value="TtdBooking">TTD Bookings</option>
              </select>
            ) : (
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="input-field"
                aria-label="From date"
              />
            )}

            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input-field"
              aria-label="To date"
            />
          </div>

          {loading ? (
            <CardSkeleton rows={6} />
          ) : events.length === 0 ? (
            <EmptyState message="No activity matches these filters." />
          ) : (
            <div className="card divide-y divide-[#EADFCB]/60">
              {events.map((ev) => (
                <Link
                  key={ev.id}
                  href={ev.href}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 hover:bg-[#FFFBF2] transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          ev.type === "AUDIT"
                            ? "bg-[#F5B700] text-[#1F1410]"
                            : "bg-[#B3261E]/10 text-[#B3261E]"
                        }`}
                      >
                        {ev.type === "AUDIT" ? "EDIT" : ev.type}
                      </span>
                      <p className="text-sm font-semibold truncate">
                        {ev.title}
                      </p>
                    </div>
                    <p className="text-xs text-[#6B5E57]">
                      {ev.detail} • {formatIST(ev.timestamp)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
