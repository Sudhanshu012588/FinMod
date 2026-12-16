import React from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
export default function Navbar({ onOpenDrawer }) {
  const navigator = useNavigate();
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        height: 'var(--nav-height)',
        background: 'rgba(255, 255, 255, 0.84)',
        backdropFilter: 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: 'saturate(180%) blur(20px)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div
        style={{
          maxWidth: 'var(--container-max)',
          margin: '0 auto',
          height: '100%',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Left: Brand Identity */}
        <Link
          to="/"
          className="hover-float"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '17px',
            letterSpacing: '-0.025em',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            padding: '6px 10px',
            borderRadius: '10px',
          }}
        >
          <span
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '3px',
              background: '#1d1d1f',
              display: 'inline-block',
            }}
          />
          CipherLabs
        </Link>
            <button onClick={()=>navigator("/auth")}
            className="px-5 py-2 text-sm font-medium border-b-2 border-transparent hover:border-b-2 hover:border-blue-500 transition-colors duration-200">
            Sign Up
          </button>
        {/* Right: Three-Line Menu Button (No top-bar service clutter) */}
        <button
          aria-label="Open navigation menu"
          onClick={onOpenDrawer}
          className="hover-float"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            padding: '8px 14px',
            borderRadius: '980px',
            background: '#f5f5f7',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <span>Menu</span>
          {/* Custom Three-Line Icon */}
          <span
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              width: '18px',
            }}
          >
            <span style={{ height: '1.75px', width: '100%', background: '#1d1d1f', borderRadius: 2 }} />
            <span style={{ height: '1.75px', width: '100%', background: '#1d1d1f', borderRadius: 2 }} />
            <span style={{ height: '1.75px', width: '100%', background: '#1d1d1f', borderRadius: 2 }} />
          </span>
        </button>
      </div>
    </header>
  );
}