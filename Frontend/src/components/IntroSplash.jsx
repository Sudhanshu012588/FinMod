import React, { useEffect, useState } from 'react';

export default function IntroSplash() {
  const [stage, setStage] = useState(() => {
    // Plays full cinema intro on fresh tab/session load
    return sessionStorage.getItem('cipherlabs_intro_seen') ? 'done' : 'playing';
  });

  useEffect(() => {
    if (stage === 'done') return;

    const liftTimer = setTimeout(() => {
      setStage('lifting');
      sessionStorage.setItem('cipherlabs_intro_seen', 'true');
    }, 2100);

    const doneTimer = setTimeout(() => {
      setStage('done');
    }, 2850);

    return () => {
      clearTimeout(liftTimer);
      clearTimeout(doneTimer);
    };
  }, [stage]);

  if (stage === 'done') return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#050507',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transform: stage === 'lifting' ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'transform 0.75s var(--ease-curtain)',
        overflow: 'hidden',
      }}
    >
      {/* Subtle Radial Studio Spotlight */}
      <div
        style={{
          position: 'absolute',
          width: '420px',
          height: '420px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 113, 227, 0.22) 0%, transparent 70%)',
          animation: 'ambientGlow 2.2s ease-in-out infinite',
          pointerEvents: 'none',
        }}
      />

      {/* Geometric CipherLabs Emblem (Self-drawing wireframe cube/frame) */}
      <div style={{ animation: 'logoCorePulse 1.1s var(--ease-apple) forwards' }}>
        <svg width="84" height="84" viewBox="0 0 84 84" fill="none">
          <rect
            x="14"
            y="14"
            width="56"
            height="56"
            rx="14"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeDasharray="320"
            style={{ animation: 'strokeDraw 1.3s var(--ease-apple) forwards' }}
          />
          <path
            d="M42 24L58 33V51L42 60L26 51V33L42 24Z"
            stroke="#2997ff"
            strokeWidth="2.2"
            strokeDasharray="320"
            style={{ animation: 'strokeDraw 1.5s var(--ease-apple) forwards' }}
          />
          <circle cx="42" cy="42" r="4" fill="#ffffff" />
        </svg>
      </div>

      {/* Brand Wordmark Reveal */}
      <div
        style={{
          marginTop: '22px',
          fontFamily: 'var(--font-display)',
          fontSize: '26px',
          fontWeight: 700,
          color: '#ffffff',
          textTransform: 'uppercase',
          animation: 'brandTextReveal 1.2s var(--ease-apple) 0.35s both',
        }}
      >
        CipherLabs
      </div>

      <div
        className="mono-tag"
        style={{
          marginTop: '10px',
          fontSize: '11px',
          color: '#86868b',
          animation: 'brandTextReveal 1.2s var(--ease-apple) 0.55s both',
        }}
      >
        Computational Civil Engineering
      </div>
    </div>
  );
}