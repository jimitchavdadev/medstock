import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { Batch, MedicineForecast } from '../lib/types';
import { RiskBadge } from '../components/Shell';

export function BatchesPage() {
  const qc = useQueryClient();
  const { data: batches = [] } = useQuery({ queryKey: ['batches'], queryFn: () => apiFetch<Batch[]>('/batches') });
  const { data: meds = [] } = useQuery({ queryKey: ['medicines'], queryFn: () => apiFetch<MedicineForecast[]>('/medicines') });

  const [lotNumber, setLotNumber] = useState('');
  const [medId, setMedId] = useState('');
  const [qty, setQty] = useState('100');
  const [expiry, setExpiry] = useState('2027-06-30');
  const [dispenseQty, setDispenseQty] = useState('10');
  const [dept, setDept] = useState('Emergency');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedMed = medId || meds[0]?.id || '';

  const addBatch = useMutation({
    mutationFn: () =>
      apiFetch('/batches', {
        method: 'POST',
        body: JSON.stringify({ medicine_id: selectedMed, lot_number: lotNumber, quantity_on_hand: Number(qty), expiry_date: expiry }),
      }),
    onSuccess: () => {
      setLotNumber('');
      setFeedback('Batch logged successfully.');
      void qc.invalidateQueries({ queryKey: ['batches'] });
      void qc.invalidateQueries({ queryKey: ['medicines'] });
    },
    onError: (e) => setFeedback(e instanceof Error ? e.message : 'Failed to create batch'),
  });

  const dispense = useMutation({
    mutationFn: () =>
      apiFetch<{ dispensed: number; allocations: { lot_number: string; quantity: number }[] }>('/batches/dispense', {
        method: 'POST',
        body: JSON.stringify({ medicine_id: selectedMed, quantity: Number(dispenseQty), department: dept }),
      }),
    onSuccess: (res) => {
      setFeedback(`FEFO dispensed ${res.dispensed} units from ${res.allocations.map((a) => `${a.lot_number} (${a.quantity})`).join(', ')}`);
      void qc.invalidateQueries({ queryKey: ['batches'] });
      void qc.invalidateQueries({ queryKey: ['medicines'] });
    },
    onError: (e) => setFeedback(e instanceof Error ? e.message : 'Dispense failed'),
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-4">
        {feedback && <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs font-medium text-slate-800">{feedback}</div>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addBatch.mutate();
          }}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-slate-900">Receive New Batch / Lot</h2>
          <select aria-label="Medicine" value={selectedMed} onChange={(e) => setMedId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <input required placeholder="Lot number (e.g. LOT-AMX-27A)" value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input required type="number" min={1} aria-label="Quantity" value={qty} onChange={(e) => setQty(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input required type="date" aria-label="Expiry date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Add Lot</button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            dispense.mutate();
          }}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-slate-900">FEFO Dispense (Earliest Expiry First)</h2>
          <input required type="number" min={1} aria-label="Dispense quantity" value={dispenseQty} onChange={(e) => setDispenseQty(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input required placeholder="Receiving department" value={dept} onChange={(e) => setDept(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg border border-emerald-700 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">Dispense FEFO</button>
        </form>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <h2 className="mb-4 text-base font-bold text-slate-900">Active & Historical Lots ({batches.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Lot #</th>
                <th className="py-2 pr-3">Medicine</th>
                <th className="py-2 pr-3">On Hand</th>
                <th className="py-2 pr-3">Expiry</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-3 font-mono font-bold text-slate-800">{b.lot_number}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{b.medicine_name}</td>
                  <td className="py-2.5 pr-3 font-semibold">{b.quantity_on_hand}</td>
                  <td className="py-2.5 pr-3">{b.expiry_date}</td>
                  <td className="py-2.5"><RiskBadge value={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
