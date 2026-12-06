import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Compass, Cpu, ShieldCheck } from 'lucide-react';

export default function BrandHero() {
  return (
    <section
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        minHeight: '90vh',
        padding: '84px 24px 96px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div style={{ maxWidth: 'var(--container-max)', margin: '0 auto', width: '100%' }}>
        <span className="mono-tag" style={{ color: 'var(--accent-blue)', display: 'block' }}>
          What is CipherLabs
        </span>

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(40px, 6.2vw, 76px)',
            fontWeight: 600,
            lineHeight: 1.05,
            letterSpacing: '-0.035em',
            marginTop: '16px',
            maxWidth: '940px',
          }}
        >
          Precision software built for the physics of civil engineering.
        </h1>

        <p
          style={{
            fontSize: 'clamp(18px, 2.1vw, 23px)',
            color: 'var(--text-secondary)',
            maxWidth: '720px',
            marginTop: '24px',
            lineHeight: 1.5,
            fontWeight: 400,
          }}
        >
          CipherLabs is an engineering software laboratory replacing legacy desktop bottlenecks and
          fragile spreadsheets with browser-native finite element solvers, parametric CAD, and
          computer-vision material testing—calibrated natively to Indian Standard codes.
        </p>

        {/* Primary Action Buttons (With hover-float levitation) */}
        <div
          style={{
            marginTop: '36px',
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <a href="#finmod-showcase" className="btn-pill btn-dark hover-float">
            Explore Our Products <ArrowDown size={16} />
          </a>
          <Link to="/our-work" className="btn-pill btn-outline-light hover-float">
            See Our Work &amp; Benchmarks <ArrowRight size={16} />
          </Link>
        </div>

        {/* Three Engineering Pillars (Floating Cards) */}
        <div
          style={{
            marginTop: '68px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '20px',
          }}
        >
          {[
            {
              icon: <Cpu size={20} color="#0071e3" />,
              code: '01 · SOLVERS',
              title: 'Deterministic Mechanics',
              text: 'Compiled Julia and C3D4 finite element kernels delivering sub-second structural stress responses.',
            },
            {
              icon: <ShieldCheck size={20} color="#0071e3" />,
              code: '02 · COMPLIANCE',
              title: 'Indian Standard Native',
              text: 'Built from the ground up around IS 800, IS 808, IS 456, IS 2386, and IS 10262 specifications.',
            },
            {
              icon: <Compass size={20} color="#0071e3" />,
              code: '03 · WORKFLOW',
              title: 'Zero-Install Precision',
              text: 'Hardware-accelerated 3D viewports and parametric drafting accessible directly from any browser.',
            },
          ].map((pillar) => (
            <div
              key={pillar.code}
              className="hover-float"
              style={{
                background: 'var(--bg-secondary)',
                borderRadius: '22px',
                padding: '28px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {pillar.icon}
                <span className="mono-tag" style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                  {pillar.code}
                </span>
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '20px',
                  fontWeight: 600,
                  marginTop: '16px',
                  letterSpacing: '-0.02em',
                }}
              >
                {pillar.title}
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                {pillar.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}