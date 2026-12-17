import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  AlertCircle,
  Loader2,
  ShieldCheck,
  Terminal,
  ArrowLeft,
} from 'lucide-react';

interface AuthPageProps {
  onBackToHome?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onBackToHome }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');

    const redirectParam = new URLSearchParams(window.location.search).get('redirect') || '/';
    const safeRedirect = redirectParam.startsWith('/') ? redirectParam : '/';

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${safeRedirect}`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#141414] flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Top Navigation Bar */}
      <header className="w-full border-b border-neutral-200/80 px-6 md:px-12 h-16 flex items-center justify-between">
        <button
          onClick={onBackToHome}
          className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#141414] inline-block group-hover:bg-blue-600 transition-colors" />
          <span className="font-semibold tracking-tight text-[15px] text-[#141414]">
            CipherLabs
          </span>
        </button>

        {onBackToHome && (
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 hover:text-[#141414] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
        )}
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Engineering Specification & Brand Context */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#FAFAFA] border-r border-neutral-200/80 p-12 xl:p-16 flex-col justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blue-600 font-medium mb-6">
              00 · WORKSPACE ACCESS
            </p>
            <h1 className="text-4xl xl:text-[42px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#141414] mb-6">
              Browser-native solvers for structural mechanics.
            </h1>
            <p className="text-[15px] leading-relaxed text-neutral-600 max-w-md">
              Access hardware-accelerated 3D viewports, parametric CAD kernels, and automated IS
              code compliance directly from your browser.
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-5 rounded-xl bg-white border border-neutral-200/90">
              <div className="flex items-center justify-between mb-2.5">
                <Terminal className="w-4 h-4 text-blue-600" />
                <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                  01 · SOLVERS
                </span>
              </div>
              <h3 className="text-sm font-semibold text-[#141414] mb-1">
                Deterministic Mechanics
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Compiled Julia and C3D4 finite element kernels delivering sub-second structural
                stress responses.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-white border border-neutral-200/90">
              <div className="flex items-center justify-between mb-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                  02 · COMPLIANCE
                </span>
              </div>
              <h3 className="text-sm font-semibold text-[#141414] mb-1">
                Indian Standard Native
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Calibrated natively around IS 800, IS 808, IS 456, IS 2386, and IS 10262
                specifications.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Google OAuth Only */}
        <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-[400px]">
            <div className="mb-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blue-600 font-medium mb-2">
                AUTHENTICATE SESSION
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#141414]">
                Continue to CipherLabs.
              </h2>
              <p className="text-sm text-neutral-500 mt-2 leading-relaxed">
                Sign in or provision your engineering workspace using your Google account.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full py-3.5 px-6 rounded-full bg-[#141414] text-white text-xs font-medium tracking-wide hover:bg-neutral-800 transition-all flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <p className="mt-6 font-mono text-[10px] uppercase tracking-wider text-neutral-400 text-center">
              SINGLE SIGN-ON · SUPABASE OAUTH 2.0
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};