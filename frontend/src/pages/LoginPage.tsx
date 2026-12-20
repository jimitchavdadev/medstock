import React, { useState } from 'react';
import { Pill } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AuthUser } from '../lib/types';

export function LoginPage({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  const [email, setEmail] = useState('admin@medstock.local');
  const [password, setPassword] = useState('MedStock!2026');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('medstock_token', res.access_token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Pill className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">MedStock Intelligence</h1>
            <p className="text-xs text-slate-500">Hospital Pharmacy Supply & Expiry Control</p>
          </div>
        </div>
        {error && <div role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Password" className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm" />
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
            {loading ? 'Signing In...' : 'Sign In to MedStock'}
          </button>
        </form>
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 text-xs">
          {[
            ['Admin', 'admin@medstock.local'],
            ['Approver', 'approver@medstock.local'],
            ['Clerk', 'clerk@medstock.local'],
          ].map(([label, addr]) => (
            <button key={addr} type="button" onClick={() => setEmail(addr)} className="rounded border border-slate-200 bg-slate-50 py-1.5 font-medium text-slate-700 hover:bg-slate-100">
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
