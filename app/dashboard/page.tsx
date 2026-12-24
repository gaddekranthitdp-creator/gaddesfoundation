"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  PackageCheck,
  UserPlus,
  FilePlus2,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/Skeleton";
import { formatIST } from "@/lib/format";
import { formatRupees } from "@/lib/stock";

const DashboardChart = dynamic(() => import("@/components/DashboardChart"), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full flex items-center justify-center text-xs text-[#6B5E57]">
      Loading chart...
    </div>
  ),
});

interface DashboardData {
  stats: {
    totalBeneficiaries: number;
    distributionsThisMonth: number;
    totalStockUnits: number;
    lowStockCount: number;
    totalFinancialPaise: number;
  };
  chartData: Array<{ name: string; distributed: number }>;
  lowStockItems: Array<{
    id: string;
    code: string;
    name: string;
    stock: number;
    reorderLevel: number;
    status: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    subtitle: string;
    actor: string;
    timestamp: string;
    href: string;
  }>;
}

let cachedDashboard: DashboardData | null = null;

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(cachedDashboard);
  const [loading, setLoading] = useState(!cachedDashboard);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        cachedDashboard = d;
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell>
      {() => (
        <div className="space-y-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#1F1410]">
            Dashboard
          </h1>

          {/* 3 Quick Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              href="/distribute"
              className="btn-primary justify-between px-5 py-4 text-left"
            >
              <span className="flex items-center gap-3">
                <PackageCheck className="h-5 w-5" />
                <span>New Distribution</span>
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-80" />
            </Link>
            <Link
              href="/beneficiaries?new=1"
              className="btn-accent justify-between px-5 py-4 text-left"
            >
              <span className="flex items-center gap-3">
                <UserPlus className="h-5 w-5" />
                <span>Add Beneficiary</span>
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-80" />
            </Link>
            <Link
              href="/recommendation-letters?new=1"
              className="btn-secondary justify-between px-5 py-4 text-left"
            >
              <span className="flex items-center gap-3">
                <FilePlus2 className="h-5 w-5 text-[#B3261E]" />
                <span>Issue Letter</span>
              </span>
              <ArrowUpRight className="h-4 w-4 text-[#6B5E57]" />
            </Link>
          </div>

          {loading || !data ? (
            <CardSkeleton rows={4} />
          ) : (
            <>
              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="card p-4 border-t-4 border-t-[#B3261E]">
                  <p className="text-xs font-medium text-[#6B5E57]">Beneficiaries</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#1F1410]">
                    {data.stats.totalBeneficiaries}
                  </p>
                </div>
                <div className="card p-4 border-t-4 border-t-[#F5B700]">
                  <p className="text-xs font-medium text-[#6B5E57]">This Month</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#1F1410]">
                    {data.stats.distributionsThisMonth}
                  </p>
                </div>
                <div className="card p-4 border-t-4 border-t-[#B3261E]">
                  <p className="text-xs font-medium text-[#6B5E57]">In Stock</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#1F1410]">
                    {data.stats.totalStockUnits}
                  </p>
                </div>
                <div className="card p-4 border-t-4 border-t-[#F5B700] bg-[#FFFBF2]">
                  <p className="text-xs font-medium text-[#6B5E57]">Financial Help Given</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#B3261E]">
                    {formatRupees(data.stats.totalFinancialPaise)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Bar Chart (lazy-loaded only when data exists) */}
                <div className="card p-5 lg:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-[#1F1410]">
                      Distributions by Item
                    </h2>
                    <span className="text-xs text-[#6B5E57]">Units issued</span>
                  </div>
                  {data.chartData.length === 0 ? (
                    <div className="h-48 w-full flex flex-col items-center justify-center text-center gap-2 rounded-xl border border-dashed border-[#EADFCB] bg-[#FFFBF2] px-4">
                      <p className="text-sm font-medium text-[#1F1410]">
                        No distributions recorded yet
                      </p>
                      <p className="text-xs text-[#6B5E57]">
                        Once you record distributions, this chart will show totals by item.
                      </p>
                    </div>
                  ) : (
                    <DashboardChart data={data.chartData} />
                  )}
                </div>

                {/* Low Stock Alerts */}
                <div className="card p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-[#1F1410]">
                      Low-Stock Alerts
                    </h2>
                    <AlertTriangle className="h-4 w-4 text-[#B3261E]" />
                  </div>
                  {data.lowStockItems.length === 0 ? (
                    <p className="text-xs text-[#6B5E57]">
                      All inventory items are above reorder levels.
                    </p>
                  ) : (
                    <div className="space-y-2.5 flex-1">
                      {data.lowStockItems.map((item) => (
                        <Link
                          key={item.id}
                          href={`/inventory/${item.id}`}
                          className="flex items-center justify-between rounded-xl border border-[#F5B700] bg-[#FFFBF2] px-3.5 py-2.5 hover:border-[#B3261E] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#1F1410]">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#6B5E57]">
                              Reorder at {item.reorderLevel}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md bg-[#F5B700] px-2 py-0.5 text-[11px] font-bold text-[#1F1410]">
                            {item.stock} LEFT
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                  <Link
                    href="/inventory"
                    className="btn-secondary mt-4 w-full text-xs py-2 min-h-[38px]"
                  >
                    Manage Inventory
                  </Link>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-[#1F1410]">
                    Recent Activity
                  </h2>
                  <Link
                    href="/history"
                    className="text-xs font-medium text-[#B3261E] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {data.recentActivity.length === 0 ? (
                  <p className="text-xs text-[#6B5E57] py-4">
                    No activity recorded yet. Start by adding stock, beneficiaries, or a distribution.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EADFCB]/60">
                    {data.recentActivity.map((act) => (
                      <Link
                        key={act.id}
                        href={act.href}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-3 hover:bg-[#FFFBF2] px-2 -mx-2 rounded-lg transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1F1410] truncate">
                            {act.title}
                          </p>
                          <p className="text-xs text-[#6B5E57] truncate">
                            {act.subtitle} • by {act.actor}
                          </p>
                        </div>
                        <span className="text-xs text-[#6B5E57] shrink-0">
                          {formatIST(act.timestamp)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
