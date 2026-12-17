import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, ArrowRight, Clock, Layers, Cpu } from 'lucide-react';
import { createDefaultFinModProject } from '../data/finmodSchema';

const STORAGE_KEY = 'cipherlabs_finmod_projects_v2';

export default function FinModHubPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [projectName, setProjectName] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      setProjects(saved);
    } catch {
      setProjects([]);
    }
  }, []);

  const handleCreateProject = (e) => {
    e.preventDefault();
    const cleanName = projectName.trim() || `Structure_${projects.length + 1}`;
    const newProj = createDefaultFinModProject(cleanName);

    const updated = [newProj, ...projects];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setProjects(updated);
    navigate(`/finmod/workspace/${newProj.id}`);
  };

  const handleDeleteProject = (id, e) => {
    e.stopPropagation();
    const updated = projects.filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setProjects(updated);
  };

  return (
    <div style={{ minHeight: '88vh', background: 'var(--bg-secondary)', padding: '48px 24px 96px' }}>
      <div style={{ maxWidth: 'var(--container-max)', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '36px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <Link
            to="/"
            className="hover-float"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '6px',
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            <ArrowLeft size={15} /> Back to CipherLabs
          </Link>

          <span className="mono-tag" style={{ color: 'var(--text-secondary)' }}>
            FinMod Studio · 2D/3D Finite Element Workstation
          </span>
        </div>

        <div style={{ marginBottom: '40px' }}>
          <span className="mono-tag" style={{ color: 'var(--accent-blue)' }}>
            Computational Structural Modeling
          </span>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(34px, 4.5vw, 50px)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              marginTop: '6px',
            }}
          >
            FinMod Project Manager
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '16px', marginTop: '6px' }}>
            Create a blank CAD/FEM workspace or reopen a saved structural model from your history.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* New Project Card */}
          <form
            onSubmit={handleCreateProject}
            style={{
              background: '#141518',
              color: '#f4f4f5',
              borderRadius: '8px',
              padding: '32px',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8' }}>
              <Cpu size={16} />
              <span className="mono-tag">New Workspace</span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '24px',
                fontWeight: 600,
                marginTop: '10px',
              }}
            >
              Initialize Blank Drawing
            </h2>

            <p style={{ color: '#8e929b', fontSize: '13px', marginTop: '6px' }}>
              Opens an unobstructed Cartesian CAD canvas ready for lines, polylines, rectangles,
              circles, arcs, boundary supports, and load vectors.
            </p>

            <div style={{ marginTop: '22px' }}>
              <label
                htmlFor="proj-name"
                style={{ display: 'block', fontSize: '12px', color: '#a1a1aa', marginBottom: '6px' }}
              >
                Project File Name
              </label>
              <input
                id="proj-name"
                type="text"
                placeholder="e.g., Portal_Frame_01"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '6px',
                  background: '#1e2025',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            <button
              type="submit"
              className="hover-float"
              style={{
                width: '100%',
                marginTop: '24px',
                padding: '12px 18px',
                borderRadius: '6px',
                background: '#0066cc',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <Plus size={17} /> Open CAD &amp; FEM Studio
            </button>
          </form>

          {/* Saved History Card */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '32px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={16} color="#0066cc" />
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '20px',
                    fontWeight: 600,
                  }}
                >
                  Recent Projects
                </h2>
              </div>
              <span className="mono-tag" style={{ color: 'var(--text-secondary)' }}>
                {projects.length} Files
              </span>
            </div>

            {projects.length === 0 ? (
              <div
                style={{
                  marginTop: '20px',
                  padding: '32px 16px',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  fontSize: '13px',
                }}
              >
                <Layers size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                No saved projects yet. Enter a name on the left to start a blank drawing.
              </div>
            ) : (
              <div style={{ marginTop: '18px', display: 'grid', gap: '10px' }}>
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    onClick={() => navigate(`/finmod/workspace/${proj.id}`)}
                    className="hover-float"
                    style={{
                      padding: '14px 16px',
                      borderRadius: '6px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600,
                          fontSize: '14px',
                          color: '#111214',
                        }}
                      >
                        {proj.name}.fmd
                      </div>
                      <div
                        className="mono-tag"
                        style={{
                          fontSize: '10px',
                          color: 'var(--text-secondary)',
                          marginTop: '4px',
                        }}
                      >
                        {proj.geometry?.shapes?.length || 0} Entities ·{' '}
                        {proj.boundary_conditions?.length || 0} Supports ·{' '}
                        {new Date(proj.updatedAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        aria-label="Delete project"
                        onClick={(e) => handleDeleteProject(proj.id, e)}
                        style={{ padding: '6px', color: '#5a5d65' }}
                      >
                        <Trash2 size={15} />
                      </button>
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '4px',
                          background: '#111214',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <ArrowRight size={14} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}