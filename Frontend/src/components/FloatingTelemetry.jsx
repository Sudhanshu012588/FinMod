import React from 'react';
import { useScrollFloater } from '../hooks/useScrollFloater';

export default function FloatingTelemetry({ title, value, code, positionStyle, speed = -0.06 }) {
  const { ref, offsetY, isVisible } = useScrollFloater(speed);

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute',
        zIndex: 10,
        padding: '14px 18px',
        borderRadius: '16px',
        background: 'var(--glass-dark)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid var(--border-dark)',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.35)',
        color: '#f5f5f7',
        minWidth: '190px',
        transform: `translate3d(0, ${offsetY}px, 0) scale(${isVisible ? 1 : 0.94})`,
        opacity: isVisible ? 1 : 0,
        transition: 'opacity 0.7s var(--ease-apple), scale 0.7s var(--ease-apple)',
        pointerEvents: 'none',
        ...positionStyle,
      }}
    >
      <div className="mono-tag" style={{ color: '#98989d', fontSize: '10px', marginBottom: '4px' }}>
        {code}
      </div>
      <div style={{ fontSize: '12px', color: '#d2d2d7' }}>{title}</div>
      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '20px',
          fontWeight: 600,
          letterSpacing: '-0.02em',
          marginTop: '2px',
          color: '#ffffff',
        }}
      >
        {value}
      </div>
    </div>
  );
}