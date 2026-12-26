import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { MedicineForecast, PurchaseOrder } from '../lib/types';
import { RiskBadge } from '../components/Shell';

export function ProcurementPage({ initialMedId, initialQty }: { initialMedId?: string; initialQty?: number }) {
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({ queryKey: ['purchase-orders'], queryFn: () => apiFetch<PurchaseOrder[]>('/purchase-orders') });
  const { data: meds = [] } = useQuery({ queryKey: ['medicines'], queryFn: () => apiFetch<MedicineForecast[]>('/medicines') });

  const [medId, setMedId] = useState(initialMedId ?? '');
  const [qty, setQty] = useState(String(initialQty ?? 150));
  const [reason, setReason] = useState('Replenishment based on 14-day demand forecast');
  const [error, setError] = useState<string | null>(null);

  const targetMed = medId || meds[0]?.id || '';

  const createPo = useMutation({
    mutationFn: () =>
      apiFetch('/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({ medicine_id: targetMed, requested_qty: Number(qty), reason }),
      }),
    onSuccess: () => {
      setError(null);
      void qc.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'PO creation failed'),
  });

  const decidePo = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      apiFetch(`/purchase-orders/${id}/decide`, { method: 'POST', body: JSON.stringify({ approve }) }),
    onSuccess: () => {
      setError(null);
      void qc.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Approval action failed'),
  });

  const receivePo = useMutation({
    mutationFn: (po: PurchaseOrder) =>
      apiFetch(`/purchase-orders/${po.id}/receive`, {
        method: 'POST',
        body: JSON.stringify({ lot_number: `LOT-PO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, expiry_date: '2028-01-15' }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      void qc.invalidateQueries({ queryKey: ['batches'] });
      void qc.invalidateQueries({ queryKey: ['medicines'] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Receive failed'),
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createPo.mutate();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
      >
        <h2 className="text-base font-bold text-slate-900">Create Reorder Request</h2>
        {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
        <select aria-label="Medicine" value={targetMed} onChange={(e) => setMedId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input type="number" min={1} aria-label="Requested quantity" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <textarea required value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" rows={3} />
        <button type="submit" className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
          Submit for Approval
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Purchase Orders ({orders.length})</h2>
        {orders.map((po) => (
          <div key={po.id} className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-emerald-800">{po.po_number}</span>
                <RiskBadge value={po.status} />
                <span className="text-xs text-slate-500">Lead {po.lead_time_days}d</span>
              </div>
              <p className="mt-1 font-semibold text-slate-900">{po.medicine_name} · {po.requested_qty} units (${(po.total_cost_cents / 100).toFixed(2)})</p>
              <p className="text-xs text-slate-500">{po.supplier_name} · {po.reason}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {po.status === 'PENDING_APPROVAL' && (
                <>
                  <button type="button" onClick={() => decidePo.mutate({ id: po.id, approve: true })} className="rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">Approve</button>
                  <button type="button" onClick={() => decidePo.mutate({ id: po.id, approve: false })} className="rounded border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700">Reject</button>
                </>
              )}
              {po.status === 'APPROVED' && (
                <button type="button" onClick={() => receivePo.mutate(po)} className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold text-white">Receive Shipment</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
