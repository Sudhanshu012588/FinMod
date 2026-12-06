import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, Activity } from 'lucide-react';
import FloatingTelemetry from './FloatingTelemetry';

export default function FinModShowcase() {
  const [loadFactor, setLoadFactor] = useState(1.5);
  const peakStress = (165.6 * loadFactor).toFixed(1);
  const deflection = (2.8 * loadFactor).toFixed(2);

  return (
    <section
      id="finmod-showcase"
      style={{
        background: 'var(--bg-obsidian)',
        color: 'var(--text-inverse)',
        minHeight: '92vh',
        padding: '96px 24px',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(circle at center, black 45%, transparent 85%)',
        }}
      />

      <div style={{ textAlign: 'center', maxWidth: '820px', position: 'relative', zIndex: 2 }}>
        <span className="mono-tag" style={{ color: '#2997ff', display: 'block', marginBottom: '12px' }}>
          Flagship Product · 01
        </span>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(42px, 6vw, 72px)',
            fontWeight: 600,
            lineHeight: 1.04,
            letterSpacing: '-0.035em',
          }}
        >
          FinMod
        </h2>
        <p
          style={{
            fontSize: 'clamp(18px, 2.3vw, 25px)',
            color: '#d2d2d7',
            marginTop: '14px',
            letterSpacing: '-0.015em',
          }}
        >
          3D Finite Element Modeling. Calibrated to IS 800 &amp; IS 808.
        </p>

        <div
          style={{
            marginTop: '28px',
            display: 'flex',
            gap: '16px',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Link to="/services/finmod" className="btn-pill btn-primary hover-float">
            Open FinMod Page <ArrowRight size={16} />
          </Link>
          <a href="#sliding-window" className="btn-pill btn-outline-dark hover-float">
            Browse All Services
          </a>
        </div>
      </div>

      {/* Interactive Viewport + Scroll Floaters */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '980px', marginTop: '56px' }}>
        <FloatingTelemetry
          code="IS 800:2007 CL. 6.2"
          title="Max von Mises Stress"
          value={`${peakStress} MPa`}
          speed={-0.09}
          positionStyle={{ top: '-24px', left: '-12px' }}
        />

        <FloatingTelemetry
          code="FERRITE / C3D4 MESH"
          title="Lateral Tip Deflection"
          value={`${deflection} mm`}
          speed={0.08}
          positionStyle={{ bottom: '28px', right: '-12px' }}
        />

        <div
          style={{
            background: '#121215',
            borderRadius: '24px',
            border: '1px solid var(--border-dark)',
            boxShadow: '0 40px 90px rgba(0, 0, 0, 0.65)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--border-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#18181c',
            }}
          >
            <div style={{ display: 'flex', gap: '8px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3a3a3f' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3a3a3f' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3a3a3f' }} />
            </div>
            <span className="mono-tag" style={{ color: '#98989d', fontSize: '11px' }}>
              ISMB 400 — CANTILEVER COLUMN · E = 200 GPa · ν = 0.3
            </span>
            <Layers size={15} color="#98989d" />
          </div>

          <div
            style={{
              padding: '36px 28px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '32px',
              alignItems: 'center',
            }}
          >
            <svg viewBox="0 0 360 220" style={{ width: '100%', height: 'auto' }}>
              <defs>
                <linearGradient id="stressGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ff3b30" />
                  <stop offset="42%" stopColor="#ffcc00" />
                  <stop offset="78%" stopColor="#34c759" />
                  <stop offset="100%" stopColor="#0071e3" />
                </linearGradient>
              </defs>
              <rect x="36" y="182" width="110" height="10" rx="2" fill="#3a3a3f" />
              <polygon
                points={`68,182 114,182 ${114 + loadFactor * 14},34 ${68 + loadFactor * 14},34`}
                fill="url(#stressGrad)"
                opacity="0.92"
              />
              <g stroke="rgba(10,10,12,0.55)" strokeWidth="1">
                <line x1="68" y1="182" x2={114 + loadFactor * 7} y2="108" />
                <line x1="114" y1="182" x2={68 + loadFactor * 7} y2="108" />
                <line x1={68 + loadFactor * 7} y1="108" x2={114 + loadFactor * 14} y2="34" />
                <line x1={114 + loadFactor * 7} y1="108" x2={68 + loadFactor * 14} y2="34" />
                <line x1={68 + loadFactor * 7} y1="108" x2={114 + loadFactor * 7} y2="108" />
              </g>
              <line
                x1={124 + loadFactor * 14}
                y1="42"
                x2={174 + loadFactor * 14}
                y2="42"
                stroke="#2997ff"
                strokeWidth="2.5"
              />
              <text
                x={182 + loadFactor * 14}
                y="46"
                fill="#2997ff"
                fontSize="11"
                fontFamily="IBM Plex Mono"
              >
                P = {(120 * loadFactor).toFixed(0)} kN
              </text>
            </svg>

            <div style={{ textAlign: 'left' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#2997ff',
                  fontSize: '13px',
                  fontWeight: 500,
                }}
              >
                <Activity size={16} /> Live Limit State Simulation
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '24px',
                  fontWeight: 600,
                  marginTop: '8px',
                  letterSpacing: '-0.02em',
                }}
              >
                Interactive Nodal Response
              </h3>
              <p style={{ color: '#98989d', fontSize: '14px', marginTop: '8px' }}>
                Adjust the partial safety load factor (γ<sub>f</sub>) to inspect real-time stress
                redistribution across the web-flange junction.
              </p>

              <div style={{ marginTop: '24px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '8px',
                  }}
                >
                  <span style={{ color: '#d2d2d7' }}>Factored Load Multiplier</span>
                  <span className="mono-tag" style={{ color: '#ffffff' }}>
                    {loadFactor.toFixed(2)}× DL+LL
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.2"
                  step="0.05"
                  value={loadFactor}
                  onChange={(e) => setLoadFactor(parseFloat(e.target.value))}
                  style={{ width: '100%', accentColor: '#0071e3', cursor: 'pointer' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}