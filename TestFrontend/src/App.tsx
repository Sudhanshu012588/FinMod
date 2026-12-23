import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { AuthPage } from './Pages/Auth';
import { ProjectsPage } from './Services/FinMod/ProjectsPage';
import { FinMod } from './Services/FinMod/FinModMain';

function FullScreenLoader() {
  return (
    <div className="h-screen w-screen bg-[#F8F9FB] flex flex-col items-center justify-center gap-2.5">
      <Loader2 className="w-5 h-5 animate-spin text-[#2B70FA]" />
      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
        Verifying Session
      </span>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!session) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <>{children}</>;
}


function AuthGuardRoute() {
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  if (loading) return <FullScreenLoader />;
  if (session) return <Navigate to={searchParams.get('redirect') || '/projects'} replace />;
  return <AuthPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/auth" element={<AuthGuardRoute />} />
        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <ProjectsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/finmod/mesher/:projectId"
          element={
            <ProtectedRoute>
              <FinMod />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/projects" replace />} />
      </Routes>
    </BrowserRouter>
  );
}