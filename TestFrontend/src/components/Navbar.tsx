import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Box, ChevronDown, Cpu, Loader2, LogOut, Menu, ScanEye, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

/** Set to false to let signed-out visitors open the tools. */
const REQUIRE_AUTH_FOR_TOOLS = true;
/** Your /auth page reads this key to send the user back after sign-in. */
export const RETURN_TO_KEY = 'cipherlabs:returnTo';

const SERVICES = [
  { name: '2D / 3D FEM solver', route: '/fem-solver', Icon: Cpu, description: 'Finite element analysis and stress computation.' },
  { name: 'Parametric CAD and mesher', route: '/parametric-cad', Icon: Box, description: 'Geometry, boundary conditions and meshing.' },
  { name: 'IS code design', route: '/is-compliance', Icon: ShieldCheck, description: 'Structural design checked against IS codes.' },
  { name: 'Bridge and material inspection', route: '/cv-inspection', Icon: ScanEye, description: 'Crack detection from images.' },
];

const LINKS = [
  { label: 'Benchmarks', route: '/benchmarks' },
  { label: 'IS standards', route: '/docs' },
];

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';

/** I-section mark, drawn from the steel column profile. */
const Mark = () => (
  <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true" className="fill-slate-900 group-hover:fill-blue-700 transition-colors">
    <path d="M0 0h18v4h-7v12h7v4H0v-4h7V4H0z" />
  </svg>
);

const Avatar = ({ src, name }: { src?: string; name: string }) => {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-7 w-7 rounded-md object-cover" />
  ) : (
    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
};

export const Navbar: React.FC = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  const [menu, setMenu] = useState<'tools' | 'profile' | 'mobile' | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const headerRef = useRef<HTMLElement>(null);

  const meta = user?.user_metadata;
  const avatar: string | undefined = meta?.avatar_url || meta?.picture;
  const name: string = meta?.full_name || meta?.name || user?.email?.split('@')[0] || 'User';

  const toggle = (key: 'tools' | 'profile' | 'mobile') => setMenu((m) => (m === key ? null : key));
  const isActive = useCallback((route: string) => pathname === route || pathname.startsWith(`${route}/`), [pathname]);

  // Close menus on route change, outside click and Escape.
  useEffect(() => setMenu(null), [pathname]);
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(null);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const signIn = (returnTo = `${pathname}${search}${hash}`) => {
    setMenu(null);
    if (returnTo !== '/auth') sessionStorage.setItem(RETURN_TO_KEY, returnTo);
    navigate('/auth');
  };

  const openTool = (route: string) => {
    setMenu(null);
    if (REQUIRE_AUTH_FOR_TOOLS && !loading && !user) signIn(route);
    else navigate(route);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setError('');
    try {
      await signOut();
      sessionStorage.removeItem(RETURN_TO_KEY);
      setMenu(null);
      navigate('/', { replace: true });
    } catch (err) {
      console.error('Sign out failed:', err);
      setError("Couldn't sign out. Check your connection and try again.");
    } finally {
      setSigningOut(false);
    }
  };

  const toolList = SERVICES.map(({ name: title, route, Icon, description }) => (
    <button
      key={route}
      onClick={() => openTool(route)}
      aria-current={isActive(route) ? 'page' : undefined}
      className={`group flex items-start gap-3 rounded-lg p-3 text-left transition-colors ${focusRing} ${isActive(route) ? 'bg-blue-50' : 'hover:bg-slate-100'}`}
    >
      <Icon size={18} className="mt-0.5 shrink-0 text-blue-700" />
      <span className="flex-1">
        <span className="block text-[13px] font-semibold text-slate-900">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{description}</span>
      </span>
      <ArrowUpRight size={14} className="text-slate-300 group-hover:text-blue-700" />
    </button>
  ));

  const links = LINKS.map(({ label, route }) => (
    <button
      key={route}
      onClick={() => { setMenu(null); navigate(route); }}
      aria-current={isActive(route) ? 'page' : undefined}
      className={`border-b-2 py-2 text-left text-[13px] font-medium transition-colors ${focusRing} ${isActive(route) ? 'border-blue-700 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
    >
      {label}
    </button>
  ));

  const signOutButton = (
    <button
      onClick={handleSignOut}
      disabled={signingOut}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 ${focusRing}`}
    >
      {signingOut ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
      {signingOut ? 'Signing out…' : 'Sign out'}
    </button>
  );

  const identity = (
    <div className="min-w-0 px-3 py-2">
      <p className="truncate text-[13px] font-semibold text-slate-900">{name}</p>
      <p className="truncate text-xs text-slate-500">{user?.email}</p>
    </div>
  );

  const errorNote = error && <p role="alert" className="px-3 py-2 text-xs text-red-700">{error}</p>;

  const signInButton = (
    <button onClick={() => signIn()} className={`rounded-lg bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 ${focusRing}`}>
      Sign in
    </button>
  );

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-10 px-5 md:px-10">
        <button onClick={() => { setMenu(null); navigate('/'); }} className={`group flex items-center gap-2.5 rounded ${focusRing}`}>
          <Mark />
          <span className="text-base font-bold tracking-tight text-slate-900">CipherLabs</span>
        </button>

        <nav className="hidden items-center gap-7 md:flex">
          <div className="relative">
            <button
              onClick={() => toggle('tools')}
              aria-expanded={menu === 'tools'}
              className={`flex items-center gap-1.5 border-b-2 py-2 text-[13px] font-medium ${focusRing} ${SERVICES.some((s) => isActive(s.route)) ? 'border-blue-700 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
            >
              Solvers and tools
              <ChevronDown size={14} className={`transition-transform motion-reduce:transition-none ${menu === 'tools' ? 'rotate-180' : ''}`} />
            </button>
            {menu === 'tools' && (
              <div className="absolute left-0 top-full mt-3 grid w-[580px] grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                {toolList}
              </div>
            )}
          </div>
          {links}
        </nav>

        <div className="ml-auto hidden md:block">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" aria-label="Checking session" />
          ) : user ? (
            <div className="relative">
              <button
                onClick={() => toggle('profile')}
                aria-expanded={menu === 'profile'}
                aria-label="Account menu"
                className={`flex items-center gap-2 rounded-lg border border-slate-200 p-1 pr-2 hover:border-slate-400 ${focusRing}`}
              >
                <Avatar src={avatar} name={name} />
                <span className="max-w-[120px] truncate text-[13px] font-medium">{name}</span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              {menu === 'profile' && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                  {identity}
                  <div className="my-1 border-t border-slate-100" />
                  {signOutButton}
                  {errorNote}
                </div>
              )}
            </div>
          ) : (
            signInButton
          )}
        </div>

        <button
          onClick={() => toggle('mobile')}
          aria-expanded={menu === 'mobile'}
          aria-label={menu === 'mobile' ? 'Close menu' : 'Open menu'}
          className={`ml-auto rounded-lg border border-slate-200 p-2 md:hidden ${focusRing}`}
        >
          {menu === 'mobile' ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {menu === 'mobile' && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-slate-200 bg-white px-3 py-4 md:hidden">
          <div className="grid gap-1">{toolList}</div>
          <nav className="mt-3 flex flex-col items-start gap-1 border-t border-slate-100 px-3 pt-3">{links}</nav>
          <div className="mt-3 border-t border-slate-100 pt-3">
            {loading ? (
              <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            ) : user ? (
              <>
                {identity}
                {signOutButton}
                {errorNote}
              </>
            ) : (
              <div className="grid px-3">{signInButton}</div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};