import { useCallback, useEffect, useState } from 'react';
import Layout, { NAV_ITEMS } from './components/Layout';
import AccessErrorView from './components/AccessErrorView';
import DevModeBar from './components/DevModeBar';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import SecurityLabPage from './pages/SecurityLabPage';
import AuditLogsPage from './pages/AuditLogsPage';
import { api, getDevRole, setAuthMode, setDevRole } from './lib/api';

const THEME_KEY = 'novasme_theme';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [devRole, setDevRoleState] = useState(() => getDevRole());
  const [activePage, setActivePage] = useState('dashboard');
  const [session, setSession] = useState(null);
  const [authMode, setAuthModeState] = useState(null);
  const [cloudMeta, setCloudMeta] = useState({ serviceName: 'user-auth-lab', region: 'us-central1' });
  const [authError, setAuthError] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Bắt buộc await GET /health hoàn tất trước khi gọi /api/me để không nháy Local Sim và không gửi header x-dev-* trên Cloud Run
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
        if (data?.cloudMeta) {
          setCloudMeta(data.cloudMeta);
        }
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
      if (me.cloudMeta) {
        setCloudMeta(me.cloudMeta);
      }

      // Auto-redirect to dashboard if activePage is not allowed for the new role (e.g. ADMIN/audit -> STAFF)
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
    loadSession();
  }, [authMode, devRole, loadSession]);

  const handleChangeDevRole = (nextRole) => {
    const saved = setDevRole(nextRole);
    setDevRoleState(saved);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavigate = (pageId) => {
    setAuthError(null);
    setActivePage(pageId);
  };

  if (!authMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 dark:border-slate-700 border-t-[#1D4ED8] animate-spin" />
        <p className="text-sm font-medium">Đang khởi tạo kết nối Zero-Trust...</p>
      </div>
    );
  }

  const renderContent = () => {
    if (loadingSession) {
      return (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <div className="w-7 h-7 rounded-full border-2 border-slate-200 dark:border-slate-700 border-t-[#1D4ED8] animate-spin" />
          <span>Đang xác thực phiên Zero-Trust IAP...</span>
        </div>
      );
    }

    if (authError) {
      return (
        <AccessErrorView
          error={authError}
          canGoHome={Boolean(session?.user && session.user.status === 'ACTIVE')}
          onGoHome={() => handleNavigate('dashboard')}
        />
      );
    }

    if (activePage === 'admin') {
      return (
        <AdminPage
          currentUser={session?.user}
          cloudMeta={cloudMeta}
          onNotify={notify}
          onAuthError={setAuthError}
        />
      );
    }
    if (activePage === 'security') {
      return (
        <SecurityLabPage
          user={session?.user}
          onNotify={notify}
          onNavigate={handleNavigate}
          onAuthError={setAuthError}
        />
      );
    }
    if (activePage === 'audit') {
      return <AuditLogsPage onNotify={notify} onAuthError={setAuthError} />;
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
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNotify={notify}
        toasts={toasts}
      >
        {renderContent()}
      </Layout>

      <DevModeBar
        authMode={authMode}
        devRole={devRole}
        onChangeRole={handleChangeDevRole}
      />
    </>
  );
}
