import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Box,
  ChevronDown,
  Cpu,
  Loader2,
  LogOut,
  Menu,
  ScanEye,
  ShieldCheck,
  X,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
const SERVICES = [
  { name: '2D / 3D FEM solver', route: '/FinMod', Icon: Cpu },
  { name: 'Parametric CAD and mesher', route: '/parametric-cad', Icon: Box },
  { name: 'IS code design', route: '/is-compliance', Icon: ShieldCheck },
  { name: 'Bridge and material inspection', route: '/cv-inspection', Icon: ScanEye },
];

const LINKS = [
  { label: 'Benchmarks', route: '/benchmarks' },
  { label: 'IS standards', route: '/docs' },
];

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const { user, loading, signOut } = useAuth();

  const [menu, setMenu] = useState<'tools' | 'mobile' | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  const isActive = (route: string) =>
    pathname === route || pathname.startsWith(`${route}/`);

  // Close menus when navigating
  useEffect(() => {
    setMenu(null);
  }, [pathname]);

  // Close menus when clicking outside or pressing Escape
  useEffect(() => {
    const handleClick = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) {
        setMenu(null);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };

    document.addEventListener('pointerdown', handleClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Authentication
  const handleSignOut = async () => {
    try {
      setSigningOut(true);

      await signOut();

      setMenu(null);
      navigate('/', { replace: true });

    } catch (error) {
      console.error('Sign out failed:', error);

    } finally {
      setSigningOut(false);
    }
  };

  const toggleMenu = (key: 'tools' | 'mobile') => {
    setMenu((current) => (current === key ? null : key));
  };

  const navigateTo = (route: string) => {
    setMenu(null);
    navigate(route);
  };

  // Service navigation buttons
  const services = SERVICES.map(({ name, route, Icon }) => (
    <button
      key={route}
      onClick={() => navigateTo(route)}
      className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors ${focusRing} ${
        isActive(route)
          ? 'bg-blue-50 text-blue-700'
          : 'hover:bg-slate-100'
      }`}
    >
      <Icon size={18} className="shrink-0" />

      <span className="flex-1 text-[13px] font-semibold">
        {name}
      </span>

      <ArrowUpRight size={14} className="text-slate-400" />
    </button>
  ));

  // General navigation links
  const links = LINKS.map(({ label, route }) => (
    <button
      key={route}
      onClick={() => navigateTo(route)}
      className={`border-b-2 py-2 text-[13px] font-medium transition-colors ${focusRing} ${
        isActive(route)
          ? 'border-blue-700 text-blue-700'
          : 'border-transparent text-slate-600 hover:text-slate-900'
      }`}
    >
      {label}
    </button>
  ));

  // Authentication button
  const authButton = loading ? (
    <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" />
  ) : user ? (
    <button
      onClick={handleSignOut}
      disabled={signingOut}
      className={`flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-60 ${focusRing}`}
    >
      {signingOut ? (
        <Loader2 size={15} className="animate-spin" />
      ) : (
        <LogOut size={15} />
      )}

      {signingOut ? 'Signing out...' : 'Sign out'}
    </button>
  ) : (
    <button
      onClick={() => navigate('/auth')}
      className={`rounded-lg bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 ${focusRing}`}
    >
      Sign in
    </button>
  );

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-10 px-5 md:px-10">

        {/* Logo */}
        <button
          onClick={() => navigate('/')}
          className={`flex items-center gap-2.5 ${focusRing}`}
        >
          <svg
            width="18"
            height="20"
            viewBox="0 0 18 20"
            className="fill-slate-900"
            aria-hidden="true"
          >
            <path d="M0 0h18v4h-7v12h7v4H0v-4h7V4H0z" />
          </svg>

          <span className="text-base font-bold tracking-tight text-slate-900">
            CipherLabs
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 md:flex">

          {/* Services Dropdown */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('tools')}
              aria-expanded={menu === 'tools'}
              className={`flex items-center gap-1.5 border-b-2 py-2 text-[13px] font-medium ${focusRing} ${
                SERVICES.some((s) => isActive(s.route))
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Services

              <ChevronDown
                size={14}
                className={`transition-transform ${
                  menu === 'tools' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menu === 'tools' && (
              <div className="absolute left-0 top-full mt-3 grid w-[420px] grid-cols-1 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                {services}
              </div>
            )}
          </div>

          {links}
        </nav>

        {/* Desktop Authentication */}
        <div className="ml-auto hidden md:block">
          {authButton}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => toggleMenu('mobile')}
          aria-label="Toggle navigation"
          aria-expanded={menu === 'mobile'}
          className={`ml-auto rounded-lg border border-slate-200 p-2 md:hidden ${focusRing}`}
        >
          {menu === 'mobile' ? (
            <X size={18} />
          ) : (
            <Menu size={18} />
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      {menu === 'mobile' && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">

          <div className="mb-2">
            <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Services
            </p>

            <div className="grid gap-1">
              {services}
            </div>
          </div>

          <nav className="flex flex-col items-start gap-2 border-t border-slate-100 px-3 py-3">
            {links}
          </nav>

          <div className="border-t border-slate-100 px-3 pt-3">
            {authButton}
          </div>
        </div>
      )}
    </header>
  );
};