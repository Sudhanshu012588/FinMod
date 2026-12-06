import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { SUITE_MODULES } from '../data/products';

export default function SlidingWindow() {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slideTo = (index) => {
    const clamped = Math.max(0, Math.min(SUITE_MODULES.length - 1, index));
    setActiveIndex(clamped);
    if (trackRef.current) {
      const cardWidth = trackRef.current.children[0]?.offsetWidth || 420;
      trackRef.current.scrollTo({
        left: clamped * (cardWidth + 24),
        behavior: 'smooth',
      });
    }
  };

  return (
    <section
      id="sliding-window"
      style={{
        padding: '104px 0',
        background: 'var(--bg-secondary)',
        position: 'relative',
      }}
    >
      <div
        style={{
          maxWidth: 'var(--container-max)',
          margin: '0 auto',
          padding: '0 24px 40px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div>
          <span className="mono-tag" style={{ color: 'var(--accent-blue)' }}>
            Unified Engineering Stack
          </span>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(34px, 4.5vw, 52px)',
              fontWeight: 600,
              letterSpacing: '-0.03em',
              marginTop: '8px',
            }}
          >
            Get to know CipherLabs.
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            aria-label="Previous module"
            onClick={() => slideTo(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="hover-float"
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              display: 'grid',
              placeItems: 'center',
              opacity: activeIndex === 0 ? 0.4 : 1,
            }}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            aria-label="Next module"
            onClick={() => slideTo(activeIndex + 1)}
            disabled={activeIndex === SUITE_MODULES.length - 1}
            className="hover-float"
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              display: 'grid',
              placeItems: 'center',
              opacity: activeIndex === SUITE_MODULES.length - 1 ? 0.4 : 1,
            }}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Horizontal Sliding Window */}
      <div
        ref={trackRef}
        style={{
          display: 'flex',
          gap: '24px',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          padding: '12px max(24px, calc((100vw - var(--container-max)) / 2 + 24px)) 36px',
          scrollbarWidth: 'none',
        }}
      >
        {SUITE_MODULES.map((item, idx) => (
          <Link
            key={item.id}
            to={item.route}
            className="hover-float"
            style={{
              flex: '0 0 min(420px, 84vw)',
              scrollSnapAlign: 'start',
              background: item.theme === 'dark' ? '#141417' : '#ffffff',
              color: item.theme === 'dark' ? '#f5f5f7' : '#1d1d1f',
              borderRadius: '28px',
              padding: '36px',
              minHeight: '430px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 12px 32px rgba(0,0,0,0.06)',
            }}
          >
            <div>
              <span
                className="mono-tag"
                style={{
                  color: item.theme === 'dark' ? '#2997ff' : 'var(--accent-blue)',
                }}
              >
                0{idx + 1} · {item.eyebrow}
              </span>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '30px',
                  fontWeight: 600,
                  letterSpacing: '-0.025em',
                  marginTop: '10px',
                }}
              >
                {item.name}
              </h3>
              <p
                style={{
                  marginTop: '12px',
                  fontSize: '15px',
                  color: item.theme === 'dark' ? '#a1a1a6' : 'var(--text-secondary)',
                }}
              >
                {item.description}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '20px',
                borderTop: `1px solid ${
                  item.theme === 'dark' ? 'var(--border-dark)' : 'var(--border-subtle)'
                }`,
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 500 }}>
                Open {item.route}
              </span>
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  background: 'var(--accent-blue)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <ArrowUpRight size={17} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}