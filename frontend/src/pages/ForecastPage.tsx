import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { ExpiryAlert, MedicineForecast } from '../lib/types';
import { RiskBadge } from '../components/Shell';

export function ForecastPage({ onCreateReorder }: { onCreateReorder: (medicineId: string, qty: number, name: string) => void }) {
  const qc = useQueryClient();
  const { data: meds = [], isLoading } = useQuery({
    queryKey: ['medicines'],
    queryFn: () => apiFetch<MedicineForecast[]>('/medicines'),
  });
  const { data: alerts = [] } = useQuery({
    queryKey: ['expiry-alerts'],
    queryFn: () => apiFetch<ExpiryAlert[]>('/alerts/expiry?window_days=45'),
  });

  const sweep = useMutation({
    mutationFn: () => apiFetch('/intelligence/sweep', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['medicines'] }),
  });

  if (isLoading) return <div className="rounded-xl bg-white p-6 text-sm text-slate-500">Computing scikit-learn demand forecasts...</div>;

  const criticalCount = meds.filter((m) => m.risk_level === 'CRITICAL').length;
  const reorderCount = meds.filter((m) => m.risk_level === 'REORDER').length;
  const valueAtRisk = alerts.reduce((sum, a) => sum + a.value_at_risk_cents, 0);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tracked SKUs" value={String(meds.length)} note="Active formulary items" />
        <StatCard label="Stock-Out Risk" value={String(criticalCount)} note={`${reorderCount} below reorder point`} />
        <StatCard label="Expiry Alerts (45d)" value={String(alerts.length)} note="Lots nearing expiration" />
        <StatCard label="Value at Expiry Risk" value={`$${(valueAtRisk / 100).toFixed(2)}`} note="Prioritize FEFO dispensing" />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Consumption Forecast & Reorder Recommendations</h2>
            <p className="text-xs text-slate-500">Ridge regression forecast combining daily burn, supplier lead times, and safety stock</p>
          </div>
          <button
            type="button"
            onClick={() => sweep.mutate()}
            className="rounded-lg border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            {sweep.isPending ? 'Queuing Celery Sweep...' : 'Run Celery Forecast Sweep'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Medicine</th>
                <th className="py-2 pr-3">Usable Stock</th>
                <th className="py-2 pr-3">14d Forecast</th>
                <th className="py-2 pr-3">Days Supply</th>
                <th className="py-2 pr-3">Lead Time</th>
                <th className="py-2 pr-3">Risk</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meds.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-slate-900">{m.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{m.sku} · {m.supplier_name}</p>
                  </td>
                  <td className="py-3 pr-3 font-semibold">{m.usable_stock} {m.unit}</td>
                  <td className="py-3 pr-3">{m.predicted_14d_demand} {m.unit} ({m.predicted_daily_burn}/day)</td>
                  <td className="py-3 pr-3 font-semibold">{m.days_of_supply}d</td>
                  <td className="py-3 pr-3">{m.lead_time_days}d</td>
                  <td className="py-3 pr-3"><RiskBadge value={m.risk_level} /></td>
                  <td className="py-3">
                    {m.recommended_order_qty > 0 ? (
                      <button
                        type="button"
                        onClick={() => onCreateReorder(m.id, m.recommended_order_qty, m.name)}
                        className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white hover:bg-emerald-800"
                      >
                        Order {m.recommended_order_qty}
                      </button>
                    ) : (
                      <span className="text-slate-400">Stock healthy</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-slate-900">Expiring Batch Alerts</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {alerts.map((a) => (
            <div key={a.batch_id} className="rounded-lg border border-slate-200 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-800">{a.lot_number}</span>
                <RiskBadge value={a.severity} />
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">{a.medicine_name}</p>
              <p className="text-xs text-slate-600">{a.quantity_on_hand} units · Expires {a.expiry_date} ({a.days_until_expiry}d left)</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{note}</p>
    </div>
  );
}
