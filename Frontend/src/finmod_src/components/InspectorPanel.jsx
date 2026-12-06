import React, { useState } from 'react';
import { Trash2, Plus, Code2, Copy, Check } from 'lucide-react';
import { buildBackendPayload } from '../data/finmodSchema';

export default function InspectorPanel({ project, setProject, activeTab, generatedMesh }) {
  const [copiedJson, setCopiedJson] = useState(false);

  const toggleFlag = (section, key) => {
    setProject((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: !prev[section][key],
      },
    }));
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(buildBackendPayload(project), null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const updatePointLoad = (id, field, val) => {
    setProject((prev) => ({
      ...prev,
      loads: {
        ...prev.loads,
        point_loads: prev.loads.point_loads.map((pl) =>
          pl.id === id
            ? field === 'maximum_snap_distance'
              ? { ...pl, maximum_snap_distance: parseFloat(val) || 0 }
              : { ...pl, force: { ...pl.force, [field]: parseFloat(val) || 0 } }
            : pl
        ),
      },
    }));
  };

  const updateLineLoad = (id, field, val) => {
    setProject((prev) => ({
      ...prev,
      loads: {
        ...prev.loads,
        line_loads: prev.loads.line_loads.map((ll) =>
          ll.id === id
            ? field === 'thickness_already_included'
              ? { ...ll, thickness_already_included: Boolean(val) }
              : { ...ll, [field]: parseFloat(val) || 0 }
            : ll
        ),
      },
    }));
  };

  const addNodalLoad = () => {
    setProject((prev) => ({
      ...prev,
      loads: {
        ...prev.loads,
        nodal_loads: [
          ...prev.loads.nodal_loads,
          { id: prev.loads.nodal_loads.length + 1, node_id: 1, fx: 0.0, fy: -500.0 },
        ],
      },
    }));
  };

  const addPressureLoad = () => {
    setProject((prev) => ({
      ...prev,
      loads: {
        ...prev.loads,
        pressure_loads: [
          ...prev.loads.pressure_loads,
          {
            id: prev.loads.pressure_loads.length + 1,
            selection: { start: [0.0, 0.0], end: [1.0, 0.0], tolerance: 1e-7 },
            pressure: -1000.0,
            units: 'Pa',
          },
        ],
      },
    }));
  };

  const deleteShape = (shapeId) => {
    setProject((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        shapes: prev.geometry.shapes.filter((s) => s.id !== shapeId),
      },
    }));
  };

  const deleteSupport = (bcId) => {
    setProject((prev) => ({
      ...prev,
      boundary_conditions: prev.boundary_conditions.filter((b) => b.id !== bcId),
    }));
  };

  const toggleExportFormat = (fmt) => {
    setProject((prev) => {
      const exists = prev.export.format.includes(fmt);
      const nextFormats = exists
        ? prev.export.format.filter((f) => f !== fmt)
        : [...prev.export.format, fmt];
      return {
        ...prev,
        export: { ...prev.export, format: nextFormats },
      };
    });
  };

  return (
    <aside
      style={{
        width: '320px',
        background: '#18191c',
        color: '#e4e4e7',
        borderLeft: '1px solid #2a2c32',
        padding: '14px',
        overflowY: 'auto',
        fontFamily: 'var(--font-body)',
        fontSize: '12px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Active Tab Header */}
      <div
        style={{
          paddingBottom: '8px',
          borderBottom: '1px solid #2a2c32',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span className="mono-tag" style={{ color: '#38bdf8', fontSize: '11px' }}>
          {activeTab.toUpperCase()} INSPECTOR
        </span>
        <span className="mono-tag" style={{ color: '#71717a', fontSize: '10px' }}>
          BACKEND SCHEMA
        </span>
      </div>

      {/* 1. GEOMETRY TAB */}
      {activeTab === 'geometry' && (
        <div style={{ display: 'grid', gap: '12px' }}>
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Drawn Entities ({project.geometry.shapes.length})</span>
            </div>
            {project.geometry.shapes.length === 0 ? (
              <div style={{ color: '#71717a', fontSize: '11.5px' }}>
                No shapes drawn yet. Use Line, Polyline, Rectangle, Circle, or 3-Pt Arc on the canvas.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '6px' }}>
                {project.geometry.shapes.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 8px',
                      background: '#111215',
                      borderRadius: '4px',
                      border: '1px solid #26282e',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                    }}
                  >
                    <span>
                      #{s.id} · {s.type.toUpperCase()} {s.closed ? '[CLOSED]' : '[OPEN]'}
                    </span>
                    <button onClick={() => deleteShape(s.id)} style={{ color: '#71717a' }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Nodes ({project.geometry.nodes.length})</span>
            </div>
            <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'grid', gap: '4px' }}>
              {project.geometry.nodes.map((n) => (
                <div
                  key={n.id}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    color: '#a1a1aa',
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '3px 6px',
                    background: '#111215',
                    borderRadius: '3px',
                  }}
                >
                  <span>N{n.id}</span>
                  <span>
                    ({n.x.toFixed(3)}, {n.y.toFixed(3)})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. SUPPORTS TAB */}
      {activeTab === 'supports' && (
        <div style={{ display: 'grid', gap: '10px' }}>
          <div style={sectionHeaderStyle}>
            <span>Boundary Conditions ({project.boundary_conditions.length})</span>
          </div>

          {project.boundary_conditions.length === 0 ? (
            <div style={{ color: '#71717a', fontSize: '11.5px' }}>
              Select Point Pin or Line Roller in the ribbon and click on the CAD grid to assign supports.
            </div>
          ) : (
            project.boundary_conditions.map((bc) => (
              <div key={bc.id} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#c084fc' }}>
                    BC #{bc.id} · {bc.support_type}
                  </span>
                  <button onClick={() => deleteSupport(bc.id)} style={{ color: '#71717a' }}>
                    <Trash2 size={13} />
                  </button>
                </div>

                {bc.type === 'point_support' ? (
                  <div style={monoDetailStyle}>
                    location: [{bc.location[0]}, {bc.location[1]}]
                    <br />
                    prescribed: ux={bc.prescribed_displacement.ux}, uy={bc.prescribed_displacement.uy}
                  </div>
                ) : (
                  <div style={monoDetailStyle}>
                    start: [{bc.selection.start[0]}, {bc.selection.start[1]}]
                    <br />
                    end: [{bc.selection.end[0]}, {bc.selection.end[1]}]
                    <br />
                    tolerance: {bc.selection.tolerance}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. LOADS TAB */}
      {activeTab === 'loads' && (
        <div style={{ display: 'grid', gap: '12px' }}>
          {/* Point Loads */}
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Point Loads ({project.loads.point_loads.length})</span>
            </div>
            {project.loads.point_loads.map((pl) => (
              <div key={pl.id} style={{ display: 'grid', gap: '6px', marginBottom: '8px' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#fbbf24' }}>
                  PL #{pl.id} @ [{pl.location[0]}, {pl.location[1]}]
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <label style={labelStyle}>
                    Fx (N)
                    <input
                      type="number"
                      value={pl.force.fx}
                      onChange={(e) => updatePointLoad(pl.id, 'fx', e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                  <label style={labelStyle}>
                    Fy (N)
                    <input
                      type="number"
                      value={pl.force.fy}
                      onChange={(e) => updatePointLoad(pl.id, 'fy', e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                </div>
                <label style={labelStyle}>
                  Max Snap Distance (m)
                  <input
                    type="number"
                    step="1e-6"
                    value={pl.maximum_snap_distance}
                    onChange={(e) => updatePointLoad(pl.id, 'maximum_snap_distance', e.target.value)}
                    style={inputStyle}
                  />
                </label>
              </div>
            ))}
          </div>

          {/* Line Loads */}
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Line Loads ({project.loads.line_loads.length})</span>
            </div>
            {project.loads.line_loads.map((ll) => (
              <div key={ll.id} style={{ display: 'grid', gap: '6px', marginBottom: '8px' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#f87171' }}>
                  LL #{ll.id} [{ll.selection.start.join(',')}] → [{ll.selection.end.join(',')}]
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <label style={labelStyle}>
                    qx (N/m)
                    <input
                      type="number"
                      value={ll.qx}
                      onChange={(e) => updateLineLoad(ll.id, 'qx', e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                  <label style={labelStyle}>
                    qy (N/m)
                    <input
                      type="number"
                      value={ll.qy}
                      onChange={(e) => updateLineLoad(ll.id, 'qy', e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                  <input
                    type="checkbox"
                    checked={ll.thickness_already_included}
                    onChange={(e) =>
                      updateLineLoad(ll.id, 'thickness_already_included', e.target.checked)
                    }
                  />
                  thickness_already_included
                </label>
              </div>
            ))}
          </div>

          {/* Body Acceleration */}
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Body Acceleration (m/s²)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <label style={labelStyle}>
                ax
                <input
                  type="number"
                  step="0.1"
                  value={project.loads.body_acceleration.ax}
                  onChange={(e) =>
                    setProject((prev) => ({
                      ...prev,
                      loads: {
                        ...prev.loads,
                        body_acceleration: {
                          ...prev.loads.body_acceleration,
                          ax: parseFloat(e.target.value) || 0,
                        },
                      },
                    }))
                  }
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                ay
                <input
                  type="number"
                  step="0.1"
                  value={project.loads.body_acceleration.ay}
                  onChange={(e) =>
                    setProject((prev) => ({
                      ...prev,
                      loads: {
                        ...prev.loads,
                        body_acceleration: {
                          ...prev.loads.body_acceleration,
                          ay: parseFloat(e.target.value) || 0,
                        },
                      },
                    }))
                  }
                  style={inputStyle}
                />
              </label>
            </div>
          </div>

          {/* Nodal & Pressure Loads */}
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>
                Nodal ({project.loads.nodal_loads.length}) &amp; Pressure (
                {project.loads.pressure_loads.length})
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button onClick={addNodalLoad} style={smallActionBtnStyle}>
                <Plus size={12} /> Nodal Load
              </button>
              <button onClick={addPressureLoad} style={smallActionBtnStyle}>
                <Plus size={12} /> Pressure Load
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. SOLVER TAB */}
      {activeTab === 'solver' && (
        <div style={{ display: 'grid', gap: '10px' }}>
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Solver Configuration</span>
            </div>

            <label style={labelStyle}>
              Linear Solver
              <select
                value={project.solver.linear_solver}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    solver: { ...prev.solver, linear_solver: e.target.value },
                  }))
                }
                style={inputStyle}
              >
                <option value="direct">direct</option>
                <option value="iterative">iterative</option>
              </select>
            </label>

            <label style={labelStyle}>
              Matrix Storage
              <select
                value={project.solver.matrix_storage}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    solver: { ...prev.solver, matrix_storage: e.target.value },
                  }))
                }
                style={inputStyle}
              >
                <option value="sparse">sparse</option>
                <option value="dense">dense</option>
              </select>
            </label>

            <label style={labelStyle}>
              Relative Tolerance
              <input
                type="number"
                step="1e-10"
                value={project.solver.relative_tolerance}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    solver: { ...prev.solver, relative_tolerance: parseFloat(e.target.value) || 0 },
                  }))
                }
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              Absolute Tolerance
              <input
                type="number"
                step="1e-12"
                value={project.solver.absolute_tolerance}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    solver: { ...prev.solver, absolute_tolerance: parseFloat(e.target.value) || 0 },
                  }))
                }
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              Maximum Iterations
              <input
                type="number"
                value={project.solver.maximum_iterations}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    solver: {
                      ...prev.solver,
                      maximum_iterations: parseInt(e.target.value, 10) || 1000,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <input
                type="checkbox"
                checked={project.solver.apply_boundary_conditions}
                onChange={() => toggleFlag('solver', 'apply_boundary_conditions')}
              />
              apply_boundary_conditions
            </label>
          </div>
        </div>
      )}

      {/* 5. POST-PROCESSING TAB */}
      {activeTab === 'post' && (
        <div style={cardStyle}>
          <div style={sectionHeaderStyle}>
            <span>Post-Processing Flags</span>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {Object.keys(project.post_processing).map((key) => (
              <label
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                }}
              >
                <span>{key}</span>
                <input
                  type="checkbox"
                  checked={project.post_processing[key]}
                  onChange={() => toggleFlag('post_processing', key)}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 6. VISUALIZATION TAB */}
      {activeTab === 'visual' && (
        <div style={cardStyle}>
          <div style={sectionHeaderStyle}>
            <span>Visualization Options</span>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {Object.keys(project.visualization)
              .filter((k) => k !== 'deformation_scale')
              .map((key) => (
                <label
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                  }}
                >
                  <span>{key}</span>
                  <input
                    type="checkbox"
                    checked={project.visualization[key]}
                    onChange={() => toggleFlag('visualization', key)}
                  />
                </label>
              ))}

            <label style={{ ...labelStyle, marginTop: '6px' }}>
              deformation_scale
              <input
                type="number"
                step="0.5"
                value={project.visualization.deformation_scale}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    visualization: {
                      ...prev.visualization,
                      deformation_scale: parseFloat(e.target.value) || 1.0,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
          </div>
        </div>
      )}

      {/* 7. EXPORT TAB */}
      {activeTab === 'export' && (
        <div style={cardStyle}>
          <div style={sectionHeaderStyle}>
            <span>Backend Export Artifacts</span>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {Object.keys(project.export)
              .filter((k) => k !== 'format')
              .map((key) => (
                <label
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                  }}
                >
                  <span>{key}</span>
                  <input
                    type="checkbox"
                    checked={project.export[key]}
                    onChange={() => toggleFlag('export', key)}
                  />
                </label>
              ))}

            <div style={{ marginTop: '6px' }}>
              <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '6px' }}>
                Output Formats
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                {['json', 'csv', 'msh', 'vtk'].map((fmt) => {
                  const active = project.export.format.includes(fmt);
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => toggleExportFormat(fmt)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '4px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        background: active ? '#0066cc' : '#111215',
                        border: '1px solid #2e3138',
                        color: active ? '#fff' : '#9ca3af',
                      }}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Backend Mesh & Matrix Response Summary (Shown once backend responds) */}
      {generatedMesh?.mesh && (
        <div style={cardStyle}>
          <div style={sectionHeaderStyle}>
            <span style={{ color: '#4ade80' }}>Backend Mesh Output</span>
            <span className="mono-tag" style={{ fontSize: '10px', color: '#9ca3af' }}>
              h = {generatedMesh.mesh.target_mesh_size} m
            </span>
          </div>

          <div style={monoDetailStyle}>
            node_count: {generatedMesh.mesh.node_count}
            <br />
            element_count: {generatedMesh.mesh.element_count} (T3)
            <br />
            resolved_supports: {generatedMesh.supports?.length ?? 0}
            <br />
            force_vector_dofs: {generatedMesh.force_vector?.length ?? 0}
          </div>

          {Array.isArray(generatedMesh.force_vector) && (
            <details style={{ marginTop: '4px' }}>
              <summary
                style={{
                  cursor: 'pointer',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  color: '#38bdf8',
                }}
              >
                Inspect Global Force Vector [F]
              </summary>
              <pre
                style={{
                  marginTop: '6px',
                  maxHeight: '110px',
                  overflow: 'auto',
                  padding: '6px',
                  background: '#111215',
                  borderRadius: '4px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  color: '#d4d4d8',
                }}
              >
                {JSON.stringify(generatedMesh.force_vector, null, 2)}
              </pre>
            </details>
          )}
        </div>
      )}

      {/* Backend Endpoint & Live JSON Payload Inspector */}
      <div style={{ ...cardStyle, marginTop: 'auto' }}>
        <div style={sectionHeaderStyle}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Code2 size={13} color="#38bdf8" /> Backend Mesh Endpoint
          </span>
          <button
            type="button"
            onClick={handleCopyJson}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '10.5px',
              color: '#38bdf8',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {copiedJson ? <Check size={12} /> : <Copy size={12} />}
            {copiedJson ? 'Copied' : 'Copy JSON'}
          </button>
        </div>

        <input
          type="text"
          value={project.backendEndpoint || 'http://127.0.0.1:8000/api/finmod/mesh'}
          onChange={(e) => setProject((prev) => ({ ...prev, backendEndpoint: e.target.value }))}
          style={{ ...inputStyle, fontSize: '11px', marginBottom: '8px' }}
        />

        <pre
          style={{
            margin: 0,
            maxHeight: '150px',
            overflow: 'auto',
            padding: '8px',
            background: '#111215',
            borderRadius: '4px',
            border: '1px solid #24262b',
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            color: '#a1a1aa',
          }}
        >
          {JSON.stringify(buildBackendPayload(project), null, 2)}
        </pre>
      </div>
    </aside>
  );
}

const cardStyle = {
  background: '#1e2025',
  border: '1px solid #2a2c32',
  borderRadius: '4px',
  padding: '10px',
  display: 'grid',
  gap: '8px',
};

const sectionHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  fontWeight: 600,
  fontSize: '11.5px',
  color: '#f4f4f5',
  paddingBottom: '6px',
  borderBottom: '1px solid #2a2c32',
};

const labelStyle = {
  display: 'grid',
  gap: '4px',
  fontSize: '11px',
  color: '#a1a1aa',
  fontFamily: 'var(--font-mono)',
};

const inputStyle = {
  width: '100%',
  background: '#111215',
  border: '1px solid #30333b',
  borderRadius: '4px',
  padding: '5px 8px',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
  fontSize: '11.5px',
  outline: 'none',
};

const monoDetailStyle = {
  fontFamily: 'var(--font-mono)',
  fontSize: '10.5px',
  color: '#a1a1aa',
  lineHeight: 1.5,
};

const smallActionBtnStyle = {
  flex: 1,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '4px',
  padding: '6px 8px',
  borderRadius: '4px',
  background: '#111215',
  border: '1px solid #30333b',
  color: '#e4e4e7',
  fontSize: '11px',
  fontFamily: 'var(--font-mono)',
};