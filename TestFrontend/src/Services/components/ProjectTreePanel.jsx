import React from 'react';
import { Folder, FileCode2, CircleDot, Anchor, Zap } from 'lucide-react';

export default function ProjectTreePanel({ project, historyList, onSwitchProject }) {
  const nodesCount = project.geometry?.nodes?.length || 0;
  const shapesCount = project.geometry?.shapes?.length || 0;
  const supportsCount = project.boundary_conditions?.length || 0;
  const pointLoadsCount = project.loads?.point_loads?.length || 0;
  const lineLoadsCount = project.loads?.line_loads?.length || 0;

  return (
    <aside
      style={{
        width: '240px',
        background: '#18191c',
        color: '#d4d4d8',
        borderRight: '1px solid #2a2c32',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflowY: 'auto',
        fontFamily: 'var(--font-body)',
        fontSize: '12px',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      <div style={{ padding: '14px' }}>
        <div
          className="mono-tag"
          style={{
            fontSize: '10px',
            color: '#9ca3af',
            paddingBottom: '8px',
            borderBottom: '1px solid #24262b',
          }}
        >
          PROJECT MANAGER
        </div>

        {/* Active Model Tree */}
        <div style={{ marginTop: '12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              fontSize: '12px',
              color: '#ffffff',
            }}
          >
            <Folder size={14} color="#38bdf8" /> {project.name}
          </div>

          <div
            style={{
              paddingLeft: '14px',
              marginTop: '10px',
              display: 'grid',
              gap: '7px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a1a1aa' }}>
              <CircleDot size={12} color="#4ade80" />
              Nodes ({nodesCount})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a1a1aa' }}>
              <FileCode2 size={12} color="#38bdf8" />
              Entities ({shapesCount})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a1a1aa' }}>
              <Anchor size={12} color="#c084fc" />
              Supports ({supportsCount})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a1a1aa' }}>
              <Zap size={12} color="#fbbf24" />
              Point Loads ({pointLoadsCount})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a1a1aa' }}>
              <Zap size={12} color="#f87171" />
              Line Loads ({lineLoadsCount})
            </div>
          </div>
        </div>

        {/* Saved Project History Switcher */}
        <div
          className="mono-tag"
          style={{
            fontSize: '10px',
            color: '#9ca3af',
            marginTop: '24px',
            paddingBottom: '8px',
            borderBottom: '1px solid #24262b',
          }}
        >
          SAVED HISTORY
        </div>

        <div style={{ marginTop: '10px', display: 'grid', gap: '4px' }}>
          {historyList.length === 0 ? (
            <div style={{ color: '#6b7280', fontSize: '11px', padding: '4px 0' }}>
              No saved files yet
            </div>
          ) : (
            historyList.map((item) => {
              const isCurrent = item.id === project.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSwitchProject(item.id)}
                  style={{
                    textAlign: 'left',
                    padding: '6px 8px',
                    borderRadius: '4px',
                    background: isCurrent ? 'rgba(0, 102, 204, 0.28)' : 'transparent',
                    border: isCurrent ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid transparent',
                    color: isCurrent ? '#ffffff' : '#9ca3af',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.name}.fmd
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Technical Properties Box */}
      <div
        style={{
          padding: '12px 14px',
          borderTop: '1px solid #24262b',
          background: '#111215',
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          color: '#9ca3af',
          display: 'grid',
          gap: '3px',
        }}
      >
        <div style={{ fontWeight: 600, color: '#e4e4e7', marginBottom: '2px' }}>ENVIRONMENT</div>
        <div>Units: SI (m, N, Pa)</div>
        <div>
          Solver: {project.solver.linear_solver} / {project.solver.matrix_storage}
        </div>
        <div>Input: Mouse / Stylus / Tab</div>
      </div>
    </aside>
  );
}