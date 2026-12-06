import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, ArrowUpRight, Home, Layers, Briefcase } from 'lucide-react';
import { SUITE_MODULES } from '../data/products';

export default function SlideDrawer({ isOpen, onClose }) {
  const location = useLocation();

  // Close drawer automatically whenever route changes
  useEffect(() => {
    onClose();
  }, [location.pathname]);

  // Lock background scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 250,
          background: 'rgba(10, 10, 12, 0.45)',
          backdropFilter: 'blur(8px)',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.35s var(--ease-apple)',
        }}
      />

      {/* Right Sliding Panel */}
      <aside
        aria-hidden={!isOpen}
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          zIndex: 300,
          width: 'min(420px, 90vw)',
          background: '#ffffff',
          boxShadow: '-24px 0 60px rgba(0, 0, 0, 0.16)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.45s var(--ease-apple)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '28px 32px 36px',
          overflowY: 'auto',
        }}
      >
        <div>
          {/* Drawer Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '20px',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span className="mono-tag" style={{ color: 'var(--text-secondary)' }}>
              Navigation
            </span>
            <button
              aria-label="Close navigation menu"
              onClick={onClose}
              className="hover-float"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: '#f5f5f7',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Primary Pages */}
          <div style={{ marginTop: '28px', display: 'grid', gap: '10px' }}>
            <Link
              to="/"
              className="hover-float"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 16px',
                borderRadius: '14px',
                background: location.pathname === '/' ? '#f5f5f7' : 'transparent',
                fontFamily: 'var(--font-display)',
                fontSize: '20px',
                fontWeight: 600,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Home size={18} color="#0071e3" /> Home Page
              </span>
              <ArrowUpRight size={18} color="#6e6e73" />
            </Link>

            <Link
              to="/our-work"
              className="hover-float"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 16px',
                borderRadius: '14px',
                background: location.pathname === '/our-work' ? '#f5f5f7' : 'transparent',
                fontFamily: 'var(--font-display)',
                fontSize: '20px',
                fontWeight: 600,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Briefcase size={18} color="#0071e3" /> Our Work &amp; Research
              </span>
              <ArrowUpRight size={18} color="#6e6e73" />
            </Link>
          </div>

          {/* Products & Services Routes */}
          <div style={{ marginTop: '32px' }}>
            <div
              className="mono-tag"
              style={{
                color: 'var(--text-secondary)',
                marginBottom: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Layers size={14} /> Products &amp; Services
            </div>

            <div style={{ display: 'grid', gap: '12px' }}>
              {SUITE_MODULES.map((service) => {
                const isActive = location.pathname === service.route;
                return (
                  <Link
                    key={service.id}
                    to={service.route}
                    className="hover-float"
                    style={{
                      padding: '16px 18px',
                      borderRadius: '16px',
                      background: isActive ? '#1d1d1f' : '#f5f5f7',
                      color: isActive ? '#ffffff' : '#1d1d1f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div
                        className="mono-tag"
                        style={{
                          fontSize: '10px',
                          color: isActive ? '#2997ff' : 'var(--accent-blue)',
                        }}
                      >
                        {service.eyebrow}
                      </div>
                      <div
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '18px',
                          fontWeight: 600,
                          marginTop: '2px',
                        }}
                      >
                        {service.name}
                      </div>
                    </div>
                    <ArrowUpRight size={18} />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div
          style={{
            marginTop: '36px',
            paddingTop: '20px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '12px',
            color: 'var(--text-secondary)',
          }}
        >
          CipherLabs Engineering Systems · India
        </div>
      </aside>
    </>
  );
}