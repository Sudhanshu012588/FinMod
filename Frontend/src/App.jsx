import { useState, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { Loader2 } from 'lucide-react';

import IntroSplash from './components/IntroSplash';
import Navbar from './components/Navbar';
import SlideDrawer from './components/SlideDrawer';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ServicePage from './pages/ServicePage';
import OurWorkPage from './pages/OurWorkPage';
import { AuthPage } from './pages/AuthPage.tsx';
import { FinMod } from './services/FinModMain';
import { supabase } from './lib/supabase';

function AuthRouteWrapper() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/';

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted && data.session) {
        navigate(redirectTarget, { replace: true });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        navigate(redirectTarget, { replace: true });
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate, redirectTarget]);

  return <AuthPage onBackToHome={() => navigate('/')} />;
}

function ProtectedFinModRoute() {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'unauthenticated'>('checking');

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setStatus(data.session ? 'authenticated' : 'unauthenticated');
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setStatus(session ? 'authenticated' : 'unauthenticated');
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="h-screen w-screen bg-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500">
          VERIFYING WORKSPACE SESSION
        </p>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/auth?redirect=/FinMod" replace />;
  }

  return <FinMod />;
}

function LayoutShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const isWorkspace =
    pathname.includes('/workspace') || pathname.toLowerCase().startsWith('/finmod');

  return (
    <>
      {!isWorkspace && <IntroSplash />}
      {!isWorkspace && <Navbar onOpenDrawer={() => setDrawerOpen(true)} />}
      {!isWorkspace && <SlideDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />}

      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/our-work" element={<OurWorkPage />} />
          <Route path="/FinMod" element={<ProtectedFinModRoute />} />
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path="/auth" element={<AuthRouteWrapper />} />
        </Routes>
      </main>

      {!isWorkspace && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LayoutShell />
    </BrowserRouter>
  );
}