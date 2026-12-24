"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  Settings,
  UserCheck,
  Users,
  X,
  Loader2,
} from "lucide-react";
import { authApi } from "@/lib/api";
import type { AdminProfile } from "@/lib/types";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Appointments", Icon: CalendarCheck },
  { href: "/admin/services", label: "Services", Icon: Scissors },
  { href: "/admin/staff", label: "Staff", Icon: UserCheck },
  { href: "/admin/customers", label: "Customers", Icon: Users },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    authApi
      .me()
      .then(setAdmin)
      .catch(() => {
        router.replace("/admin/login");
      })
      .finally(() => setCheckingAuth(false));
  }, [router]);

  async function handleLogout() {
    try {
      await authApi.logout();
    } finally {
      router.replace("/admin/login");
    }
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-warmgrey">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-burgundy" />
        Verifying admin session...
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="flex min-h-screen bg-ivory/60 text-espresso">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sand bg-surface lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-sand px-6">
          <Link href="/admin" className="font-serif text-xl font-medium tracking-wider uppercase text-espresso">
            SalonFlow
          </Link>
          <span className="border border-sand bg-ivory px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-warmgrey">
            Admin
          </span>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-burgundy text-surface"
                    : "text-warmgrey hover:bg-ivory hover:text-espresso"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-stone-200 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium text-warmgrey transition-colors hover:bg-stone-100 hover:text-charcoal"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              aria-label="Toggle admin menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 text-charcoal lg:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="font-serif text-lg font-semibold lg:hidden">SalonFlow Admin</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              className="hidden text-xs font-medium text-warmgrey underline underline-offset-4 hover:text-charcoal sm:inline"
            >
              View Public Site
            </Link>
            <div className="flex items-center gap-2.5 border-l border-stone-200 pl-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-light text-xs font-semibold text-rose">
                {admin.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="hidden text-right sm:block">
                <p className="text-xs font-medium text-charcoal">{admin.fullName}</p>
                <p className="text-[11px] text-warmgrey">{admin.email}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile admin navigation"
            className="border-b border-stone-200 bg-white p-4 lg:hidden"
          >
            <div className="space-y-1">
              {ADMIN_NAV.map(({ href, label, Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium ${
                      active ? "bg-rose-light text-rose" : "text-warmgrey hover:bg-stone-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium text-warmgrey hover:bg-stone-100"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </nav>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
