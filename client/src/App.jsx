import { useCallback, useEffect, useState } from 'react';
import Layout, { NAV_ITEMS } from './components/Layout';
import AccessErrorView from './components/AccessErrorView';
import AccountSwitcherModal from './components/AccountSwitcherModal';
import LocalIapGate from './components/LocalIapGate';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import AdminPage from './pages/AdminPage';
import SecurityPage from './pages/SecurityPage';
import {
  api,
  clearDevEmail,
  getDevEmail,
  rememberAccount,
  setAuthMode,
  setDevEmail,
} from './lib/api';

export default function App() {
  const [devEmail, setDevEmailState] = useState(() => getDevEmail());
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [activePage, setActivePage] = useState('dashboard');
  const [session, setSession] = useState(null);
  const [authMode, setAuthModeState] = useState(null);
  const [cloudMeta, setCloudMeta] = useState({ serviceName: 'user-auth-lab', region: 'us-central1' });
  const [authError, setAuthError] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Bắt buộc await GET /health hoàn tất trước khi gọi /api/me
  useEffect(() => {
    let cancelled = false;
    const initAuthMode = async () => {
      try {
        const res = await fetch('/health');
        const data = res.ok ? await res.json() : null;
        if (cancelled) return;
        const resolvedMode = data?.authMode === 'iap' ? 'iap' : 'local';
        setAuthMode(resolvedMode);
        setAuthModeState(resolvedMode);
        if (data?.cloudMeta) setCloudMeta(data.cloudMeta);
      } catch {
        if (cancelled) return;
        setAuthMode('iap');
        setAuthModeState('iap');
      }
    };
    initAuthMode();
    return () => {
      cancelled = true;
    };
  }, []);

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const loadSession = useCallback(async () => {
    setLoadingSession(true);
    setAuthError(null);
    try {
      const me = await api.getMe();
      setSession(me);
      if (me.authMode) {
        setAuthMode(me.authMode);
        setAuthModeState(me.authMode);
      }
      if (me.cloudMeta) setCloudMeta(me.cloudMeta);
      if (me.authMode === 'local' && me.user?.email && me.user?.name) {
        rememberAccount({ name: me.user.name, email: me.user.email });
      }

      setActivePage((current) => {
        const nav = NAV_ITEMS.find((item) => item.id === current);
        if (nav && nav.roles.includes(me.user.role)) return current;
        return 'dashboard';
      });
    } catch (err) {
      setSession(null);
      setAuthError(err);
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    if (!authMode) return;
    if (authMode === 'local' && !devEmail) {
      setSession(null);
      setAuthError(null);
      setLoadingSession(false);
      return;
    }
    loadSession();
  }, [authMode, devEmail, loadSession]);

  const handleSelectDevEmail = (nextEmail) => {
    const saved = setDevEmail(nextEmail);
    setDevEmailState(saved);
  };

  const handleLocalLogout = () => {
    clearDevEmail();
    setSwitcherOpen(false);
    setSession(null);
    setAuthError(null);
    setActivePage('dashboard');
    setDevEmailState('');
  };

  const handleNavigate = (pageId) => {
    setAuthError(null);
    setActivePage(pageId);
  };

  if (!authMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-slate-900 animate-spin" />
      </div>
    );
  }

  if (authMode === 'local' && !devEmail) {
    return <LocalIapGate authMode={authMode} onSelectEmail={handleSelectDevEmail} />;
  }

  const renderContent = () => {
    if (loadingSession) {
      return (
        <div className="py-16 flex justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-slate-900 animate-spin" />
        </div>
      );
    }

    if (authError) {
      return (
        <AccessErrorView
          error={authError}
          authMode={authMode}
          canGoHome={Boolean(session?.user && session.user.status === 'ACTIVE')}
          onGoHome={() => handleNavigate('dashboard')}
          onOpenAccountSwitcher={() => setSwitcherOpen(true)}
          onLogout={handleLocalLogout}
        />
      );
    }

    if (activePage === 'documents') {
      return (
        <DocumentsPage
          user={session?.user}
          onNotify={notify}
          onAuthError={setAuthError}
        />
      );
    }
    if (activePage === 'admin') {
      return (
        <AdminPage
          currentUser={session?.user}
          onNotify={notify}
          onAuthError={setAuthError}
        />
      );
    }
    if (activePage === 'security') {
      return (
        <SecurityPage
          user={session?.user}
          cloudMeta={cloudMeta}
          onNotify={notify}
          onAuthError={setAuthError}
        />
      );
    }
    return (
      <DashboardPage
        user={session?.user}
        onNotify={notify}
        onAuthError={setAuthError}
      />
    );
  };

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={handleNavigate}
        user={session?.user}
        auth={session?.auth}
        authMode={authMode}
        authError={authError}
        onOpenAccountSwitcher={() => setSwitcherOpen(true)}
        onLogout={handleLocalLogout}
        toasts={toasts}
      >
        {renderContent()}
      </Layout>

      {authMode === 'local' && (
        <AccountSwitcherModal
          open={switcherOpen}
          currentEmail={devEmail}
          onSelectEmail={handleSelectDevEmail}
          onClose={() => setSwitcherOpen(false)}
        />
      )}
    </>
  );
}
