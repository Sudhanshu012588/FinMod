import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import './App.css';
import { HomePage } from './Pages/HomePage';
import { AuthPage } from './Pages/Auth';
import { FinMod } from './Services/FinModMain';
import { supabase } from './lib/supabase';
import { Loader2 } from 'lucide-react';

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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth" element={<AuthRouteWrapper />} />
        <Route path="/FinMod" element={<ProtectedFinModRoute />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;