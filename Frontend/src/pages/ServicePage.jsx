import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Cpu, Terminal } from 'lucide-react';
import { SUITE_MODULES } from '../data/products';

export default function ServicePage() {
  const { slug } = useParams();
  const service = SUITE_MODULES.find((item) => item.slug === slug);

  if (!service) {
    return (
      <div style={{ padding: '120px 24px', textAlign: 'center', minHeight: '70vh' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px' }}>Service Not Found</h1>
        <Link to="/" className="btn-pill btn-primary hover-float" style={{ marginTop: '24px' }}>
          Return Home
        </Link>
      </div>
    );
  }

  const isDark = service.theme === 'dark';

  return (
    <div style={{ minHeight: '85vh', background: 'var(--bg-primary)' }}>
      {/* Dedicated Service Hero Banner */}
      <section
        style={{
          background: isDark ? 'var(--bg-obsidian)' : 'var(--bg-secondary)',
          color: isDark ? 'var(--text-inverse)' : 'var(--text-primary)',
          padding: '72px 24px 88px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ maxWidth: 'var(--container-max)', margin: '0 auto' }}>
          <Link
            to="/"
            className="hover-float"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              padding: '8px 16px',
              borderRadius: '980px',
              background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
              marginBottom: '32px',
            }}
          >
            <ArrowLeft size={16} /> Back to CipherLabs Overview
          </Link>

          <span
            className="mono-tag"
            style={{
              display: 'block',
              color: isDark ? '#2997ff' : 'var(--accent-blue)',
            }}
          >
            {service.eyebrow} · {service.route}
          </span>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(44px, 6vw, 72px)',
              fontWeight: 600,
              letterSpacing: '-0.035em',
              marginTop: '10px',
            }}
          >
            {service.name}
          </h1>

          <p
            style={{
              fontSize: 'clamp(19px, 2.2vw, 24px)',
              color: isDark ? '#d2d2d7' : 'var(--text-secondary)',
              maxWidth: '720px',
              marginTop: '16px',
            }}
          >
            {service.tagline}
          </p>

          {/* Key Telemetry Metrics */}
          <div
            style={{
              marginTop: '44px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
            }}
          >
            {service.metrics.map((metric) => (
              <div
                key={metric.label}
                className="hover-float"
                style={{
                  padding: '22px',
                  borderRadius: '18px',
                  background: isDark ? '#141417' : '#ffffff',
                  border: `1px solid ${isDark ? 'var(--border-dark)' : 'var(--border-subtle)'}`,
                }}
              >
                <div
                  className="mono-tag"
                  style={{
                    fontSize: '11px',
                    color: isDark ? '#98989d' : 'var(--text-secondary)',
                  }}
                >
                  {metric.label}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '24px',
                    fontWeight: 600,
                    marginTop: '6px',
                  }}
                >
                  {metric.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture & Capabilities Section */}
      <section style={{ maxWidth: 'var(--container-max)', margin: '0 auto', padding: '72px 24px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '40px',
            alignItems: 'start',
          }}
        >
          <div>
            <span className="mono-tag" style={{ color: 'var(--accent-blue)' }}>
              Engineering Overview
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '32px',
                fontWeight: 600,
                letterSpacing: '-0.025em',
                marginTop: '10px',
              }}
            >
              Built for deterministic field &amp; design execution.
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '16px', fontSize: '16px' }}>
              {service.description}
            </p>

            <div
              className="hover-float"
              style={{
                marginTop: '28px',
                padding: '20px',
                borderRadius: '16px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                <Terminal size={16} color="#0071e3" /> Computational Stack
              </div>
              <div className="mono-tag" style={{ marginTop: '8px', color: 'var(--text-secondary)' }}>
                {service.architecture}
              </div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--bg-secondary)',
              borderRadius: '24px',
              padding: '32px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                marginBottom: '20px',
              }}
            >
              <Cpu size={18} color="#0071e3" /> Core Capabilities
            </div>

            <div style={{ display: 'grid', gap: '16px' }}>
              {service.highlights.map((item) => (
                <div key={item} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <CheckCircle2 size={18} color="#0071e3" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span style={{ fontSize: '15px' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}