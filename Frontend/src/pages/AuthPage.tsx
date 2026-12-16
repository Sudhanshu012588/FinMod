import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, ArrowRight } from 'lucide-react';

type AuthMode = 'login' | 'signup';

interface AuthPageProps {
  onSuccess?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        onSuccess?.();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (error) throw error;

        if (data.user && !data.session) {
          setError('Please check your email to verify your account.');
        } else {
          onSuccess?.();
        }
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) setError(error.message);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">

      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-semibold tracking-tight">
            CipherLabs<span className="text-blue-600">.</span>
          </h1>
          <p className="text-sm text-neutral-500 mt-2">
            Engineering made computational.
          </p>
        </div>

        {/* Auth Card */}
        <div className="border border-neutral-200 rounded-2xl p-8 shadow-sm">

          {/* Toggle */}
          <div className="flex bg-neutral-100 rounded-lg p-1 mb-8">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                mode === 'login'
                  ? 'bg-white shadow-sm text-black'
                  : 'text-neutral-500'
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                mode === 'signup'
                  ? 'bg-white shadow-sm text-black'
                  : 'text-neutral-500'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Heading */}
          <h2 className="text-2xl font-semibold mb-2">
            {mode === 'login' ? 'Welcome back' : 'Create an account'}
          </h2>

          <p className="text-sm text-neutral-500 mb-7">
            {mode === 'login'
              ? 'Sign in to continue to your workspace.'
              : 'Create your CipherLabs account to get started.'}
          </p>

          {/* Error */}
          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-5">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {mode === 'signup' && (
              <input
                type="text"
                required
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-3 border border-neutral-200 rounded-lg text-sm outline-none focus:border-blue-600"
              />
            )}

            <input
              type="email"
              required
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-neutral-200 rounded-lg text-sm outline-none focus:border-blue-600"
            />

            <input
              type="password"
              required
              minLength={8}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-neutral-200 rounded-lg text-sm outline-none focus:border-blue-600"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-black text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 hover:bg-neutral-800 transition disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="h-px bg-neutral-200 flex-1" />
            <span className="text-xs text-neutral-400">OR CONTINUE WITH</span>
            <div className="h-px bg-neutral-200 flex-1" />
          </div>

          {/* OAuth */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              className="py-2.5 border border-neutral-200 rounded-lg text-sm hover:bg-neutral-50 transition"
            >
              Google
            </button>

            <button
              type="button"
              onClick={() => handleOAuth('github')}
              className="py-2.5 border border-neutral-200 rounded-lg text-sm hover:bg-neutral-50 transition"
            >
              GitHub
            </button>
          </div>

        </div>

        <p className="text-center text-xs text-neutral-400 mt-8">
          © 2026 CipherLabs. All rights reserved.
        </p>

      </div>
    </div>
  );
};
