'use client';

import React, { useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Wrench,
  Users,
  Building2,
  Droplets,
  LogOut,
  Menu,
  X,
  Radio,
} from 'lucide-react';

export type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'services'
  | 'customers'
  | 'dealers';

interface AdminShellProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  adminEmail: string;
  onSignOut: () => void;
  pendingOrdersCount: number;
  pendingServicesCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products (Catalog)', icon: Package },
  { id: 'services', label: 'Service Desk', icon: Wrench },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'dealers', label: 'Dealers (B2B)', icon: Building2 },
];

export function AdminShell({
  activeTab,
  onSelectTab,
  adminEmail,
  onSignOut,
  pendingOrdersCount,
  pendingServicesCount,
  children,
}: AdminShellProps) {
  const drawerRef = useRef<HTMLDialogElement>(null);

  const openMobileDrawer = () => drawerRef.current?.showModal();
  const closeMobileDrawer = () => drawerRef.current?.close();

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="Admin navigation" className="flex-1 space-y-1.5 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        const badge =
          item.id === 'orders'
            ? pendingOrdersCount
            : item.id === 'services'
            ? pendingServicesCount
            : 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelectTab(item.id);
              if (isMobile) closeMobileDrawer();
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              active
                ? 'bg-[#00B4D8] text-[#0A2540] shadow-md'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4" />
              {item.label}
            </span>
            {badge > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  active ? 'bg-[#0A2540] text-white' : 'bg-amber-400 text-[#0A2540]'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-68 shrink-0 flex-col bg-[#0A2540] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00B4D8] text-[#0A2540]">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight">AquaPure</p>
            <p className="text-[11px] font-medium text-[#38BDF8]">ADMIN COMMAND</p>
          </div>
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/5 px-3 py-2.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Signed in as</p>
            <p className="truncate text-xs font-semibold text-white">{adminEmail}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer using native <dialog> */}
      <dialog
        ref={drawerRef}
        aria-label="Mobile navigation drawer"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeMobileDrawer();
        }}
        className="m-0 h-full max-h-none w-72 max-w-[82vw] bg-[#0A2540] p-0 text-white"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Droplets className="h-6 w-6 text-[#00B4D8]" />
              <span className="font-extrabold">AquaPure Admin</span>
            </div>
            <button
              type="button"
              onClick={closeMobileDrawer}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {renderNavLinks(true)}
          <div className="border-t border-white/10 p-4">
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </dialog>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openMobileDrawer}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-[#0A2540] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold text-[#0A2540] sm:text-xl">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Real-time Firebase Cloud Firestore synchronization
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-500" />
              Live Firestore Sync
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
