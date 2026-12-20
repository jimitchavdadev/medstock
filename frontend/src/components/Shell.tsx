import React from 'react';
import { AlertTriangle, Boxes, ClipboardCheck, LogOut, Pill, ShoppingCart, TrendingUp } from 'lucide-react';
import { AuthUser } from '../lib/types';

export type TabKey = 'forecast' | 'batches' | 'procurement' | 'reconcile';

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'forecast', label: 'Demand & Expiry Intel', icon: TrendingUp },
  { key: 'batches', label: 'Batches & FEFO Dispense', icon: Boxes },
  { key: 'procurement', label: 'Purchase Approvals', icon: ShoppingCart },
  { key: 'reconcile', label: 'Stock Reconciliation', icon: ClipboardCheck },
];

export function Shell({
  user,
  activeTab,
  onTabChange,
  onLogout,
  children,
}: {
  user: AuthUser;
  activeTab: TabKey;
  onTabChange: (t: TabKey) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <Pill className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">MedStock Intelligence</h1>
              <p className="text-xs text-slate-500">Lot Tracking, scikit-learn Demand Forecasting & Procurement</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-800">{user.full_name}</p>
              <p className="text-[11px] font-medium text-emerald-700">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6" aria-label="MedStock sections">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => onTabChange(t.key)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
                  active ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
    </div>
  );
}

export function RiskBadge({ value }: { value: string }) {
  const styles: Record<string, string> = {
    CRITICAL: 'bg-rose-100 text-rose-800 border-rose-200',
    EXPIRED: 'bg-rose-100 text-rose-800 border-rose-200',
    REORDER: 'bg-amber-100 text-amber-800 border-amber-200',
    WARNING: 'bg-amber-100 text-amber-800 border-amber-200',
    PENDING_APPROVAL: 'bg-amber-100 text-amber-800 border-amber-200',
    APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    RECEIVED: 'bg-sky-100 text-sky-800 border-sky-200',
    REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
    OK: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    DEPLETED: 'bg-slate-200 text-slate-700 border-slate-300',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[value] ?? 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {(value === 'CRITICAL' || value === 'EXPIRED') && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
      {value.replace(/_/g, ' ')}
    </span>
  );
}
