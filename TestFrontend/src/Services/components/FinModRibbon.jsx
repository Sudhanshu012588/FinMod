import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  MousePointer,
  Minus,
  Spline,
  Square,
  Circle,
  Compass,
  Anchor,
  SlidersHorizontal,
  ArrowDown,
  AlignJustify,
  Undo2,
  Redo2,
  Trash2,
  Save,
  Play,
  Cpu,
  PanelLeft,
  PanelRight,
  Box,
  Layers,
  Magnet,
  Crosshair,
} from 'lucide-react';

const TABS = [
  { id: 'geometry', label: 'Geometry' },
  { id: 'supports', label: 'Supports' },
  { id: 'loads', label: 'Loads' },
  { id: 'solver', label: 'Solver' },
  { id: 'post', label: 'Post-Process' },
  { id: 'visual', label: 'Visualization' },
  { id: 'export', label: 'Export' },
];

export default function FinModRibbon({
  projectName,
  setProject,
  activeTab,
  setActiveTab,
  activeTool,
  setActiveTool,
  viewMode,
  setViewMode,
  orthoMode,
  setOrthoMode,
  snapMode,
  setSnapMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearCanvas,
  onSave,
  onGenerateMesh,
  isGeneratingMesh,
  onRunSolver,
  isSolving,
  toggleLeftTree,
  toggleRightInspector,
}) {
  const renderToolButton = (id, label, Icon) => {
    const active = activeTool === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setActiveTool(id)}
        style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          minWidth: '58px',
          height: '52px',
          padding: '4px 8px',
          borderRadius: '4px',
          background: active ? 'rgba(56, 189, 248, 0.16)' : '#111215',
          border: active ? '1px solid #38bdf8' : '1px solid #2a2c32',
          color: active ? '#38bdf8' : '#d4d4d8',
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          cursor: 'pointer',
        }}
      >
        <Icon size={15} />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <header
      style={{
        background: '#18191c',
        borderBottom: '1px solid #2a2c32',
        color: '#f4f4f5',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {/* Top Application & Action Bar */}
      <div
        style={{
          height: '42px',
          padding: '0 12px',
          borderBottom: '1px solid #24262b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        {/* Left: Exit, Project Name, Undo/Redo/Clear */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link
            to="/finmod"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: '#9ca3af',
              fontSize: '11.5px',
              fontFamily: 'var(--font-mono)',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} /> Exit
          </Link>

          <span style={{ color: '#3f3f46' }}>|</span>

          <span
            className="mono-tag"
            style={{ fontSize: '11px', color: '#38bdf8', letterSpacing: '0.06em' }}
          >
            FINMOD 2D
          </span>

          <input
            type="text"
            value={projectName}
            onChange={(e) => setProject((prev) => ({ ...prev, name: e.target.value }))}
            aria-label="Project Name"
            style={{
              background: '#111215',
              border: '1px solid #2e3138',
              borderRadius: '4px',
              padding: '3px 8px',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              width: '170px',
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              style={{ ...iconBtnStyle, opacity: canUndo ? 1 : 0.4 }}
            >
              <Undo2 size={13} />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              style={{ ...iconBtnStyle, opacity: canRedo ? 1 : 0.4 }}
            >
              <Redo2 size={13} />
            </button>
            <button
              type="button"
              onClick={onClearCanvas}
              title="Clear Workspace"
              style={iconBtnStyle}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {/* Right: Save, Generate Mesh, Run 2D Solver, Panel Toggles */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={onSave}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: '4px',
              background: '#23262d',
              border: '1px solid #323640',
              color: '#e4e4e7',
              fontSize: '11.5px',
              fontFamily: 'var(--font-mono)',
              cursor: 'pointer',
            }}
          >
            <Save size={13} /> Save
          </button>

          <button
            type="button"
            onClick={onGenerateMesh}
            disabled={isGeneratingMesh || isSolving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '4px',
              background: isGeneratingMesh ? '#1e3a5f' : '#23262d',
              border: '1px solid #38bdf8',
              color: '#38bdf8',
              fontSize: '11.5px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 500,
              cursor: isGeneratingMesh || isSolving ? 'wait' : 'pointer',
            }}
          >
            <Play size={13} /> {isGeneratingMesh ? 'Meshing...' : 'Generate Mesh'}
          </button>

          <button
            type="button"
            onClick={onRunSolver}
            disabled={isSolving || isGeneratingMesh}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 13px',
              borderRadius: '4px',
              background: isSolving ? '#1e3a5f' : '#0066cc',
              border: '1px solid #0284c7',
              color: '#ffffff',
              fontSize: '11.5px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              cursor: isSolving || isGeneratingMesh ? 'wait' : 'pointer',
            }}
          >
            <Cpu size={13} /> {isSolving ? 'Solving 2D...' : 'Run 2D Solver'}
          </button>

          <span style={{ color: '#3f3f46' }}>|</span>

          <button
            type="button"
            onClick={toggleLeftTree}
            title="Toggle Project Tree"
            style={iconBtnStyle}
          >
            <PanelLeft size={14} />
          </button>
          <button
            type="button"
            onClick={toggleRightInspector}
            title="Toggle Inspector Panel"
            style={iconBtnStyle}
          >
            <PanelRight size={14} />
          </button>
        </div>
      </div>

      {/* Ribbon Workflow Tabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '0 12px',
          background: '#141518',
          borderBottom: '1px solid #24262b',
        }}
      >
        {TABS.map((tab) => {
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '6px 12px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                background: isCurrent ? '#18191c' : 'transparent',
                color: isCurrent ? '#38bdf8' : '#9ca3af',
                borderTop: isCurrent ? '2px solid #38bdf8' : '2px solid transparent',
                borderLeft: isCurrent ? '1px solid #24262b' : '1px solid transparent',
                borderRight: isCurrent ? '1px solid #24262b' : '1px solid transparent',
                marginBottom: '-1px',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Ribbon Tool Strip */}
      <div
        style={{
          minHeight: '64px',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          overflowX: 'auto',
        }}
      >
        {/* Left: Context Tools for Active Tab */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {renderToolButton('select', 'Select', MousePointer)}

          {activeTab === 'geometry' && (
            <>
              <div style={dividerStyle} />
              {renderToolButton('line', 'Line', Minus)}
              {renderToolButton('polyline', 'Polyline', Spline)}
              {renderToolButton('rectangle', 'Rectangle', Square)}
              {renderToolButton('circle', 'Circle Hole', Circle)}
              {renderToolButton('arc', '3-Pt Arc', Compass)}
            </>
          )}

          {activeTab === 'supports' && (
            <>
              <div style={dividerStyle} />
              {renderToolButton('pinned_support', 'Point Pin', Anchor)}
              {renderToolButton('roller_support', 'Line Support', SlidersHorizontal)}
            </>
          )}

          {activeTab === 'loads' && (
            <>
              <div style={dividerStyle} />
              {renderToolButton('point_load', 'Point Load', ArrowDown)}
              {renderToolButton('line_load', 'Line UDL', AlignJustify)}
            </>
          )}

          {(activeTab === 'solver' ||
            activeTab === 'post' ||
            activeTab === 'visual' ||
            activeTab === 'export') && (
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: '#9ca3af',
                paddingLeft: '8px',
              }}
            >
              Configure {activeTab.toUpperCase()} parameters in the right Inspector, then click{' '}
              <span style={{ color: '#38bdf8' }}>Generate Mesh</span> or{' '}
              <span style={{ color: '#60a5fa' }}>Run 2D Solver</span>.
            </div>
          )}
        </div>

        {/* Right: CAD Drafting Constraints & 2D/3D View Mode */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setOrthoMode((v) => !v)}
            title="Toggle Orthogonal Lock (F8)"
            style={{
              ...toggleChipStyle,
              borderColor: orthoMode ? '#38bdf8' : '#2a2c32',
              color: orthoMode ? '#38bdf8' : '#9ca3af',
              background: orthoMode ? 'rgba(56,189,248,0.12)' : '#111215',
            }}
          >
            <Crosshair size={12} /> ORTHO {orthoMode ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setSnapMode((v) => !v)}
            title="Toggle Grid & Vertex Snap (F9)"
            style={{
              ...toggleChipStyle,
              borderColor: snapMode ? '#4ade80' : '#2a2c32',
              color: snapMode ? '#4ade80' : '#9ca3af',
              background: snapMode ? 'rgba(74,222,128,0.12)' : '#111215',
            }}
          >
            <Magnet size={12} /> SNAP {snapMode ? 'ON' : 'OFF'}
          </button>

          <div style={dividerStyle} />

          <div
            style={{
              display: 'flex',
              background: '#111215',
              padding: '2px',
              borderRadius: '4px',
              border: '1px solid #2a2c32',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              style={{
                padding: '4px 9px',
                borderRadius: '3px',
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: viewMode === '2d' ? '#0066cc' : 'transparent',
                color: viewMode === '2d' ? '#ffffff' : '#9ca3af',
                cursor: 'pointer',
              }}
            >
              <Layers size={12} /> 2D CAD
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              style={{
                padding: '4px 9px',
                borderRadius: '3px',
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: viewMode === '3d' ? '#0066cc' : 'transparent',
                color: viewMode === '3d' ? '#ffffff' : '#9ca3af',
                cursor: 'pointer',
              }}
            >
              <Box size={12} /> 3D Orbit
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

const iconBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '5px 7px',
  borderRadius: '4px',
  background: '#23262d',
  border: '1px solid #323640',
  color: '#e4e4e7',
  cursor: 'pointer',
};

const dividerStyle = {
  width: '1px',
  height: '32px',
  background: '#2a2c32',
  margin: '0 2px',
};

const toggleChipStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
  padding: '5px 9px',
  borderRadius: '4px',
  border: '1px solid #2a2c32',
  fontFamily: 'var(--font-mono)',
  fontSize: '10.5px',
  cursor: 'pointer',
};