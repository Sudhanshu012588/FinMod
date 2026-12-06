import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  MousePointer2,
  Minus,
  Spline,
  Square,
  Circle,
  Compass,
  Anchor,
  ArrowDownToLine,
  MoveRight,
  Cpu,
  Box,
  Grid,
  Save,
  Undo2,
  Redo2,
  Trash,
  PanelLeft,
  PanelRight,
  Sliders,
  Eye,
  Download,
  Activity,
} from 'lucide-react';

const WORKFLOW_TABS = [
  { id: 'geometry', label: 'Geometry' },
  { id: 'supports', label: 'Supports' },
  { id: 'loads', label: 'Loads' },
  { id: 'solver', label: 'Solver' },
  { id: 'post', label: 'Post-Processing' },
  { id: 'visual', label: 'Visualization' },
  { id: 'export', label: 'Export' },
];

export default function FinModRibbon({
  projectName,
  project,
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
  toggleLeftTree,
  toggleRightInspector,
}) {
  const selectDraftTool = (tool) => {
    setViewMode('2d');
    setActiveTool(tool);
  };

  const toggleBoolFlag = (section, key) => {
    setProject((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: !prev[section][key],
      },
    }));
  };

  return (
    <header
      style={{
        background: '#18191c',
        color: '#f4f4f5',
        borderBottom: '1px solid #2a2c32',
        userSelect: 'none',
        fontFamily: 'var(--font-body)',
      }}
    >
      {/* Top Application Bar */}
      <div
        style={{
          height: '38px',
          padding: '0 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#101113',
          borderBottom: '1px solid #24262b',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              borderRadius: '4px',
              background: '#22242a',
              color: '#e4e4e7',
              fontWeight: 500,
              border: '1px solid #32353e',
            }}
          >
            <ArrowLeft size={12} /> CipherLabs
          </Link>

          <Link to="/finmod" style={{ color: '#9ca3af' }}>
            Projects
          </Link>
          <span style={{ color: '#4b5563' }}>/</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#ffffff' }}>
            {projectName}.fmd
          </span>
        </div>

        {/* Workflow Tabs */}
        <nav style={{ display: 'flex', gap: '2px', overflowX: 'auto' }}>
          {WORKFLOW_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '4px 4px 0 0',
                  fontSize: '12px',
                  fontWeight: active ? 600 : 400,
                  background: active ? '#1e2025' : 'transparent',
                  color: active ? '#38bdf8' : '#9ca3af',
                  borderBottom: active ? '2px solid #38bdf8' : '2px solid transparent',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right File & Backend Mesh Generation Trigger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            style={topIconBtnStyle(!canUndo)}
          >
            <Undo2 size={13} />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            style={topIconBtnStyle(!canRedo)}
          >
            <Redo2 size={13} />
          </button>

          <button
            onClick={onSave}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '4px',
              background: '#22242a',
              border: '1px solid #32353e',
              color: '#f4f4f5',
              fontSize: '12px',
            }}
          >
            <Save size={12} /> Save
          </button>

          <button
            onClick={onGenerateMesh}
            disabled={isGeneratingMesh}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '4px',
              background: '#0066cc',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '12px',
            }}
          >
            <Cpu size={13} /> {isGeneratingMesh ? 'Sending to Backend...' : 'Generate Mesh'}
          </button>
        </div>
      </div>

      {/* Context-Sensitive Tool Ribbon (Changes dynamically per selected tab) */}
      <div
        style={{
          minHeight: '62px',
          padding: '6px 12px',
          background: '#1e2025',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          overflowX: 'auto',
        }}
      >
        <button title="Toggle Model Tree" onClick={toggleLeftTree} style={ribbonBtnStyle(false)}>
          <PanelLeft size={15} />
          <span>Tree</span>
        </button>

        {/* TAB 1: GEOMETRY */}
        {activeTab === 'geometry' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <button
              onClick={() => setActiveTool('select')}
              style={ribbonBtnStyle(activeTool === 'select')}
            >
              <MousePointer2 size={15} />
              <span>Select</span>
            </button>
            <button
              onClick={() => selectDraftTool('line')}
              style={ribbonBtnStyle(activeTool === 'line')}
            >
              <Minus size={15} />
              <span>Line</span>
            </button>
            <button
              onClick={() => selectDraftTool('polyline')}
              style={ribbonBtnStyle(activeTool === 'polyline')}
            >
              <Spline size={15} />
              <span>Polyline</span>
            </button>
            <button
              onClick={() => selectDraftTool('rectangle')}
              style={ribbonBtnStyle(activeTool === 'rectangle')}
            >
              <Square size={15} />
              <span>Rectangle</span>
            </button>
            <button
              onClick={() => selectDraftTool('circle')}
              style={ribbonBtnStyle(activeTool === 'circle')}
            >
              <Circle size={15} />
              <span>Circle</span>
            </button>
            <button
              onClick={() => selectDraftTool('arc')}
              style={ribbonBtnStyle(activeTool === 'arc')}
            >
              <Compass size={15} />
              <span>3-Pt Arc</span>
            </button>
            <div style={dividerStyle} />
            <button onClick={onClearCanvas} style={ribbonBtnStyle(false)}>
              <Trash size={15} color="#9ca3af" />
              <span>Clear All</span>
            </button>
          </div>
        )}

        {/* TAB 2: SUPPORTS */}
        {activeTab === 'supports' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() => selectDraftTool('pinned_support')}
              style={ribbonBtnStyle(activeTool === 'pinned_support')}
            >
              <Anchor size={15} color="#c084fc" />
              <span>Point Pin (Ux,Uy)</span>
            </button>
            <button
              onClick={() => selectDraftTool('roller_support')}
              style={ribbonBtnStyle(activeTool === 'roller_support')}
            >
              <Anchor size={15} color="#4ade80" />
              <span>Line Roller (Uy)</span>
            </button>
            <div style={dividerStyle} />
            <span style={{ fontSize: '11.5px', color: '#9ca3af', fontFamily: 'var(--font-mono)' }}>
              Click node/grid for Point Pin, or pick start &amp; end points for Line Roller.
            </span>
          </div>
        )}

        {/* TAB 3: LOADS */}
        {activeTab === 'loads' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() => selectDraftTool('point_load')}
              style={ribbonBtnStyle(activeTool === 'point_load')}
            >
              <MoveRight size={15} color="#fbbf24" />
              <span>Point Load</span>
            </button>
            <button
              onClick={() => selectDraftTool('line_load')}
              style={ribbonBtnStyle(activeTool === 'line_load')}
            >
              <ArrowDownToLine size={15} color="#f87171" />
              <span>Uniform Line Load</span>
            </button>
            <div style={dividerStyle} />
            <span style={{ fontSize: '11.5px', color: '#9ca3af', fontFamily: 'var(--font-mono)' }}>
              Edit Fx/Fy, Qx/Qy, Body Acceleration (ax, ay) &amp; Pressure Loads in Inspector →
            </span>
          </div>
        )}

        {/* TAB 4: SOLVER */}
        {activeTab === 'solver' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() =>
                setProject((prev) => ({
                  ...prev,
                  solver: {
                    ...prev.solver,
                    linear_solver: prev.solver.linear_solver === 'direct' ? 'iterative' : 'direct',
                  },
                }))
              }
              style={ribbonBtnStyle(true)}
            >
              <Sliders size={15} color="#38bdf8" />
              <span>Solver: {project.solver.linear_solver.toUpperCase()}</span>
            </button>
            <button
              onClick={() =>
                setProject((prev) => ({
                  ...prev,
                  solver: {
                    ...prev.solver,
                    matrix_storage: prev.solver.matrix_storage === 'sparse' ? 'dense' : 'sparse',
                  },
                }))
              }
              style={ribbonBtnStyle(true)}
            >
              <Cpu size={15} color="#38bdf8" />
              <span>Matrix: {project.solver.matrix_storage.toUpperCase()}</span>
            </button>
            <button
              onClick={() => toggleBoolFlag('solver', 'apply_boundary_conditions')}
              style={ribbonBtnStyle(project.solver.apply_boundary_conditions)}
            >
              <Anchor size={15} />
              <span>Apply BCs: {project.solver.apply_boundary_conditions ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        )}

        {/* TAB 5: POST-PROCESSING */}
        {activeTab === 'post' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            {[
              ['calculate_nodal_displacements', 'Displacements'],
              ['calculate_element_strain', 'Strain'],
              ['calculate_element_stress', 'Stress'],
              ['calculate_support_reactions', 'Reactions'],
              ['calculate_principal_stresses', 'Principal'],
              ['calculate_von_mises_stress', 'von Mises'],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => toggleBoolFlag('post_processing', key)}
                style={ribbonBtnStyle(project.post_processing[key])}
              >
                <Activity size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {/* TAB 6: VISUALIZATION */}
        {activeTab === 'visual' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            {[
              ['show_mesh', 'Show Mesh'],
              ['show_node_ids', 'Node IDs'],
              ['show_element_ids', 'Elem IDs'],
              ['show_boundary_conditions', 'Supports'],
              ['show_load_vectors', 'Load Vectors'],
              ['show_deformed_shape', 'Deformed'],
              ['show_stress_contours', 'Stress'],
              ['show_strain_contours', 'Strain'],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => toggleBoolFlag('visualization', key)}
                style={ribbonBtnStyle(project.visualization[key])}
              >
                <Eye size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {/* TAB 7: EXPORT */}
        {activeTab === 'export' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            {[
              ['mesh', 'Mesh'],
              ['global_force_vector', 'Force Vec'],
              ['global_stiffness_matrix', 'Stiffness [K]'],
              ['displacement_vector', 'Disp [U]'],
              ['element_stress', 'Stress'],
              ['element_strain', 'Strain'],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => toggleBoolFlag('export', key)}
                style={ribbonBtnStyle(project.export[key])}
              >
                <Download size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Snaps, Ortho & 2D/3D Viewport Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            onClick={() => setSnapMode(!snapMode)}
            style={ribbonBtnStyle(snapMode)}
            title="Grid & Endpoint Snap (F9)"
          >
            <Grid size={15} />
            <span>Snap {snapMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => setOrthoMode(!orthoMode)}
            style={ribbonBtnStyle(orthoMode)}
            title="Orthogonal 0°/90° Lock (F8)"
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700 }}>
              90°
            </span>
            <span>Ortho {orthoMode ? 'ON' : 'OFF'}</span>
          </button>

          <div
            style={{
              display: 'flex',
              background: '#111215',
              padding: '2px',
              borderRadius: '4px',
              border: '1px solid #2e3138',
            }}
          >
            <button
              onClick={() => setViewMode('2d')}
              style={{
                padding: '6px 10px',
                borderRadius: '3px',
                fontSize: '11px',
                fontWeight: 600,
                background: viewMode === '2d' ? '#0066cc' : 'transparent',
                color: viewMode === '2d' ? '#fff' : '#9ca3af',
              }}
            >
              2D CAD
            </button>
            <button
              onClick={() => setViewMode('3d')}
              style={{
                padding: '6px 10px',
                borderRadius: '3px',
                fontSize: '11px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: viewMode === '3d' ? '#0066cc' : 'transparent',
                color: viewMode === '3d' ? '#fff' : '#9ca3af',
              }}
            >
              <Box size={12} /> 3D Orbit
            </button>
          </div>

          <button
            title="Toggle Properties Inspector"
            onClick={toggleRightInspector}
            style={ribbonBtnStyle(false)}
          >
            <PanelRight size={15} />
            <span>Inspector</span>
          </button>
        </div>
      </div>
    </header>
  );
}

const dividerStyle = {
  width: '1px',
  height: '30px',
  background: '#2e3138',
  margin: '0 3px',
};

function topIconBtnStyle(disabled) {
  return {
    padding: '4px 7px',
    borderRadius: '4px',
    background: '#22242a',
    border: '1px solid #32353e',
    color: disabled ? '#4b5563' : '#e4e4e7',
    opacity: disabled ? 0.5 : 1,
  };
}

function ribbonBtnStyle(isActive) {
  return {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '3px',
    minWidth: '64px',
    height: '46px',
    padding: '4px 7px',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: isActive ? 600 : 400,
    background: isActive ? 'rgba(0, 102, 204, 0.28)' : '#25272d',
    border: isActive ? '1px solid #38bdf8' : '1px solid #30333b',
    color: isActive ? '#ffffff' : '#d4d4d8',
  };
}