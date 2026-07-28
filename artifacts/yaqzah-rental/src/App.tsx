import './contract.css';
import { useState, useEffect } from 'react';
import { Route, Switch, Redirect } from 'wouter';
import { AuthProvider, useAuth } from './hooks/useAuth';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CarsPage from './pages/CarsPage';
import PreviousContractsPage from './pages/PreviousContractsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import ContractEditorPage from './pages/ContractEditorPage';
import ExpensesPage from './pages/ExpensesPage';
import SubscriptionExpiredPage from './pages/SubscriptionExpiredPage';
import SuperAdminLoginPage from './pages/SuperAdminLoginPage';
import SuperAdminDashboard from './pages/SuperAdminDashboard';

const BASE = (import.meta.env.BASE_URL?.replace(/\/$/, '') || '');

// ─── Super Admin route (completely standalone) ────────────────────────────────
function SuperAdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    fetch(`${BASE}/api/super/me`, { credentials: 'include' })
      .then(r => setAuthed(r.ok))
      .catch(() => setAuthed(false));
  }, []);

  if (authed === null) {
    return (
      <div dir="rtl" style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4AF37', fontFamily: "'Cairo', sans-serif", fontSize: '18px' }}>
        ⏳ جاري التحقق...
      </div>
    );
  }
  if (!authed) return <SuperAdminLoginPage onLogin={() => setAuthed(true)} />;
  return <SuperAdminDashboard onLogout={() => setAuthed(false)} />;
}

// ─── Protected route with subscription check ─────────────────────────────────
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, loading, subscriptionActive } = useAuth();
  if (loading) {
    return (
      <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4AF37', fontFamily: "'Cairo', sans-serif", fontSize: '18px' }}>
        ⏳ جاري التحقق...
      </div>
    );
  }
  if (!user) return <Redirect to="/login" />;
  if (!subscriptionActive) return <SubscriptionExpiredPage />;
  return <Component />;
}

function AppRoutes() {
  const { user, loading, subscriptionActive } = useAuth();
  if (loading) {
    return (
      <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4AF37', fontFamily: "'Cairo', sans-serif", fontSize: '18px' }}>
        ⏳ جاري التحميل...
      </div>
    );
  }
  return (
    <Switch>
      {/* ── Super Admin — hidden, standalone ── */}
      <Route path="/taha/admin" component={SuperAdminPage} />

      {/* ── Regular user routes ── */}
      <Route path="/login">
        {user ? <Redirect to="/dashboard" /> : <LoginPage />}
      </Route>
      <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
      <Route path="/cars"><ProtectedRoute component={CarsPage} /></Route>
      <Route path="/contracts"><ProtectedRoute component={PreviousContractsPage} /></Route>
      <Route path="/reports"><ProtectedRoute component={ReportsPage} /></Route>
      <Route path="/expenses"><ProtectedRoute component={ExpensesPage} /></Route>
      <Route path="/settings"><ProtectedRoute component={SettingsPage} /></Route>
      <Route path="/contract/new"><ProtectedRoute component={ContractEditorPage} /></Route>
      <Route path="/contract/:id/edit"><ProtectedRoute component={ContractEditorPage} /></Route>
      <Route path="/contract/:id/print"><ProtectedRoute component={ContractEditorPage} /></Route>
      <Route path="/contract/:id"><ProtectedRoute component={ContractEditorPage} /></Route>
      <Route path="/">
        {user
          ? (subscriptionActive ? <Redirect to="/dashboard" /> : <SubscriptionExpiredPage />)
          : <Redirect to="/login" />}
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
