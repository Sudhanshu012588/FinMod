import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer
      style={{
        background: 'var(--bg-secondary)',
        color: 'var(--text-secondary)',
        fontSize: '12px',
        borderTop: '1px solid var(--border-subtle)',
      }}
    >
      <div style={{ maxWidth: 'var(--container-max)', margin: '0 auto', padding: '36px 24px 48px' }}>
        <div
          style={{
            paddingBottom: '24px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'grid',
            gap: '10px',
            lineHeight: 1.55,
          }}
        >
          <p>
            1. FinMod linear-static and eigenvalue solvers are benchmarked against Indian Standard
            rolled steel profiles (IS 808:1989) under limit state provisions of IS 800:2007.
          </p>
          <p>
            2. GranuloVision optical sieve curves utilize a calibrated 43 mm DICT_4X4_50 fiducial
            marker within the capture plane for dimensional scaling under IS 2386 (Part I).
          </p>
        </div>

        <div
          style={{
            padding: '32px 0',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '24px',
          }}
        >
          <div>
            <h4 style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '10px' }}>
              Products &amp; Services
            </h4>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '8px' }}>
              <li><Link to="/services/finmod">FinMod 3D FEM</Link></li>
              <li><Link to="/services/drcs">DRCS Parametric CAD</Link></li>
              <li><Link to="/services/granulovision">GranuloVision CV</Link></li>
              <li><Link to="/services/mixlab">MixLab Volumetric</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '10px' }}>
              Design Codes
            </h4>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '8px' }}>
              <li>IS 800:2007 Steel</li>
              <li>IS 808 Rolled Sections</li>
              <li>IS 2386 Aggregates</li>
              <li>IS 10262 Concrete</li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '10px' }}>
              Explore
            </h4>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '8px' }}>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/our-work">Our Work</Link></li>
            </ul>
          </div>
        </div>

        <div
          style={{
            paddingTop: '20px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <span>Copyright © {new Date().getFullYear()} CipherLabs Engineering Systems. All rights reserved.</span>
          <span>India · Built for Civil &amp; Structural Precision</span>
        </div>
      </div>
    </footer>
  );
}