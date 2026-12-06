import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SUITE_MODULES } from '../data/products';

export default function OurWorkPage() {
  return (
    <div style={{ maxWidth: 'var(--container-max)', margin: '0 auto', padding: '80px 24px 104px' }}>
      <span className="mono-tag" style={{ color: 'var(--accent-blue)' }}>
        Our Work &amp; Engineering Benchmarks
      </span>
      <h1
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(38px, 5vw, 60px)',
          fontWeight: 600,
          letterSpacing: '-0.035em',
          marginTop: '12px',
          maxWidth: '780px',
        }}
      >
        Computational tools validated against physical civil engineering standards.
      </h1>

      <div
        style={{
          marginTop: '56px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
        }}
      >
        {SUITE_MODULES.map((mod) => (
          <Link
            key={mod.id}
            to={mod.route}
            className="hover-float"
            style={{
              background: 'var(--bg-secondary)',
              borderRadius: '24px',
              padding: '32px',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: '280px',
            }}
          >
            <div>
              <span className="mono-tag" style={{ color: 'var(--accent-blue)' }}>
                {mod.eyebrow}
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '28px',
                  fontWeight: 600,
                  marginTop: '8px',
                }}
              >
                {mod.name}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '10px' }}>
                {mod.tagline}
              </p>
            </div>

            <div
              style={{
                marginTop: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 500,
                fontSize: '14px',
              }}
            >
              <span>Inspect module</span>
              <ArrowUpRight size={18} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}