"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";

export default function SettingsPage() {
  const [form, setForm] = useState({
    orgName: "",
    orgAddress: "",
    logoText: "",
    letterheadHeader: "",
    letterheadSub: "",
    signatoryTitle: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setForm({
            orgName: d.settings.orgName,
            orgAddress: d.settings.orgAddress,
            logoText: d.settings.logoText,
            letterheadHeader: d.settings.letterheadHeader,
            letterheadSub: d.settings.letterheadSub,
            signatoryTitle: d.settings.signatoryTitle,
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg(d.error || "Failed to update settings");
        return;
      }
      setMsg("Organisation settings saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      {(user) => (
        <div className="max-w-2xl space-y-6">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

          {loading ? (
            <CardSkeleton rows={3} />
          ) : (
            <form onSubmit={handleSave} className="card p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Organisation Name
                </label>
                <input
                  required
                  disabled={user.role !== "MASTER"}
                  value={form.orgName}
                  onChange={(e) =>
                    setForm({ ...form, orgName: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Address
                </label>
                <textarea
                  rows={2}
                  required
                  disabled={user.role !== "MASTER"}
                  value={form.orgAddress}
                  onChange={(e) =>
                    setForm({ ...form, orgAddress: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Logo Wordmark Text
                  </label>
                  <input
                    required
                    disabled={user.role !== "MASTER"}
                    value={form.logoText}
                    onChange={(e) =>
                      setForm({ ...form, logoText: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Signatory Title
                  </label>
                  <input
                    required
                    disabled={user.role !== "MASTER"}
                    value={form.signatoryTitle}
                    onChange={(e) =>
                      setForm({ ...form, signatoryTitle: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Letterhead Header
                </label>
                <input
                  required
                  disabled={user.role !== "MASTER"}
                  value={form.letterheadHeader}
                  onChange={(e) =>
                    setForm({ ...form, letterheadHeader: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Letterhead Subtitle
                </label>
                <input
                  required
                  disabled={user.role !== "MASTER"}
                  value={form.letterheadSub}
                  onChange={(e) =>
                    setForm({ ...form, letterheadSub: e.target.value })
                  }
                  className="input-field"
                />
              </div>

              {msg && <p className="text-xs font-medium text-[#2E7D32]">{msg}</p>}

              {user.role === "MASTER" ? (
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary"
                >
                  {saving ? "Saving..." : "Save Settings"}
                </button>
              ) : (
                <p className="text-xs text-[#6B5E57]">
                  Only Master accounts can modify organisation settings.
                </p>
              )}
            </form>
          )}
        </div>
      )}
    </AppShell>
  );
}
