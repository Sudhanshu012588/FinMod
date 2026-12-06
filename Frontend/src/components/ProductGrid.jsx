import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SUITE_MODULES } from '../data/products';

export default function ProductGrid() {
  const secondaryModules = SUITE_MODULES.filter((m) => m.id !== 'finmod');

  return (
    <section
      id="suite"
      style={{
        padding: '20px',
        background: 'var(--bg-primary)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '20px',
      }}
    >
      {secondaryModules.map((mod) => {
        const isDark = mod.theme === 'dark';
        return (
          <article
            key={mod.id}
            className="hover-float"
            style={{
              background: isDark ? 'var(--bg-obsidian)' : 'var(--bg-secondary)',
              color: isDark ? 'var(--text-inverse)' : 'var(--text-primary)',
              borderRadius: '24px',
              padding: '56px 36px 44px',
              minHeight: '520px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textAlign: 'center',
            }}
          >
            <div>
              <span
                className="mono-tag"
                style={{
                  color: isDark ? '#2997ff' : 'var(--accent-blue)',
                  display: 'block',
                  marginBottom: '8px',
                }}
              >
                {mod.eyebrow}
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(32px, 3.5vw, 44px)',
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                }}
              >
                {mod.name}
              </h2>
              <p
                style={{
                  fontSize: '18px',
                  color: isDark ? '#d2d2d7' : 'var(--text-secondary)',
                  maxWidth: '420px',
                  margin: '10px auto 24px',
                }}
              >
                {mod.tagline}
              </p>

              <Link
                to={mod.route}
                className={`btn-pill hover-float ${isDark ? 'btn-outline-dark' : 'btn-outline-light'}`}
              >
                Launch {mod.name} <ArrowUpRight size={16} />
              </Link>
            </div>

            <div
              style={{
                marginTop: '48px',
                padding: '20px',
                borderRadius: '18px',
                background: isDark ? 'rgba(255,255,255,0.05)' : '#ffffff',
                border: `1px solid ${isDark ? 'var(--border-dark)' : 'var(--border-subtle)'}`,
                display: 'flex',
                justifyContent: 'space-around',
                gap: '12px',
              }}
            >
              {mod.metrics.slice(0, 2).map((metric) => (
                <div key={metric.label}>
                  <div
                    className="mono-tag"
                    style={{
                      fontSize: '10px',
                      color: isDark ? '#98989d' : 'var(--text-secondary)',
                    }}
                  >
                    {metric.label}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 600,
                      fontSize: '16px',
                      marginTop: '4px',
                    }}
                  >
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          </article>
        );
      })}
    </section>
  );
}