import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiFetch, getToken } from './lib/api';
import { AuthUser } from './lib/types';
import { Shell, TabKey } from './components/Shell';
import { LoginPage } from './pages/LoginPage';
import { ForecastPage } from './pages/ForecastPage';
import { BatchesPage } from './pages/BatchesPage';
import { ProcurementPage } from './pages/ProcurementPage';
import { ReconciliationPage } from './pages/ReconciliationPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10000, retry: 1 } },
});

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<TabKey>('forecast');
  const [poPrefill, setPoPrefill] = useState<{ medId?: string; qty?: number }>({});

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    apiFetch<AuthUser>('/auth/me')
      .then(setUser)
      .catch(() => localStorage.removeItem('medstock_token'))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="p-8 text-sm text-slate-500">Loading MedStock...</div>;
  if (!user) return <LoginPage onSuccess={setUser} />;

  return (
    <QueryClientProvider client={queryClient}>
      <Shell
        user={user}
        activeTab={tab}
        onTabChange={setTab}
        onLogout={() => {
          localStorage.removeItem('medstock_token');
          setUser(null);
        }}
      >
        {tab === 'forecast' && (
          <ForecastPage
            onCreateReorder={(medId, qty) => {
              setPoPrefill({ medId, qty });
              setTab('procurement');
            }}
          />
        )}
        {tab === 'batches' && <BatchesPage />}
        {tab === 'procurement' && <ProcurementPage initialMedId={poPrefill.medId} initialQty={poPrefill.qty} />}
        {tab === 'reconcile' && <ReconciliationPage />}
      </Shell>
    </QueryClientProvider>
  );
}
