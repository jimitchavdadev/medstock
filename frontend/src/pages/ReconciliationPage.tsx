import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { Batch, Reconciliation } from '../lib/types';

export function ReconciliationPage() {
  const qc = useQueryClient();
  const { data: batches = [] } = useQuery({ queryKey: ['batches'], queryFn: () => apiFetch<Batch[]>('/batches') });
  const { data: logs = [] } = useQuery({ queryKey: ['reconciliations'], queryFn: () => apiFetch<Reconciliation[]>('/reconciliations') });

  const [batchId, setBatchId] = useState('');
  const [counted, setCounted] = useState('0');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedId = batchId || batches[0]?.id || '';

  const reconcile = useMutation({
    mutationFn: () =>
      apiFetch('/reconciliations', {
        method: 'POST',
        body: JSON.stringify({ batch_id: selectedId, counted_qty: Number(counted), reason }),
      }),
    onSuccess: () => {
      setReason('');
      setError(null);
      void qc.invalidateQueries({ queryKey: ['reconciliations'] });
      void qc.invalidateQueries({ queryKey: ['batches'] });
      void qc.invalidateQueries({ queryKey: ['medicines'] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Reconciliation failed'),
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          reconcile.mutate();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <h2 className="text-base font-bold text-slate-900">Physical Stock Reconciliation</h2>
        {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
        <select aria-label="Lot to reconcile" value={selectedId} onChange={(e) => setBatchId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          {batches.map((b) => <option key={b.id} value={b.id}>{b.lot_number} — {b.medicine_name} (Sys: {b.quantity_on_hand})</option>)}
        </select>
        <input required type="number" min={0} aria-label="Physical count" placeholder="Physical count" value={counted} onChange={(e) => setCounted(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <textarea required placeholder="Variance reason (e.g. damaged vial / cycle audit)" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" rows={3} />
        <button type="submit" className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
          Record Cycle Count
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <h2 className="mb-4 text-base font-bold text-slate-900">Reconciliation Audit Ledger ({logs.length})</h2>
        <div className="space-y-3">
          {logs.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-200 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">System: {r.system_qty} → Counted: {r.counted_qty}</span>
                <span className={`font-bold ${r.variance < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                  Variance: {r.variance >= 0 ? `+${r.variance}` : r.variance}
                </span>
              </div>
              <p className="mt-1 text-slate-600">{r.reason}</p>
              <p className="mt-1 text-slate-400">By {r.reconciled_by}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
