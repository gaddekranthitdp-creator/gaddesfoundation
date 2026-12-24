"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PackageCheck,
  Users,
  UserCheck,
  Boxes,
  FileText,
  Calendar,
  Clock,
  BarChart3,
  Scale,
  UserCog,
  Settings,
  HeartHandshake,
  LogOut,
  Menu,
  X,
  Download,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "MASTER" | "OPERATOR";
}

interface NavItem {
  label: string;
  subLabel?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  masterOnly?: boolean;
  indent?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Distribute", href: "/distribute", icon: PackageCheck },
  { label: "Beneficiaries", href: "/beneficiaries", icon: Users },
  { label: "References", href: "/references", icon: UserCheck },
  { label: "Inventory", href: "/inventory", icon: Boxes },
  {
    label: "Recommendation Letters",
    href: "/recommendation-letters",
    icon: FileText,
  },
];

const TTD_NAV: NavItem[] = [
  {
    label: "Break Darshan",
    href: "/ttd/break",
    icon: Calendar,
    indent: true,
  },
  {
    label: "Suphadam Darshan",
    href: "/ttd/suphadam",
    icon: Calendar,
    indent: true,
  },
];

const SECONDARY_NAV: NavItem[] = [
  { label: "History", href: "/history", icon: Clock },
  { label: "Reports", href: "/reports", icon: BarChart3, masterOnly: true },
  {
    label: "Reconciliation",
    href: "/reconciliation",
    icon: Scale,
    masterOnly: true,
  },
  { label: "Users & Queue", href: "/users", icon: UserCog, masterOnly: true },
  { label: "Settings", href: "/settings", icon: Settings },
  {
    label: "CMRF",
    subLabel: "CM Relief Fund",
    href: "/cmrf",
    icon: HeartHandshake,
  },
];

const MOBILE_TABS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Distribute", href: "/distribute", icon: PackageCheck },
  { label: "Beneficiaries", href: "/beneficiaries", icon: Users },
  { label: "TTD", href: "/ttd/break", icon: Calendar },
  { label: "Letters", href: "/recommendation-letters", icon: FileText },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let cachedUser: CurrentUser | null = null;

export function AppShell({
  children,
}: {
  children: (user: CurrentUser) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(cachedUser);
  const [loading, setLoading] = useState(!cachedUser);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
    }
  }

  useEffect(() => {
    let active = true;
    if (cachedUser) {
      setUser(cachedUser);
      setLoading(false);
      return;
    }
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) {
          cachedUser = null;
          router.replace("/login");
          return;
        }
        const data = await res.json();
        cachedUser = data.user;
        if (active) {
          setUser(data.user);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active && !cachedUser) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    cachedUser = null;
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#FFFBF2] flex items-center justify-center">
        <div className="space-y-3 text-center">
          <BrandLogo />
          <p className="text-xs text-[#6B5E57]">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const secondaryFiltered = SECONDARY_NAV.filter(
    (item) => !item.masterOnly || user.role === "MASTER"
  );

  const mobileDrawerItems = [
    { label: "References", href: "/references", icon: UserCheck },
    { label: "Inventory", href: "/inventory", icon: Boxes },
    ...TTD_NAV,
    ...secondaryFiltered,
  ];

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderNavLink(item: NavItem, onClick?: () => void) {
    const Icon = item.icon;
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onClick}
        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
          item.indent ? "pl-6 text-[13px]" : ""
        } ${
          active
            ? "bg-[#B3261E] text-white"
            : "text-[#1F1410] hover:bg-[#FFFBF2] hover:text-[#B3261E]"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
        <div className="min-w-0">
          <span className="block truncate">{item.label}</span>
          {item.subLabel && (
            <span
              className={`block text-[10px] ${
                active ? "text-white/80" : "text-[#6B5E57]"
              }`}
            >
              {item.subLabel}
            </span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFBF2] text-[#1F1410] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#EADFCB] bg-white no-print">
        <div className="flex h-16 items-center px-5 border-b-4 border-[#F5B700] bg-[#B3261E]">
          <Link href="/dashboard">
            <BrandLogo inverted />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {PRIMARY_NAV.map((item) => renderNavLink(item))}

          <div className="pt-2 pb-1 px-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B5E57]">
              TTD
            </p>
          </div>
          {TTD_NAV.map((item) => renderNavLink(item))}

          <div className="my-2 border-t border-[#EADFCB]" />
          {secondaryFiltered.map((item) => renderNavLink(item))}
        </nav>

        <div className="border-t border-[#EADFCB] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#1F1410]">
                {user.name}
              </p>
              {user.email && !user.email.endsWith("@gaddes.local") && (
                <p className="truncate text-xs text-[#6B5E57]">{user.email}</p>
              )}
            </div>
            <span className="shrink-0 rounded-md bg-[#F5B700] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1F1410]">
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary w-full justify-center text-xs py-2 min-h-[38px]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b-2 border-[#F5B700] bg-[#B3261E] px-4 md:hidden no-print shadow-sm">
        <Link href="/dashboard">
          <BrandLogo inverted />
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[#F5B700] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1F1410]">
            {user.role}
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden no-print">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 w-72 bg-white border-l border-[#EADFCB] flex flex-col justify-between p-5 shadow-xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#EADFCB]">
                <span className="text-sm font-semibold">Menu</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-[#6B5E57] hover:bg-[#FFFBF2]"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-1">
                {mobileDrawerItems.map((item) =>
                  renderNavLink(item, () => setDrawerOpen(false))
                )}
              </div>
            </div>

            <div className="border-t border-[#EADFCB] pt-4 mt-4 space-y-3">
              <div>
                <p className="text-sm font-medium">{user.name}</p>
                {user.email && !user.email.endsWith("@gaddes.local") && (
                  <p className="text-xs text-[#6B5E57]">{user.email}</p>
                )}
              </div>
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="btn-accent w-full text-xs"
                >
                  <Download className="h-4 w-4" />
                  Install app
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary w-full"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="mx-auto max-w-6xl px-4 py-5 md:px-8 md:py-8">
          {children(user)}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-[#EADFCB] bg-white px-1 py-1.5 md:hidden no-print">
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 min-w-[60px] min-h-[44px] text-[11px] font-medium transition-colors duration-150 ${
                active ? "bg-[#B3261E] text-white" : "text-[#6B5E57]"
              }`}
            >
              <Icon className="h-4 w-4 stroke-[1.75]" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
