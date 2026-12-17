import React, { useState, useRef, useEffect, useMemo } from 'react';
import { RotateCcw, Layers, FileImage } from 'lucide-react';

function createUniqueShapeId() {
  return Date.now() + Math.floor(Math.random() * 10000);
}

function computeThreePointArc(p1, p2, p3) {
  const x1 = p1.x, y1 = p1.y;
  const x2 = p2.x, y2 = p2.y;
  const x3 = p3.x, y3 = p3.y;

  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
  if (Math.abs(d) < 1e-6) return null;

  const ux =
    ((x1 * x1 + y1 * y1) * (y2 - y3) +
      (x2 * x2 + y2 * y2) * (y3 - y1) +
      (x3 * x3 + y3 * y3) * (y1 - y2)) /
    d;
  const uy =
    ((x1 * x1 + y1 * y1) * (x3 - x2) +
      (x2 * x2 + y2 * y2) * (x1 - x3) +
      (x3 * x3 + y3 * y3) * (x2 - x1)) /
    d;

  const r = Math.hypot(x1 - ux, y1 - uy);
  const a1 = Math.atan2(y1 - uy, x1 - ux);
  const a3 = Math.atan2(y3 - uy, x3 - ux);

  const cross = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  const sweepFlag = cross > 0 ? 0 : 1;

  let delta = a3 - a1;
  if (cross > 0 && delta < 0) delta += 2 * Math.PI;
  if (cross < 0 && delta > 0) delta -= 2 * Math.PI;
  const largeArcFlag = Math.abs(delta) > Math.PI ? 1 : 0;

  return {
    cx: ux,
    cy: uy,
    radius: r,
    sweepAngleDeg: Math.abs((delta * 180) / Math.PI),
    largeArcFlag,
    sweepFlag,
  };
}

function stressToHeatColor(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const hue = (1 - clamped) * 220; // 220 (blue) -> 0 (red)
  return `hsla(${hue}, 85%, 52%, 0.42)`;
}

export default function CadViewport({
  project,
  commitProjectChange,
  activeTool,
  draftPoints,
  setDraftPoints,
  commandLog,
  setCommandLog,
  viewMode,
  orthoMode,
  snapMode,
  generatedMesh,
  solveResult,
  backendError,
}) {
  const svgRef = useRef(null);

  const SCALE = 75;
  const ORIGIN_X = 120;
  const ORIGIN_Y = 440;

  const [cursorWorld, setCursorWorld] = useState({ x: 0, y: 0 });
  const [commandInput, setCommandInput] = useState('');
  const [showBackendSvgView, setShowBackendSvgView] = useState(false);

  const [orbit, setOrbit] = useState({ yaw: -32, pitch: 24 });
  const dragOriginRef = useRef(null);

  const [tabEntryActive, setTabEntryActive] = useState(false);
  const [tabX, setTabX] = useState('');
  const [tabY, setTabY] = useState('');
  const xInputRef = useRef(null);
  const yInputRef = useRef(null);

  useEffect(() => {
    if (!generatedMesh?.visualization?.svg) {
      setShowBackendSvgView(false);
    }
  }, [generatedMesh]);

  const toScreen = (wx, wy) => ({
    sx: ORIGIN_X + wx * SCALE,
    sy: ORIGIN_Y - wy * SCALE,
  });

  const toWorld = (clientX, clientY) => {
    const rect = svgRef.current.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    let wx = (sx - ORIGIN_X) / SCALE;
    let wy = (ORIGIN_Y - sy) / SCALE;

    // Avoid magnetic node snap when placing a circle hole center so holes don't accidentally snap onto outer corners
    if (snapMode && activeTool !== 'circle' && project.geometry.nodes.length > 0) {
      let closest = null;
      let minDist = 0.18;
      for (const n of project.geometry.nodes) {
        const d = Math.hypot(wx - n.x, wy - n.y);
        if (d < minDist) {
          minDist = d;
          closest = n;
        }
      }
      if (closest) {
        wx = closest.x;
        wy = closest.y;
      } else {
        wx = Math.round(wx * 4) / 4;
        wy = Math.round(wy * 4) / 4;
      }
    } else if (snapMode) {
      wx = Math.round(wx * 4) / 4;
      wy = Math.round(wy * 4) / 4;
    }

    const lastAnchor = draftPoints[draftPoints.length - 1];
    if (
      orthoMode &&
      lastAnchor &&
      ['line', 'polyline', 'roller_support', 'line_load'].includes(activeTool)
    ) {
      const dx = Math.abs(wx - lastAnchor.x);
      const dy = Math.abs(wy - lastAnchor.y);
      if (dx >= dy) wy = lastAnchor.y;
      else wx = lastAnchor.x;
    }

    return { x: Number(wx.toFixed(3)), y: Number(wy.toFixed(3)) };
  };

  const registerNode = (nodesList, pt) => {
    const existing = nodesList.find((n) => Math.hypot(n.x - pt.x, n.y - pt.y) < 1e-4);
    if (existing) return existing;
    const created = { id: nodesList.length + 1, x: pt.x, y: pt.y };
    nodesList.push(created);
    return created;
  };

  const finishPolyline = (pts) => {
    if (pts.length < 2) {
      setDraftPoints([]);
      return;
    }
    const isClosed =
      pts.length >= 3 &&
      Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 1e-4;
    const cleanPts = isClosed ? pts.slice(0, -1) : pts;

    commitProjectChange((prev) => {
      const nextNodes = [...prev.geometry.nodes];
      const nodeIds = cleanPts.map((p) => registerNode(nextNodes, p).id);
      return {
        ...prev,
        geometry: {
          nodes: nextNodes,
          shapes: [
            ...prev.geometry.shapes,
            {
              id: createUniqueShapeId(),
              type: 'polyline',
              closed: isClosed,
              points: cleanPts,
              nodeIds,
            },
          ],
        },
      };
    });

    setCommandLog(
      `${isClosed ? 'Closed Polyline Region' : 'Open Polyline'} created (${cleanPts.length} vertices).`
    );
    setDraftPoints([]);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTabEntryActive(false);
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Tab' && !tabEntryActive && viewMode === '2d' && !showBackendSvgView) {
        e.preventDefault();
        setTabEntryActive(true);
        setTabX(String(cursorWorld.x));
        setTabY(String(cursorWorld.y));
        setTimeout(() => xInputRef.current?.focus(), 10);
      } else if (e.key === 'Enter' && activeTool === 'polyline' && draftPoints.length >= 2) {
        e.preventDefault();
        finishPolyline(draftPoints);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tabEntryActive, viewMode, showBackendSvgView, cursorWorld, activeTool, draftPoints]);

  const handlePointerMove = (e) => {
    if (viewMode === '3d') {
      if (!dragOriginRef.current) return;
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      setOrbit({
        yaw: dragOriginRef.current.yaw + dx * 0.5,
        pitch: Math.max(-85, Math.min(85, dragOriginRef.current.pitch - dy * 0.4)),
      });
      return;
    }

    if (!svgRef.current) return;
    setCursorWorld(toWorld(e.clientX, e.clientY));
  };

  const handlePointerDown = (e) => {
    if (viewMode === '3d') {
      dragOriginRef.current = { x: e.clientX, y: e.clientY, yaw: orbit.yaw, pitch: orbit.pitch };
      return;
    }

    const pt = toWorld(e.clientX, e.clientY);
    applyToolAtPoint(pt);
  };

  const handlePointerUp = () => {
    dragOriginRef.current = null;
  };

  const handleDoubleClick = () => {
    if (activeTool === 'polyline' && draftPoints.length >= 2) {
      finishPolyline(draftPoints);
    }
  };

  const applyToolAtPoint = (pt) => {
    if (activeTool === 'pinned_support') {
      commitProjectChange((prev) => ({
        ...prev,
        boundary_conditions: [
          ...prev.boundary_conditions,
          {
            id: createUniqueShapeId(),
            type: 'point_support',
            location: [pt.x, pt.y],
            support_type: 'pinned',
            prescribed_displacement: { ux: 0.0, uy: 0.0 },
          },
        ],
      }));
      setCommandLog(`Pinned support assigned at (${pt.x} m, ${pt.y} m)`);
      return;
    }

    if (activeTool === 'point_load') {
      commitProjectChange((prev) => ({
        ...prev,
        loads: {
          ...prev.loads,
          point_loads: [
            ...prev.loads.point_loads,
            {
              id: createUniqueShapeId(),
              location: [pt.x, pt.y],
              force: { fx: 500.0, fy: -1000.0 },
              node_resolution: 'nearest_mesh_node',
              maximum_snap_distance: 0.0001,
            },
          ],
        },
      }));
      setCommandLog(`Point load placed at (${pt.x} m, ${pt.y} m)`);
      return;
    }

    if (activeTool === 'polyline') {
      if (
        draftPoints.length >= 3 &&
        Math.hypot(pt.x - draftPoints[0].x, pt.y - draftPoints[0].y) < 1e-4
      ) {
        finishPolyline([...draftPoints, pt]);
        return;
      }
      setDraftPoints((prev) => [...prev, pt]);
      setCommandLog(
        `Polyline vertex (${pt.x}, ${pt.y}) added. Click start point to close or press Enter.`
      );
      return;
    }

    if (activeTool === 'arc') {
      if (draftPoints.length < 2) {
        const next = [...draftPoints, pt];
        setDraftPoints(next);
        setCommandLog(
          next.length === 1
            ? `Arc start (${pt.x}, ${pt.y}). Pick second point on arc curve.`
            : `Arc mid-point (${pt.x}, ${pt.y}). Pick arc end point.`
        );
      } else {
        const [p1, p2] = draftPoints;
        const arcGeom = computeThreePointArc(p1, p2, pt);
        if (arcGeom) {
          commitProjectChange((prev) => {
            const nextNodes = [...prev.geometry.nodes];
            const n1 = registerNode(nextNodes, p1);
            const n2 = registerNode(nextNodes, p2);
            const n3 = registerNode(nextNodes, pt);
            return {
              ...prev,
              geometry: {
                nodes: nextNodes,
                shapes: [
                  ...prev.geometry.shapes,
                  {
                    id: createUniqueShapeId(),
                    type: 'arc',
                    closed: false,
                    start: p1,
                    mid: p2,
                    end: pt,
                    ...arcGeom,
                    nodeIds: [n1.id, n2.id, n3.id],
                  },
                ],
              },
            };
          });
          setCommandLog(`3-Point Arc created (R = ${arcGeom.radius.toFixed(2)} m).`);
        }
        setDraftPoints([]);
      }
      return;
    }

    if (['line', 'rectangle', 'circle', 'roller_support', 'line_load'].includes(activeTool)) {
      if (draftPoints.length === 0) {
        setDraftPoints([pt]);
        setCommandLog(`Anchor (${pt.x} m, ${pt.y} m) locked. Pick second point.`);
      } else {
        const p1 = draftPoints[0];
        commitTwoPointShape(p1, pt);
        setDraftPoints([]);
      }
    }
  };

  const commitTwoPointShape = (p1, p2) => {
    if (activeTool === 'line') {
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (dist < 1e-4) return;
      commitProjectChange((prev) => {
        const nextNodes = [...prev.geometry.nodes];
        const n1 = registerNode(nextNodes, p1);
        const n2 = registerNode(nextNodes, p2);
        return {
          ...prev,
          geometry: {
            nodes: nextNodes,
            shapes: [
              ...prev.geometry.shapes,
              {
                id: createUniqueShapeId(),
                type: 'line',
                closed: false,
                start: p1,
                end: p2,
                length: dist,
                nodeIds: [n1.id, n2.id],
              },
            ],
          },
        };
      });
      setCommandLog(`Line segment created: L = ${dist.toFixed(2)} m`);
    } else if (activeTool === 'rectangle') {
      const w = Math.abs(p2.x - p1.x);
      const h = Math.abs(p2.y - p1.y);
      if (w < 1e-4 || h < 1e-4) return;

      const corners = [
        { x: Math.min(p1.x, p2.x), y: Math.min(p1.y, p2.y) },
        { x: Math.max(p1.x, p2.x), y: Math.min(p1.y, p2.y) },
        { x: Math.max(p1.x, p2.x), y: Math.max(p1.y, p2.y) },
        { x: Math.min(p1.x, p2.x), y: Math.max(p1.y, p2.y) },
      ];

      commitProjectChange((prev) => {
        const nextNodes = [...prev.geometry.nodes];
        const nodeIds = corners.map((c) => registerNode(nextNodes, c).id);
        return {
          ...prev,
          geometry: {
            nodes: nextNodes,
            shapes: [
              ...prev.geometry.shapes,
              {
                id: createUniqueShapeId(),
                type: 'rectangle',
                closed: true,
                points: corners,
                width: w,
                height: h,
                nodeIds,
              },
            ],
          },
        };
      });
      setCommandLog(`Closed Rectangle Domain created: ${w.toFixed(2)} m × ${h.toFixed(2)} m`);
    } else if (activeTool === 'circle') {
      const r = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (r < 1e-4) return;
      commitProjectChange((prev) => {
        const nextNodes = [...prev.geometry.nodes];
        const centerNode = registerNode(nextNodes, p1);
        return {
          ...prev,
          geometry: {
            nodes: nextNodes,
            shapes: [
              ...prev.geometry.shapes,
              {
                id: createUniqueShapeId(),
                type: 'circle',
                closed: true,
                center: p1,
                radius: r,
                nodeIds: [centerNode.id],
              },
            ],
          },
        };
      });
      setCommandLog(`Circular Hole created: R = ${r.toFixed(2)} m (Ø ${(r * 2).toFixed(2)} m)`);
    } else if (activeTool === 'roller_support') {
      commitProjectChange((prev) => ({
        ...prev,
        boundary_conditions: [
          ...prev.boundary_conditions,
          {
            id: createUniqueShapeId(),
            type: 'line_support',
            selection: { start: [p1.x, p1.y], end: [p2.x, p2.y], tolerance: 0.000001 },
            support_type: 'fixed',
            prescribed_displacement: { ux: 0.0, uy: 0.0 },
          },
        ],
      }));
      setCommandLog(`Line support added from (${p1.x},${p1.y}) to (${p2.x},${p2.y})`);
    } else if (activeTool === 'line_load') {
      commitProjectChange((prev) => ({
        ...prev,
        loads: {
          ...prev.loads,
          line_loads: [
            ...prev.loads.line_loads,
            {
              id: createUniqueShapeId(),
              selection: { start: [p1.x, p1.y], end: [p2.x, p2.y], tolerance: 0.000001 },
              load_type: 'uniform_line_load',
              qx: 0.0,
              qy: -10000.0,
              units: 'N/m',
              thickness_already_included: true,
            },
          ],
        },
      }));
      setCommandLog(
        `Uniform line load (-10000 N/m) applied along (${p1.x},${p1.y}) → (${p2.x},${p2.y})`
      );
    }
  };

  const handleTabSubmit = (e) => {
    e.preventDefault();
    const x = parseFloat(tabX);
    const y = parseFloat(tabY);
    if (!Number.isNaN(x) && !Number.isNaN(y)) {
      applyToolAtPoint({ x, y });
    }
    setTabEntryActive(false);
  };

  const handleCommandSubmit = (e) => {
    e.preventDefault();
    const raw = commandInput.trim();
    if (!raw) return;

    const coords = raw.match(/-?\d+(\.\d+)?/g);
    if (coords && coords.length >= 2) {
      applyToolAtPoint({ x: parseFloat(coords[0]), y: parseFloat(coords[1]) });
    } else {
      setCommandLog(`Invalid syntax "${raw}". Enter coordinates as X,Y (e.g. 4.0, 2.5).`);
    }
    setCommandInput('');
  };

  const activeAnchor = draftPoints[draftPoints.length - 1];
  let liveHud = null;
  if (viewMode === '2d' && activeAnchor) {
    const dx = cursorWorld.x - activeAnchor.x;
    const dy = cursorWorld.y - activeAnchor.y;
    const dist = Math.hypot(dx, dy);
    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angleDeg < 0) angleDeg += 360;

    const pStartScreen = toScreen(activeAnchor.x, activeAnchor.y);
    const pEndScreen = toScreen(cursorWorld.x, cursorWorld.y);
    const midX = (pStartScreen.sx + pEndScreen.sx) / 2;
    const midY = (pStartScreen.sy + pEndScreen.sy) / 2;

    let label = `L: ${dist.toFixed(2)} m   ∠ ${angleDeg.toFixed(1)}°`;
    if (activeTool === 'circle') {
      label = `R: ${dist.toFixed(2)} m   Ø: ${(dist * 2).toFixed(2)} m`;
    } else if (activeTool === 'rectangle') {
      label = `W: ${Math.abs(dx).toFixed(2)} m × H: ${Math.abs(dy).toFixed(2)} m`;
    }

    liveHud = {
      x: midX,
      y: midY - 26,
      label,
      pStartScreen,
      pEndScreen,
    };
  }

  const project3D = (x, y, z = 0) => {
    const yawRad = (orbit.yaw * Math.PI) / 180;
    const pitchRad = (orbit.pitch * Math.PI) / 180;
    const rx = x * Math.cos(yawRad) - z * Math.sin(yawRad);
    const rz = x * Math.sin(yawRad) + z * Math.cos(yawRad);
    const ry = y * Math.cos(pitchRad) - rz * Math.sin(pitchRad);
    return {
      sx: 380 + rx * 68,
      sy: 320 - ry * 68,
    };
  };

  // Prefer solveResult.nodes / elements when solved; otherwise generatedMesh
  const meshData = generatedMesh?.mesh || generatedMesh;
  const activeNodes = Array.isArray(solveResult?.nodes)
    ? solveResult.nodes
    : Array.isArray(meshData?.nodes)
    ? meshData.nodes
    : [];
  const activeElements = Array.isArray(solveResult?.elements)
    ? solveResult.elements
    : Array.isArray(meshData?.elements)
    ? meshData.elements
    : [];

  const backendNodesMap = useMemo(() => {
    const map = new Map();
    activeNodes.forEach((n, idx) => {
      const id = n.id ?? idx;
      const ux = n.ux ?? n.dx ?? (Array.isArray(n.displacement) ? n.displacement[0] : 0) ?? 0;
      const uy = n.uy ?? n.dy ?? (Array.isArray(n.displacement) ? n.displacement[1] : 0) ?? 0;
      map.set(id, { x: n.x, y: n.y, ux, uy, id });
    });
    return map;
  }, [activeNodes]);

  // Compute min/max stress across elements for contour coloring
  const stressRange = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const el of activeElements) {
      const s =
        el.von_mises ??
        el.von_mises_stress ??
        el.stress?.von_mises ??
        (typeof el.stress === 'number' ? el.stress : null);
      if (typeof s === 'number' && Number.isFinite(s)) {
        if (s < min) min = s;
        if (s > max) max = s;
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
    return { min, max };
  }, [activeElements]);

  const CLOSED_FILL = project.visualization.show_stress_contours
    ? 'rgba(56, 189, 248, 0.14)'
    : 'rgba(148, 163, 184, 0.08)';
  const STROKE_COLOR = '#38bdf8';

  const defScale = Number(project.visualization.deformation_scale ?? 1.0);

  return (
    <div
      style={{
        flex: 1,
        background: '#111215',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Top-Left CAD Viewport Readout */}
      <div
        className="mono-tag"
        style={{
          position: 'absolute',
          top: '10px',
          left: '12px',
          zIndex: 10,
          fontSize: '11px',
          color: '#9ca3af',
          background: 'rgba(17,18,21,0.88)',
          border: '1px solid #2a2c32',
          padding: '4px 10px',
          borderRadius: '4px',
          pointerEvents: 'none',
        }}
      >
        [
        {showBackendSvgView
          ? 'Backend Render · SVG Plot'
          : viewMode === '2d'
          ? solveResult
            ? `2D FEA Solved · Scale ${defScale}x`
            : 'Top · 2D CAD + Mesh Overlay'
          : `3D Orbit · Yaw ${Math.round(orbit.yaw)}° Pitch ${Math.round(orbit.pitch)}°`}
        ] · Tool: {activeTool.toUpperCase()}
      </div>

      {/* Top-Right Viewport Layer Switcher */}
      <div
        style={{
          position: 'absolute',
          top: '10px',
          right: '12px',
          zIndex: 10,
          display: 'flex',
          gap: '6px',
        }}
      >
        {generatedMesh?.visualization?.svg && (
          <div
            style={{
              display: 'flex',
              background: '#18191c',
              padding: '2px',
              borderRadius: '4px',
              border: '1px solid #30333b',
            }}
          >
            <button
              onClick={() => setShowBackendSvgView(false)}
              style={{
                padding: '4px 9px',
                borderRadius: '3px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: !showBackendSvgView ? '#0066cc' : 'transparent',
                color: !showBackendSvgView ? '#ffffff' : '#9ca3af',
              }}
            >
              <Layers size={12} /> CAD Overlay
            </button>
            <button
              onClick={() => setShowBackendSvgView(true)}
              style={{
                padding: '4px 9px',
                borderRadius: '3px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: showBackendSvgView ? '#0066cc' : 'transparent',
                color: showBackendSvgView ? '#ffffff' : '#9ca3af',
              }}
            >
              <FileImage size={12} /> Backend SVG
            </button>
          </div>
        )}

        <button
          onClick={() => setOrbit({ yaw: -32, pitch: 24 })}
          title="Reset Isometric View"
          style={{
            padding: '5px 10px',
            borderRadius: '4px',
            background: '#1e2025',
            border: '1px solid #30333b',
            color: '#e4e4e7',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <RotateCcw size={12} /> ISO
        </button>
      </div>

      {/* Tab-Key Exact Input Box */}
      {tabEntryActive && (
        <form
          onSubmit={handleTabSubmit}
          style={{
            position: 'absolute',
            top: '48px',
            left: '12px',
            zIndex: 20,
            background: '#1e2025',
            border: '1px solid #38bdf8',
            borderRadius: '4px',
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#fff',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
          }}
        >
          <span>X:</span>
          <input
            ref={xInputRef}
            value={tabX}
            onChange={(e) => setTabX(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                yInputRef.current?.focus();
              }
            }}
            style={coordInputStyle}
          />
          <span>Y:</span>
          <input
            ref={yInputRef}
            value={tabY}
            onChange={(e) => setTabY(e.target.value)}
            style={coordInputStyle}
          />
          <button
            type="submit"
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              background: '#0066cc',
              color: '#fff',
              fontSize: '11px',
            }}
          >
            OK
          </button>
        </form>
      )}

      {/* Backend Returned SVG View Mode */}
      {showBackendSvgView && generatedMesh?.visualization?.svg ? (
        <div
          style={{
            flex: 1,
            display: 'grid',
            placeItems: 'center',
            padding: '48px 20px 20px',
            overflow: 'auto',
            background: '#0d0e11',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '6px',
              padding: '12px',
              border: '1px solid #2a2c32',
              maxWidth: '100%',
              maxHeight: '100%',
              overflow: 'auto',
            }}
            dangerouslySetInnerHTML={{ __html: generatedMesh.visualization.svg }}
          />
        </div>
      ) : (
        /* Interactive Precision SVG CAD Canvas */
        <svg
          ref={svgRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          style={{
            width: '100%',
            flex: 1,
            cursor: viewMode === '3d' ? 'grab' : 'crosshair',
            touchAction: 'none',
          }}
        >
          <defs>
            <pattern
              id="cadMinorGrid"
              width={SCALE / 4}
              height={SCALE / 4}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${SCALE / 4} 0 L 0 0 0 ${SCALE / 4}`}
                fill="none"
                stroke="rgba(255,255,255,0.035)"
                strokeWidth="1"
              />
            </pattern>
            <pattern id="cadMajorGrid" width={SCALE} height={SCALE} patternUnits="userSpaceOnUse">
              <rect width={SCALE} height={SCALE} fill="url(#cadMinorGrid)" />
              <path
                d={`M ${SCALE} 0 L 0 0 0 ${SCALE}`}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {viewMode === '2d' ? (
            <>
              <rect width="100%" height="100%" fill="url(#cadMajorGrid)" />

              {/* World Origin Axes */}
              <line
                x1={ORIGIN_X}
                y1={ORIGIN_Y}
                x2={ORIGIN_X + 640}
                y2={ORIGIN_Y}
                stroke="rgba(239, 68, 68, 0.7)"
                strokeWidth="1.5"
              />
              <line
                x1={ORIGIN_X}
                y1={ORIGIN_Y}
                x2={ORIGIN_X}
                y2={ORIGIN_Y - 400}
                stroke="rgba(34, 197, 94, 0.7)"
                strokeWidth="1.5"
              />
              <text
                x={ORIGIN_X - 18}
                y={ORIGIN_Y + 14}
                fill="#6b7280"
                fontSize="10"
                fontFamily="JetBrains Mono"
              >
                0,0
              </text>

              {/* Committed Geometry Shapes */}
              {project.geometry.shapes.map((shape) => {
                if (shape.type === 'line') {
                  const s1 = toScreen(shape.start.x, shape.start.y);
                  const s2 = toScreen(shape.end.x, shape.end.y);
                  return (
                    <line
                      key={shape.id}
                      x1={s1.sx}
                      y1={s1.sy}
                      x2={s2.sx}
                      y2={s2.sy}
                      stroke={STROKE_COLOR}
                      strokeWidth="2"
                    />
                  );
                }

                if (shape.type === 'rectangle' || shape.type === 'polyline') {
                  const screenPts = shape.points.map((p) => toScreen(p.x, p.y));
                  const ptsAttr = screenPts.map((p) => `${p.sx},${p.sy}`).join(' ');
                  if (shape.closed) {
                    return (
                      <polygon
                        key={shape.id}
                        points={ptsAttr}
                        fill={shape.isHole ? '#111215' : CLOSED_FILL}
                        stroke={shape.isHole ? '#f43f5e' : STROKE_COLOR}
                        strokeDasharray={shape.isHole ? '5 3' : undefined}
                        strokeWidth="2"
                      />
                    );
                  }
                  return (
                    <polyline
                      key={shape.id}
                      points={ptsAttr}
                      fill="none"
                      stroke={STROKE_COLOR}
                      strokeWidth="2"
                    />
                  );
                }

                if (shape.type === 'circle') {
                  const c = toScreen(shape.center.x, shape.center.y);
                  return (
                    <circle
                      key={shape.id}
                      cx={c.sx}
                      cy={c.sy}
                      r={shape.radius * SCALE}
                      fill="#111215"
                      stroke="#f43f5e"
                      strokeDasharray="5 3"
                      strokeWidth="2"
                    />
                  );
                }

                if (shape.type === 'arc') {
                  const s1 = toScreen(shape.start.x, shape.start.y);
                  const s3 = toScreen(shape.end.x, shape.end.y);
                  const rPx = shape.radius * SCALE;
                  const dPath = `M ${s1.sx} ${s1.sy} A ${rPx} ${rPx} 0 ${shape.largeArcFlag} ${shape.sweepFlag} ${s3.sx} ${s3.sy}`;
                  return (
                    <path
                      key={shape.id}
                      d={dPath}
                      fill="none"
                      stroke={STROKE_COLOR}
                      strokeWidth="2"
                    />
                  );
                }

                return null;
              })}

              {/* Undeformed T3 Mesh + Optional Stress Contours */}
              {project.visualization.show_mesh &&
                activeElements.length > 0 &&
                backendNodesMap.size > 0 &&
                activeElements.map((el, idx) => {
                  const conn = el.nodes || el.connectivity || el;
                  if (!Array.isArray(conn)) return null;

                  const screenVerts = conn
                    .map((nodeId) => {
                      const n = backendNodesMap.get(nodeId);
                      if (!n) return null;
                      return toScreen(n.x, n.y);
                    })
                    .filter(Boolean);

                  if (screenVerts.length < 2) return null;
                  const ptsAttr = screenVerts.map((v) => `${v.sx},${v.sy}`).join(' ');

                  let fillColor = 'rgba(56, 189, 248, 0.05)';
                  if (project.visualization.show_stress_contours && stressRange) {
                    const s =
                      el.von_mises ??
                      el.von_mises_stress ??
                      el.stress?.von_mises ??
                      (typeof el.stress === 'number' ? el.stress : null);
                    if (typeof s === 'number' && Number.isFinite(s)) {
                      const denom = stressRange.max - stressRange.min;
                      const t = denom > 1e-12 ? (s - stressRange.min) / denom : 0.5;
                      fillColor = stressToHeatColor(t);
                    }
                  }

                  return (
                    <g key={`mesh_el_${el.id ?? idx}`}>
                      <polygon
                        points={ptsAttr}
                        fill={fillColor}
                        stroke="rgba(148, 163, 184, 0.45)"
                        strokeWidth="0.9"
                      />
                      {project.visualization.show_element_ids && (() => {
                        const cx =
                          screenVerts.reduce((acc, v) => acc + v.sx, 0) / screenVerts.length;
                        const cy =
                          screenVerts.reduce((acc, v) => acc + v.sy, 0) / screenVerts.length;
                        return (
                          <text
                            x={cx}
                            y={cy}
                            textAnchor="middle"
                            fill="#64748b"
                            fontSize="8.5"
                            fontFamily="JetBrains Mono"
                          >
                            E{el.id ?? idx}
                          </text>
                        );
                      })()}
                    </g>
                  );
                })}

              {/* Deformed Mesh Overlay (when solveResult is available & show_deformed_shape is enabled) */}
              {solveResult &&
                project.visualization.show_deformed_shape &&
                activeElements.length > 0 &&
                backendNodesMap.size > 0 &&
                activeElements.map((el, idx) => {
                  const conn = el.nodes || el.connectivity || el;
                  if (!Array.isArray(conn)) return null;

                  const defVerts = conn
                    .map((nodeId) => {
                      const n = backendNodesMap.get(nodeId);
                      if (!n) return null;
                      return toScreen(n.x + n.ux * defScale, n.y + n.uy * defScale);
                    })
                    .filter(Boolean);

                  if (defVerts.length < 2) return null;
                  const ptsAttr = defVerts.map((v) => `${v.sx},${v.sy}`).join(' ');

                  return (
                    <polygon
                      key={`def_el_${el.id ?? idx}`}
                      points={ptsAttr}
                      fill="none"
                      stroke="#facc15"
                      strokeWidth="1.1"
                      strokeOpacity="0.85"
                    />
                  );
                })}

              {/* Backend Mesh Nodes */}
              {project.visualization.show_mesh &&
                project.visualization.show_node_ids &&
                Array.from(backendNodesMap.values()).map((n) => {
                  const s = toScreen(n.x, n.y);
                  return (
                    <g key={`mnode_${n.id}`}>
                      <circle cx={s.sx} cy={s.sy} r="2" fill="#38bdf8" />
                      <text
                        x={s.sx + 4}
                        y={s.sy - 3}
                        fill="#94a3b8"
                        fontSize="8.5"
                        fontFamily="JetBrains Mono"
                      >
                        {n.id}
                      </text>
                    </g>
                  );
                })}

              {/* Backend Resolved Supports */}
              {project.visualization.show_boundary_conditions &&
                Array.isArray(generatedMesh?.supports) &&
                generatedMesh.supports.map((sup, idx) => {
                  const n = backendNodesMap.get(sup.node_id);
                  if (!n) return null;
                  const s = toScreen(n.x, n.y);
                  const isPinned = sup.fix_x && sup.fix_y;
                  return (
                    <g key={`bsup_${idx}`}>
                      <polygon
                        points={`${s.sx},${s.sy} ${s.sx - 8},${s.sy + 14} ${s.sx + 8},${s.sy + 14}`}
                        fill={isPinned ? '#c084fc' : '#4ade80'}
                        opacity="0.9"
                      />
                      {!isPinned && (
                        <line
                          x1={s.sx - 9}
                          y1={s.sy + 17}
                          x2={s.sx + 9}
                          y2={s.sy + 17}
                          stroke="#4ade80"
                          strokeWidth="2"
                        />
                      )}
                    </g>
                  );
                })}

              {/* Solver Reaction Vectors */}
              {solveResult &&
                Array.isArray(solveResult.reactions) &&
                solveResult.reactions.map((rxn, idx) => {
                  const n = backendNodesMap.get(rxn.node_id);
                  if (!n) return null;
                  const fx = rxn.rx ?? rxn.fx ?? 0;
                  const fy = rxn.ry ?? rxn.fy ?? 0;
                  const mag = Math.hypot(fx, fy);
                  if (mag < 1e-6) return null;

                  const s = toScreen(n.x, n.y);
                  const ux = fx / mag;
                  const uy = fy / mag;
                  const len = 24;
                  return (
                    <g key={`rxn_${idx}`}>
                      <line
                        x1={s.sx - ux * len}
                        y1={s.sy + uy * len}
                        x2={s.sx}
                        y2={s.sy}
                        stroke="#34d399"
                        strokeWidth="2"
                      />
                      <circle cx={s.sx} cy={s.sy} r="3" fill="#34d399" />
                    </g>
                  );
                })}

              {/* Backend Resolved Nodal Force Vectors */}
              {project.visualization.show_load_vectors &&
                Array.isArray(generatedMesh?.force_vector) &&
                Array.from(backendNodesMap.values()).map((n) => {
                  const fx = generatedMesh.force_vector[n.id * 2] || 0;
                  const fy = generatedMesh.force_vector[n.id * 2 + 1] || 0;
                  const mag = Math.hypot(fx, fy);
                  if (mag < 1e-9) return null;

                  const s = toScreen(n.x, n.y);
                  const ux = fx / mag;
                  const uy = fy / mag;
                  const arrowLen = 28;
                  const x2 = s.sx + ux * arrowLen;
                  const y2 = s.sy - uy * arrowLen;

                  return (
                    <g key={`fvec_${n.id}`}>
                      <line
                        x1={s.sx}
                        y1={s.sy}
                        x2={x2}
                        y2={y2}
                        stroke="#fbbf24"
                        strokeWidth="2"
                      />
                      <circle cx={x2} cy={y2} r="3" fill="#fbbf24" />
                    </g>
                  );
                })}

              {/* Draft Vertices / Nodes */}
              {project.geometry.nodes.map((node) => {
                const s = toScreen(node.x, node.y);
                return (
                  <g key={node.id}>
                    <rect
                      x={s.sx - 2.5}
                      y={s.sy - 2.5}
                      width="5"
                      height="5"
                      fill="#ffffff"
                      stroke="#111215"
                      strokeWidth="1"
                    />
                    {project.visualization.show_node_ids && !backendNodesMap.size && (
                      <text
                        x={s.sx + 6}
                        y={s.sy - 5}
                        fill="#9ca3af"
                        fontSize="10"
                        fontFamily="JetBrains Mono"
                      >
                        N{node.id}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Input Supports (Before Mesh Generation) */}
              {project.visualization.show_boundary_conditions &&
                !generatedMesh?.supports &&
                project.boundary_conditions.map((bc) => {
                  if (bc.type === 'point_support') {
                    const s = toScreen(bc.location[0], bc.location[1]);
                    return (
                      <polygon
                        key={`bc_${bc.id}`}
                        points={`${s.sx},${s.sy} ${s.sx - 9},${s.sy + 15} ${s.sx + 9},${s.sy + 15}`}
                        fill="#c084fc"
                      />
                    );
                  }
                  if (bc.type === 'line_support') {
                    const s1 = toScreen(bc.selection.start[0], bc.selection.start[1]);
                    const s2 = toScreen(bc.selection.end[0], bc.selection.end[1]);
                    return (
                      <line
                        key={`bc_${bc.id}`}
                        x1={s1.sx}
                        y1={s1.sy + 5}
                        x2={s2.sx}
                        y2={s2.sy + 5}
                        stroke="#4ade80"
                        strokeWidth="3.5"
                        strokeDasharray="6 4"
                      />
                    );
                  }
                  return null;
                })}

              {/* Input Load Vectors (Before Mesh Generation) */}
              {project.visualization.show_load_vectors && !generatedMesh?.force_vector && (
                <>
                  {project.loads.point_loads.map((pl) => {
                    const s = toScreen(pl.location[0], pl.location[1]);
                    return (
                      <g key={`pl_${pl.id}`}>
                        <line
                          x1={s.sx}
                          y1={s.sy - 36}
                          x2={s.sx}
                          y2={s.sy - 2}
                          stroke="#fbbf24"
                          strokeWidth="2"
                        />
                        <polygon
                          points={`${s.sx},${s.sy - 2} ${s.sx - 4},${s.sy - 10} ${s.sx + 4},${s.sy - 10}`}
                          fill="#fbbf24"
                        />
                      </g>
                    );
                  })}

                  {project.loads.line_loads.map((ll) => {
                    const s1 = toScreen(ll.selection.start[0], ll.selection.start[1]);
                    const s2 = toScreen(ll.selection.end[0], ll.selection.end[1]);
                    return (
                      <g key={`ll_${ll.id}`}>
                        <line
                          x1={s1.sx}
                          y1={s1.sy - 24}
                          x2={s2.sx}
                          y2={s2.sy - 24}
                          stroke="#f87171"
                          strokeWidth="1.8"
                        />
                        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                          const ax = s1.sx + (s2.sx - s1.sx) * t;
                          const ay = s1.sy + (s2.sy - s1.sy) * t;
                          return (
                            <line
                              key={t}
                              x1={ax}
                              y1={ay - 24}
                              x2={ax}
                              y2={ay - 2}
                              stroke="#f87171"
                              strokeWidth="1.5"
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                </>
              )}

              {/* Live Rubber-Band Draft Preview */}
              {draftPoints.length > 0 && (
                <g>
                  {activeTool === 'polyline' && draftPoints.length > 1 && (
                    <polyline
                      points={draftPoints
                        .map((p) => `${toScreen(p.x, p.y).sx},${toScreen(p.x, p.y).sy}`)
                        .join(' ')}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2"
                    />
                  )}

                  {activeTool === 'rectangle' && (
                    <rect
                      x={Math.min(
                        toScreen(draftPoints[0].x, draftPoints[0].y).sx,
                        toScreen(cursorWorld.x, cursorWorld.y).sx
                      )}
                      y={Math.min(
                        toScreen(draftPoints[0].x, draftPoints[0].y).sy,
                        toScreen(cursorWorld.x, cursorWorld.y).sy
                      )}
                      width={Math.abs(
                        toScreen(cursorWorld.x, cursorWorld.y).sx -
                          toScreen(draftPoints[0].x, draftPoints[0].y).sx
                      )}
                      height={Math.abs(
                        toScreen(cursorWorld.x, cursorWorld.y).sy -
                          toScreen(draftPoints[0].x, draftPoints[0].y).sy
                      )}
                      fill={CLOSED_FILL}
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />
                  )}

                  {activeTool === 'circle' && (
                    <circle
                      cx={toScreen(draftPoints[0].x, draftPoints[0].y).sx}
                      cy={toScreen(draftPoints[0].x, draftPoints[0].y).sy}
                      r={
                        Math.hypot(
                          cursorWorld.x - draftPoints[0].x,
                          cursorWorld.y - draftPoints[0].y
                        ) * SCALE
                      }
                      fill="#111215"
                      stroke="#f43f5e"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />
                  )}

                  {activeTool === 'arc' &&
                    draftPoints.length === 2 &&
                    (() => {
                      const previewArc = computeThreePointArc(
                        draftPoints[0],
                        draftPoints[1],
                        cursorWorld
                      );
                      if (!previewArc) return null;
                      const s1 = toScreen(draftPoints[0].x, draftPoints[0].y);
                      const s3 = toScreen(cursorWorld.x, cursorWorld.y);
                      const rPx = previewArc.radius * SCALE;
                      return (
                        <path
                          d={`M ${s1.sx} ${s1.sy} A ${rPx} ${rPx} 0 ${previewArc.largeArcFlag} ${previewArc.sweepFlag} ${s3.sx} ${s3.sy}`}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="2"
                          strokeDasharray="5 4"
                        />
                      );
                    })()}

                  {liveHud && (
                    <>
                      <line
                        x1={liveHud.pStartScreen.sx}
                        y1={liveHud.pStartScreen.sy}
                        x2={liveHud.pEndScreen.sx}
                        y2={liveHud.pEndScreen.sy}
                        stroke="#facc15"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />

                      <g transform={`translate(${liveHud.x - 68}, ${liveHud.y - 12})`}>
                        <rect
                          width="136"
                          height="22"
                          rx="3"
                          fill="#18191c"
                          stroke="#38bdf8"
                          strokeWidth="1"
                        />
                        <text
                          x="68"
                          y="14"
                          textAnchor="middle"
                          fill="#f4f4f5"
                          fontSize="10.5"
                          fontFamily="JetBrains Mono"
                          fontWeight="500"
                        >
                          {liveHud.label}
                        </text>
                      </g>
                    </>
                  )}
                </g>
              )}

              {/* AutoCAD Crosshair & Aperture Box */}
              {(() => {
                const cur = toScreen(cursorWorld.x, cursorWorld.y);
                return (
                  <g pointerEvents="none">
                    <line
                      x1={cur.sx - 14}
                      y1={cur.sy}
                      x2={cur.sx + 14}
                      y2={cur.sy}
                      stroke="#e4e4e7"
                      strokeWidth="1"
                    />
                    <line
                      x1={cur.sx}
                      y1={cur.sy - 14}
                      x2={cur.sx}
                      y2={cur.sy + 14}
                      stroke="#e4e4e7"
                      strokeWidth="1"
                    />
                    <rect
                      x={cur.sx - 4}
                      y={cur.sy - 4}
                      width="8"
                      height="8"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                    />
                  </g>
                );
              })()}
            </>
          ) : (
            /* 3D ORBIT VIEWPORT */
            <g>
              {project.geometry.shapes.length === 0 ? (
                <text
                  x="50%"
                  y="50%"
                  textAnchor="middle"
                  fill="#6b7280"
                  fontSize="13"
                  fontFamily="JetBrains Mono"
                >
                  No 2D geometry drafted yet. Switch to 2D CAD to draw shapes.
                </text>
              ) : (
                project.geometry.shapes.map((shape) => {
                  if (shape.type === 'line') {
                    const p1 = project3D(shape.start.x, shape.start.y, 0);
                    const p2 = project3D(shape.end.x, shape.end.y, 0);
                    return (
                      <line
                        key={`3d_${shape.id}`}
                        x1={p1.sx}
                        y1={p1.sy}
                        x2={p2.sx}
                        y2={p2.sy}
                        stroke={STROKE_COLOR}
                        strokeWidth="2.5"
                      />
                    );
                  }

                  if (shape.type === 'rectangle' || shape.type === 'polyline') {
                    const front = shape.points.map((p) => project3D(p.x, p.y, 0.25));
                    const back = shape.points.map((p) => project3D(p.x, p.y, -0.25));
                    return (
                      <g key={`3d_${shape.id}`}>
                        {shape.closed && (
                          <polygon
                            points={back.map((p) => `${p.sx},${p.sy}`).join(' ')}
                            fill="rgba(56,189,248,0.08)"
                            stroke="rgba(56,189,248,0.4)"
                            strokeWidth="1.2"
                          />
                        )}
                        {front.map((fp, i) => (
                          <line
                            key={i}
                            x1={fp.sx}
                            y1={fp.sy}
                            x2={back[i].sx}
                            y2={back[i].sy}
                            stroke="rgba(56,189,248,0.45)"
                            strokeWidth="1.2"
                          />
                        ))}
                        {shape.closed ? (
                          <polygon
                            points={front.map((p) => `${p.sx},${p.sy}`).join(' ')}
                            fill={CLOSED_FILL}
                            stroke={STROKE_COLOR}
                            strokeWidth="2"
                          />
                        ) : (
                          <polyline
                            points={front.map((p) => `${p.sx},${p.sy}`).join(' ')}
                            fill="none"
                            stroke={STROKE_COLOR}
                            strokeWidth="2"
                          />
                        )}
                      </g>
                    );
                  }

                  if (shape.type === 'circle') {
                    const segments = 32;
                    const pts = Array.from({ length: segments }, (_, i) => {
                      const theta = (i / segments) * 2 * Math.PI;
                      return {
                        x: shape.center.x + shape.radius * Math.cos(theta),
                        y: shape.center.y + shape.radius * Math.sin(theta),
                      };
                    });
                    const front = pts.map((p) => project3D(p.x, p.y, 0.25));
                    const back = pts.map((p) => project3D(p.x, p.y, -0.25));
                    return (
                      <g key={`3d_${shape.id}`}>
                        <polygon
                          points={back.map((p) => `${p.sx},${p.sy}`).join(' ')}
                          fill="none"
                          stroke="rgba(244,63,94,0.35)"
                          strokeWidth="1.2"
                        />
                        <polygon
                          points={front.map((p) => `${p.sx},${p.sy}`).join(' ')}
                          fill="rgba(244,63,94,0.12)"
                          stroke="#f43f5e"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  }

                  return null;
                })
              )}
            </g>
          )}
        </svg>
      )}

      {/* Backend Error Banner */}
      {backendError && (
        <div
          style={{
            padding: '7px 12px',
            background: 'rgba(239, 68, 68, 0.14)',
            borderTop: '1px solid rgba(239, 68, 68, 0.4)',
            color: '#f87171',
            fontSize: '11.5px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {backendError}
        </div>
      )}

      {/* Backend Mesh / Solver Status Bar */}
      {(meshData || solveResult) && !backendError && (
        <div
          style={{
            padding: '7px 12px',
            background: solveResult ? 'rgba(56, 189, 248, 0.12)' : 'rgba(34, 197, 94, 0.12)',
            borderTop: solveResult
              ? '1px solid rgba(56, 189, 248, 0.35)'
              : '1px solid rgba(34, 197, 94, 0.35)',
            color: solveResult ? '#38bdf8' : '#4ade80',
            fontSize: '11.5px',
            fontFamily: 'var(--font-mono)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span>
            {solveResult
              ? `2D SOLVED (${solveResult.analysis_status}) · Nodes: ${
                  solveResult.nodes?.length ?? 0
                } · Elements: ${solveResult.elements?.length ?? 0} · edge = ${Number(
                  solveResult.used_edge_length ?? meshData?.used_edge_length ?? 0
                ).toFixed(3)} m`
              : `MESH GENERATED · Nodes: ${
                  meshData.node_count ?? meshData.nodes?.length ?? 0
                } · Elements (T3): ${
                  meshData.element_count ?? meshData.elements?.length ?? 0
                } · edge = ${Number(
                  meshData.used_edge_length ?? meshData.target_mesh_size ?? 0
                ).toFixed(3)} m`}
          </span>
          <span>
            {solveResult
              ? `Reactions: ${solveResult.reactions?.length ?? 0}`
              : `Supports: ${generatedMesh?.supports?.length ?? 0}`}
          </span>
        </div>
      )}

      {/* AutoCAD Bottom Command Bar */}
      <div
        style={{
          background: '#18191c',
          borderTop: '1px solid #2a2c32',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '12px',
        }}
      >
        <form
          onSubmit={handleCommandSubmit}
          style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <span className="mono-tag" style={{ color: '#38bdf8', fontSize: '11px' }}>
            Command:
          </span>
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder={commandLog}
            style={{
              flex: 1,
              background: '#111215',
              border: '1px solid #2e3138',
              borderRadius: '4px',
              padding: '5px 10px',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              outline: 'none',
            }}
          />
        </form>

        <div
          className="mono-tag"
          style={{
            color: '#d4d4d8',
            fontSize: '11px',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          X: {cursorWorld.x.toFixed(2)} m · Y: {cursorWorld.y.toFixed(2)} m · [TAB: Direct Entry]
        </div>
      </div>
    </div>
  );
}

const coordInputStyle = {
  width: '64px',
  background: '#111215',
  border: '1px solid #32353e',
  borderRadius: '4px',
  padding: '4px 6px',
  color: '#fff',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
};