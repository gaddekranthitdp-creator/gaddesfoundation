"use client";

import { useEffect, useState } from "react";
import { UserPlus, Check, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatIST } from "@/lib/format";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "MASTER" | "OPERATOR";
  active: boolean;
  createdAt: string;
}

interface CorrectionRow {
  id: string;
  entityType: string;
  entityId: string;
  note: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  requestedBy: { name: string; email: string };
  resolvedBy: { name: string } | null;
}

export default function UsersAndQueuePage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [corrections, setCorrections] = useState<CorrectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "OPERATOR",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    Promise.all([
      fetch("/api/users").then((r) => (r.ok ? r.json() : { users: [] })),
      fetch("/api/corrections").then((r) =>
        r.ok ? r.json() : { corrections: [] }
      ),
    ])
      .then(([uData, cData]) => {
        setUsers(uData.users || []);
        setCorrections(cData.corrections || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Failed to create user");
        return;
      }
      setShowNew(false);
      setForm({ name: "", email: "", password: "", role: "OPERATOR" });
      load();
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserActive(u: UserRow) {
    await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !u.active }),
    });
    load();
  }

  async function resolveCorrection(id: string, status: "APPROVED" | "REJECTED") {
    await fetch(`/api/corrections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <AppShell>
      {(user) => {
        if (user.role !== "MASTER") {
          return (
            <div className="card p-6 text-sm">
              Forbidden: User management and Corrections Queue are for Master users only.
            </div>
          );
        }

        return (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">
                Users &amp; Queue
              </h1>
              <button
                type="button"
                onClick={() => setShowNew(true)}
                className="btn-primary"
              >
                <UserPlus className="h-4 w-4" />
                Add User
              </button>
            </div>

            {loading ? (
              <CardSkeleton rows={4} />
            ) : (
              <>
                {/* Corrections Queue */}
                <div className="space-y-3">
                  <h2 className="text-base font-semibold">
                    Corrections Queue ({corrections.filter((c) => c.status === "PENDING").length} pending)
                  </h2>
                  {corrections.length === 0 ? (
                    <div className="card p-5 text-xs text-[#737373]">
                      No correction requests submitted.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {corrections.map((c) => (
                        <div
                          key={c.id}
                          className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="rounded border border-[#111111] px-2 py-0.5 text-[10px] font-semibold">
                                {c.status}
                              </span>
                              <span className="text-xs font-semibold">
                                {c.entityType}
                              </span>
                              <span className="text-xs text-[#737373]">
                                by {c.requestedBy.name} • {formatIST(c.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm">{c.note}</p>
                          </div>

                          {c.status === "PENDING" && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => resolveCorrection(c.id, "APPROVED")}
                                className="btn-primary py-1.5 px-3 min-h-[36px] text-xs"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => resolveCorrection(c.id, "REJECTED")}
                                className="btn-secondary py-1.5 px-3 min-h-[36px] text-xs"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Users List */}
                <div className="space-y-3">
                  <h2 className="text-base font-semibold">Accounts</h2>
                  <div className="card divide-y divide-[#f0f0f0]">
                    {users.map((u) => (
                      <div
                        key={u.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold">{u.name}</p>
                            <span className="rounded border border-[#111111] px-2 py-0.5 text-[10px] font-semibold">
                              {u.role}
                            </span>
                            {!u.active && (
                              <span className="text-[10px] font-bold line-through">
                                INACTIVE
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#737373]">
                            {u.email} • Created {formatIST(u.createdAt)}
                          </p>
                        </div>

                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => toggleUserActive(u)}
                            className="btn-secondary py-1.5 px-3 min-h-[36px] text-xs"
                          >
                            {u.active ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Add User Modal */}
            {showNew && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <div className="w-full max-w-md rounded-xl border border-[#d4d4d4] bg-white p-6 shadow-xl">
                  <h2 className="text-base font-semibold mb-4">Create User</h2>
                  <form onSubmit={handleCreateUser} className="space-y-3">
                    <input
                      required
                      placeholder="Full Name"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      required
                      type="password"
                      minLength={6}
                      placeholder="Password (min 6 chars)"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      className="input-field"
                    />
                    <select
                      value={form.role}
                      onChange={(e) =>
                        setForm({ ...form, role: e.target.value })
                      }
                      className="input-field"
                    >
                      <option value="OPERATOR">OPERATOR (Add Only)</option>
                      <option value="MASTER">MASTER (Full Access)</option>
                    </select>
                    {error && <p className="text-xs font-medium">{error}</p>}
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
                        {saving ? "Creating..." : "Create User"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        );
      }}
    </AppShell>
  );
}
