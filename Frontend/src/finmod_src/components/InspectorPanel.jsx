import React, { useState } from 'react';
import { Trash2, Plus, Code2, Copy, Check } from 'lucide-react';
import {
  buildBackendPayload,
  DEFAULT_MESH_ENDPOINT,
  DEFAULT_SOLVE_ENDPOINT,
} from '../data/finmodSchema';

export default function InspectorPanel({
  project,
  setProject,
  activeTab,
  generatedMesh,
  solveResult,
}) {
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
          { id: Date.now(), node_id: 0, fx: 0.0, fy: -500.0 },
        ],
      },
    }));
  };

  const updateNodalLoad = (id, field, val) => {
    setProject((prev) => ({
      ...prev,
      loads: {
        ...prev.loads,
        nodal_loads: prev.loads.nodal_loads.map((nl) =>
          nl.id === id
            ? {
                ...nl,
                [field]: field === 'node_id' ? parseInt(val, 10) || 0 : parseFloat(val) || 0,
              }
            : nl
        ),
      },
    }));
  };

  const deleteNodalLoad = (id) => {
    setProject((prev) => ({
      ...prev,
      loads: {
        ...prev.loads,
        nodal_loads: prev.loads.nodal_loads.filter((nl) => nl.id !== id),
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

  const togglePolygonHole = (shapeId) => {
    setProject((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        shapes: prev.geometry.shapes.map((s) =>
          s.id === shapeId ? { ...s, isHole: !s.isHole } : s
        ),
      },
    }));
  };

  const addPolygonHole = () => {
    setProject((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        shapes: [
          ...prev.geometry.shapes,
          {
            id: Date.now() + Math.floor(Math.random() * 10000),
            type: 'polyline',
            closed: true,
            isHole: true,
            points: [
              { x: 1.5, y: 1.5 },
              { x: 2.5, y: 1.5 },
              { x: 2.5, y: 2.5 },
              { x: 1.5, y: 2.5 },
            ],
            nodeIds: [],
          },
        ],
      },
    }));
  };

  const updatePolygonVertex = (shapeId, vertexIdx, axis, val) => {
    setProject((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        shapes: prev.geometry.shapes.map((s) => {
          if (s.id !== shapeId) return s;
          const nextPts = s.points.map((pt, i) =>
            i === vertexIdx ? { ...pt, [axis]: parseFloat(val) || 0 } : pt
          );
          return { ...s, points: nextPts };
        }),
      },
    }));
  };

  const addPolygonVertex = (shapeId) => {
    setProject((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        shapes: prev.geometry.shapes.map((s) => {
          if (s.id !== shapeId) return s;
          const last = s.points[s.points.length - 1] || { x: 2.0, y: 2.0 };
          return {
            ...s,
            points: [...s.points, { x: Number((last.x + 0.5).toFixed(3)), y: last.y }],
          };
        }),
      },
    }));
  };

  const deletePolygonVertex = (shapeId, vertexIdx) => {
    setProject((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        shapes: prev.geometry.shapes.map((s) => {
          if (s.id !== shapeId || s.points.length <= 3) return s;
          return {
            ...s,
            points: s.points.filter((_, i) => i !== vertexIdx),
          };
        }),
      },
    }));
  };

  const deleteSupport = (bcId) => {
    setProject((prev) => ({
      ...prev,
      boundary_conditions: prev.boundary_conditions.filter((b) => b.id !== bcId),
    }));
  };

  const updateSupportType = (bcId, supportType) => {
    setProject((prev) => ({
      ...prev,
      boundary_conditions: prev.boundary_conditions.map((b) =>
        b.id === bcId ? { ...b, support_type: supportType } : b
      ),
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

  const activeMeshEndpoint =
    !project.backendEndpoint ||
    project.backendEndpoint.endsWith('/api/finmod/mesh') ||
    project.backendEndpoint.endsWith('/api/analysis/run')
      ? DEFAULT_MESH_ENDPOINT
      : project.backendEndpoint;

  const activeSolveEndpoint = project.solveEndpoint || DEFAULT_SOLVE_ENDPOINT;

  const polygonHoles = project.geometry.shapes.filter(
    (s) => (s.type === 'rectangle' || s.type === 'polyline') && s.closed && s.isHole
  );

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
          MESH + 2D SOLVER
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
                Draw a closed Rectangle or Polyline as the outer boundary, then add Circular or Polygonal holes strictly inside it.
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
                      fontSize: '10.5px',
                      gap: '6px',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.type.toUpperCase()}{' '}
                      {s.type === 'circle' || s.isHole
                        ? '[HOLE]'
                        : s.closed
                        ? '[OUTER]'
                        : '[OPEN]'}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {(s.type === 'rectangle' || s.type === 'polyline') && s.closed && (
                        <button
                          type="button"
                          onClick={() => togglePolygonHole(s.id)}
                          title="Toggle Outer Domain vs Interior Hole"
                          style={{
                            padding: '2px 6px',
                            borderRadius: '3px',
                            background: s.isHole ? 'rgba(244,63,94,0.2)' : '#1e2025',
                            border: '1px solid #30333b',
                            color: s.isHole ? '#fb7185' : '#9ca3af',
                            fontSize: '9.5px',
                          }}
                        >
                          {s.isHole ? 'Hole' : 'Outer'}
                        </button>
                      )}
                      <button type="button" onClick={() => deleteShape(s.id)} style={{ color: '#71717a' }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Explicit Interior Polygonal Holes Builder */}
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Interior Polygonal Holes ({polygonHoles.length})</span>
              <button type="button" onClick={addPolygonHole} style={smallActionBtnStyle}>
                <Plus size={12} /> Add Poly Hole
              </button>
            </div>

            {polygonHoles.length === 0 ? (
              <div style={{ color: '#71717a', fontSize: '11px' }}>
                Click &ldquo;+ Add Poly Hole&rdquo; or draw a closed Rectangle/Polyline inside the outer boundary and toggle it to <b>Hole</b>.
              </div>
            ) : (
              polygonHoles.map((poly, pIdx) => (
                <div
                  key={poly.id}
                  style={{
                    background: '#111215',
                    border: '1px solid #26282e',
                    borderRadius: '4px',
                    padding: '8px',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      color: '#fb7185',
                    }}
                  >
                    <span>
                      Poly Hole #{pIdx + 1} ({poly.points.length} pts)
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => addPolygonVertex(poly.id)}
                        style={{
                          padding: '2px 6px',
                          borderRadius: '3px',
                          background: '#1e2025',
                          border: '1px solid #30333b',
                          color: '#38bdf8',
                          fontSize: '9.5px',
                        }}
                      >
                        + Vertex
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteShape(poly.id)}
                        style={{ color: '#71717a' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {poly.points.map((pt, vIdx) => (
                    <div
                      key={vIdx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '26px 1fr 1fr auto',
                        gap: '4px',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10px',
                          color: '#71717a',
                        }}
                      >
                        P{vIdx + 1}
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        value={pt.x}
                        onChange={(e) => updatePolygonVertex(poly.id, vIdx, 'x', e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="number"
                        step="0.1"
                        value={pt.y}
                        onChange={(e) => updatePolygonVertex(poly.id, vIdx, 'y', e.target.value)}
                        style={inputStyle}
                      />
                      <button
                        type="button"
                        disabled={poly.points.length <= 3}
                        onClick={() => deletePolygonVertex(poly.id, vIdx)}
                        style={{
                          color: poly.points.length <= 3 ? '#3f3f46' : '#71717a',
                          cursor: poly.points.length <= 3 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          {/* Explicit Interior Circular Holes Builder */}
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Interior Circular Holes</span>
              <button
                type="button"
                onClick={() =>
                  setProject((prev) => ({
                    ...prev,
                    geometry: {
                      ...prev.geometry,
                      shapes: [
                        ...prev.geometry.shapes,
                        {
                          id: Date.now() + Math.floor(Math.random() * 10000),
                          type: 'circle',
                          closed: true,
                          center: { x: 2.0, y: 2.0 },
                          radius: 0.5,
                          nodeIds: [],
                        },
                      ],
                    },
                  }))
                }
                style={smallActionBtnStyle}
              >
                <Plus size={12} /> Add Circle Hole
              </button>
            </div>

            {project.geometry.shapes.filter((s) => s.type === 'circle').length === 0 ? (
              <div style={{ color: '#71717a', fontSize: '11px' }}>
                Click &ldquo;+ Add Circle Hole&rdquo; or use the Circle tool strictly inside an outer boundary.
              </div>
            ) : (
              project.geometry.shapes
                .filter((s) => s.type === 'circle')
                .map((hole) => (
                  <div
                    key={hole.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr auto',
                      gap: '4px',
                      alignItems: 'end',
                    }}
                  >
                    <label style={labelStyle}>
                      cx
                      <input
                        type="number"
                        step="0.1"
                        value={hole.center.x}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            geometry: {
                              ...prev.geometry,
                              shapes: prev.geometry.shapes.map((s) =>
                                s.id === hole.id
                                  ? {
                                      ...s,
                                      center: {
                                        ...s.center,
                                        x: parseFloat(e.target.value) || 0,
                                      },
                                    }
                                  : s
                              ),
                            },
                          }))
                        }
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      cy
                      <input
                        type="number"
                        step="0.1"
                        value={hole.center.y}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            geometry: {
                              ...prev.geometry,
                              shapes: prev.geometry.shapes.map((s) =>
                                s.id === hole.id
                                  ? {
                                      ...s,
                                      center: {
                                        ...s.center,
                                        y: parseFloat(e.target.value) || 0,
                                      },
                                    }
                                  : s
                              ),
                            },
                          }))
                        }
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      r (m)
                      <input
                        type="number"
                        step="0.05"
                        min="0.01"
                        value={hole.radius}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            geometry: {
                              ...prev.geometry,
                              shapes: prev.geometry.shapes.map((s) =>
                                s.id === hole.id
                                  ? {
                                      ...s,
                                      radius: Math.max(0.01, parseFloat(e.target.value) || 0.1),
                                    }
                                  : s
                              ),
                            },
                          }))
                        }
                        style={inputStyle}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteShape(hole.id)}
                      style={{ color: '#71717a', paddingBottom: '6px' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Material & Meshing Parameters */}
      {(activeTab === 'geometry' || activeTab === 'solver') && (
        <div style={cardStyle}>
          <div style={sectionHeaderStyle}>
            <span>Material &amp; Meshing</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <label style={labelStyle}>
              Young&apos;s E (Pa)
              <input
                type="number"
                value={project.material?.young_modulus ?? 210000000000}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    material: {
                      ...prev.material,
                      young_modulus: parseFloat(e.target.value) || 210000000000,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Poisson ν
              <input
                type="number"
                step="0.01"
                value={project.material?.poisson_ratio ?? 0.3}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    material: {
                      ...prev.material,
                      poisson_ratio: parseFloat(e.target.value) || 0.3,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Density (kg/m³)
              <input
                type="number"
                value={project.material?.density ?? 7850}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    material: {
                      ...prev.material,
                      density: parseFloat(e.target.value) || 7850,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Thickness (m)
              <input
                type="number"
                step="0.005"
                value={project.material?.thickness ?? 0.01}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    material: {
                      ...prev.material,
                      thickness: parseFloat(e.target.value) || 0.01,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Mesh Quality (0–1)
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={project.meshing?.mesh_quality ?? 0.3}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    meshing: {
                      ...prev.meshing,
                      mesh_quality: parseFloat(e.target.value) || 0.3,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Smoothing Iters
              <input
                type="number"
                min="0"
                value={project.meshing?.smoothing_iterations ?? 3}
                onChange={(e) =>
                  setProject((prev) => ({
                    ...prev,
                    meshing: {
                      ...prev.meshing,
                      smoothing_iterations: parseInt(e.target.value, 10) || 0,
                    },
                  }))
                }
                style={inputStyle}
              />
            </label>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
            <input
              type="checkbox"
              checked={project.meshing?.enable_edge_flipping ?? true}
              onChange={(e) =>
                setProject((prev) => ({
                  ...prev,
                  meshing: {
                    ...prev.meshing,
                    enable_edge_flipping: e.target.checked,
                  },
                }))
              }
            />
            enable_edge_flipping
          </label>
        </div>
      )}

      {/* 2. SUPPORTS TAB */}
      {activeTab === 'supports' && (
        <div style={{ display: 'grid', gap: '10px' }}>
          <div style={sectionHeaderStyle}>
            <span>Supports ({project.boundary_conditions.length})</span>
          </div>

          {project.boundary_conditions.length === 0 ? (
            <div style={{ color: '#71717a', fontSize: '11.5px' }}>
              Select Point Pin or Line Roller in the ribbon and click on the CAD grid to assign supports.
            </div>
          ) : (
            project.boundary_conditions.map((bc, idx) => (
              <div key={bc.id} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#c084fc' }}>
                    BC #{idx + 1} · {bc.type === 'point_support' ? 'node_support' : 'line_support'}
                  </span>
                  <button type="button" onClick={() => deleteSupport(bc.id)} style={{ color: '#71717a' }}>
                    <Trash2 size={13} />
                  </button>
                </div>

                <label style={labelStyle}>
                  support_type
                  <select
                    value={bc.support_type || 'fixed'}
                    onChange={(e) => updateSupportType(bc.id, e.target.value)}
                    style={inputStyle}
                  >
                    <option value="fixed">fixed</option>
                    <option value="pinned">pinned</option>
                    <option value="roller_x">roller_x</option>
                    <option value="roller_y">roller_y</option>
                  </select>
                </label>

                {bc.type === 'point_support' ? (
                  <div style={monoDetailStyle}>
                    location: ({bc.location[0]}, {bc.location[1]})
                  </div>
                ) : (
                  <div style={monoDetailStyle}>
                    start: ({bc.selection.start[0]}, {bc.selection.start[1]})
                    <br />
                    end: ({bc.selection.end[0]}, {bc.selection.end[1]})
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
          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Point Loads ({project.loads.point_loads.length})</span>
            </div>
            {project.loads.point_loads.map((pl, idx) => (
              <div key={pl.id} style={{ display: 'grid', gap: '6px', marginBottom: '8px' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#fbbf24' }}>
                  PL #{idx + 1} @ ({pl.location[0]}, {pl.location[1]})
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <label style={labelStyle}>
                    fx (N)
                    <input
                      type="number"
                      value={pl.force.fx}
                      onChange={(e) => updatePointLoad(pl.id, 'fx', e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                  <label style={labelStyle}>
                    fy (N)
                    <input
                      type="number"
                      value={pl.force.fy}
                      onChange={(e) => updatePointLoad(pl.id, 'fy', e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Line Loads ({project.loads.line_loads.length})</span>
            </div>
            {project.loads.line_loads.map((ll, idx) => (
              <div key={ll.id} style={{ display: 'grid', gap: '6px', marginBottom: '8px' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#f87171' }}>
                  LL #{idx + 1} ({ll.selection.start.join(',')}) → ({ll.selection.end.join(',')})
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
              </div>
            ))}
          </div>

          <div style={cardStyle}>
            <div style={sectionHeaderStyle}>
              <span>Nodal Loads ({project.loads.nodal_loads.length})</span>
              <button type="button" onClick={addNodalLoad} style={smallActionBtnStyle}>
                <Plus size={12} /> Add
              </button>
            </div>
            {project.loads.nodal_loads.map((nl) => (
              <div
                key={nl.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr auto',
                  gap: '4px',
                  alignItems: 'end',
                }}
              >
                <label style={labelStyle}>
                  node_id
                  <input
                    type="number"
                    value={nl.node_id}
                    onChange={(e) => updateNodalLoad(nl.id, 'node_id', e.target.value)}
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  fx
                  <input
                    type="number"
                    value={nl.fx}
                    onChange={(e) => updateNodalLoad(nl.id, 'fx', e.target.value)}
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  fy
                  <input
                    type="number"
                    value={nl.fy}
                    onChange={(e) => updateNodalLoad(nl.id, 'fy', e.target.value)}
                    style={inputStyle}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => deleteNodalLoad(nl.id)}
                  style={{ color: '#71717a', paddingBottom: '6px' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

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
                  step="0.01"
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
        </div>
      )}

      {/* 4. SOLVER TAB */}
      {activeTab === 'solver' && (
        <div style={cardStyle}>
          <div style={sectionHeaderStyle}>
            <span>Solver Preferences</span>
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
        </div>
      )}

      {/* 5. POST-PROCESSING TAB (Shows 2D Solver Summary, Reactions & Flags) */}
      {activeTab === 'post' && (
        <div style={{ display: 'grid', gap: '12px' }}>
          {solveResult && (
            <div style={cardStyle}>
              <div style={sectionHeaderStyle}>
                <span style={{ color: '#38bdf8' }}>
                  2D Solver Results ({solveResult.analysis_status})
                </span>
              </div>

              <div style={monoDetailStyle}>
                success: {String(solveResult.success)}
                <br />
                nodes: {solveResult.nodes?.length ?? 0}
                <br />
                elements: {solveResult.elements?.length ?? 0}
                <br />
                reactions: {solveResult.reactions?.length ?? 0}
                <br />
                used_edge_length: {solveResult.used_edge_length ?? '—'} m
              </div>

              {solveResult.summary && Object.keys(solveResult.summary).length > 0 && (
                <details open>
                  <summary
                    style={{
                      cursor: 'pointer',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      color: '#4ade80',
                    }}
                  >
                    Solver Summary
                  </summary>
                  <pre
                    style={{
                      marginTop: '6px',
                      maxHeight: '140px',
                      overflow: 'auto',
                      padding: '6px',
                      background: '#111215',
                      borderRadius: '4px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10px',
                      color: '#d4d4d8',
                    }}
                  >
                    {JSON.stringify(solveResult.summary, null, 2)}
                  </pre>
                </details>
              )}

              {Array.isArray(solveResult.reactions) && solveResult.reactions.length > 0 && (
                <details>
                  <summary
                    style={{
                      cursor: 'pointer',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      color: '#fbbf24',
                    }}
                  >
                    Support Reactions ({solveResult.reactions.length})
                  </summary>
                  <pre
                    style={{
                      marginTop: '6px',
                      maxHeight: '140px',
                      overflow: 'auto',
                      padding: '6px',
                      background: '#111215',
                      borderRadius: '4px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10px',
                      color: '#d4d4d8',
                    }}
                  >
                    {JSON.stringify(solveResult.reactions, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          )}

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
                step="10"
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
            <span>Export Options</span>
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

      {/* Backend Endpoints & Live JSON Payload Inspector */}
      <div style={{ ...cardStyle, marginTop: 'auto' }}>
        <div style={sectionHeaderStyle}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Code2 size={13} color="#38bdf8" /> API Endpoints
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

        <label style={labelStyle}>
          Mesh URL
          <input
            type="text"
            value={activeMeshEndpoint}
            onChange={(e) => setProject((prev) => ({ ...prev, backendEndpoint: e.target.value }))}
            style={{ ...inputStyle, fontSize: '10.5px' }}
          />
        </label>

        <label style={labelStyle}>
          2D Solver URL
          <input
            type="text"
            value={activeSolveEndpoint}
            onChange={(e) => setProject((prev) => ({ ...prev, solveEndpoint: e.target.value }))}
            style={{ ...inputStyle, fontSize: '10.5px', marginBottom: '4px' }}
          />
        </label>

        <pre
          style={{
            margin: 0,
            maxHeight: '160px',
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
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '4px',
  padding: '4px 8px',
  borderRadius: '4px',
  background: '#111215',
  border: '1px solid #30333b',
  color: '#e4e4e7',
  fontSize: '10.5px',
  fontFamily: 'var(--font-mono)',
};