"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      router.replace("/dashboard");
    } catch {
      setError("Unable to reach server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFBF2] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo />
          <p className="text-xs text-[#6B5E57]">
            Beneficiary Distribution &amp; Welfare Tracker
          </p>
        </div>

        <div className="card overflow-hidden">
          <div className="bg-[#B3261E] border-b-4 border-[#F5B700] px-6 py-4 flex items-center justify-between">
            <h1 className="text-lg font-semibold text-white">Sign In</h1>
            <span className="rounded-md bg-[#F5B700] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1F1410]">
              Portal
            </span>
          </div>
          <div className="p-6 space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1F1410] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1F1410] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="input-field"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-[#B3261E] bg-[#B3261E]/10 px-3 py-2 text-xs font-medium text-[#B3261E]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
