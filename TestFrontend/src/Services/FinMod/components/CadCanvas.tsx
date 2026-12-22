import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveTool,
  Hole2D,
  MeshResult,
  NodalLoad,
  Point2D,
  SolveAnalysisResponse,
  SolveNodalResult,
  SupportBC,
} from '../finmodTypes';

interface CadCanvasProps {
  activeTool: ActiveTool;
  gridSpacing: number;
  gridSnap: boolean;
  vertexSnap: boolean;
  ortho: boolean;
  outerLoop: Point2D[];
  holes: Hole2D[];
  supports: SupportBC[];
  loads: NodalLoad[];
  meshData?: MeshResult | null;
  solveData?: SolveAnalysisResponse | null;
  onCursorMove: (pt: Point2D) => void;
  onZoomChange: (zoom: number) => void;
  onSetOuterLoop: (pts: Point2D[]) => void;
  onAddHole: (hole: Hole2D) => void;
  onAddSupport: (pos: Point2D) => void;
  onAddLoad: (pos: Point2D) => void;
  onNotify: (msg: string) => void;
}

function stressToColor(value: number, min: number, max: number): string {
  const span = max - min;
  const t = span <= 1e-12 ? 0.5 : Math.max(0, Math.min(1, (value - min) / span));
  // Classic FEA rainbow: blue (240deg) -> cyan -> green -> yellow -> red (0deg)
  const hue = (1 - t) * 240;
  return `hsla(${hue.toFixed(0)}, 85%, 52%, 0.78)`;
}

export function CadCanvas({
  activeTool,
  gridSpacing,
  gridSnap,
  vertexSnap,
  ortho,
  outerLoop,
  holes,
  supports,
  loads,
  meshData,
  solveData,
  onCursorMove,
  onZoomChange,
  onSetOuterLoop,
  onAddHole,
  onAddSupport,
  onAddLoad,
  onNotify,
}: CadCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(40);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point2D>({ x: 0, y: 0 });
  const [cursorWorld, setCursorWorld] = useState<Point2D>({ x: 0, y: 0 });
  const [draftPoints, setDraftPoints] = useState<Point2D[]>([]);

  const [showStress, setShowStress] = useState(true);
  const [deformScale, setDeformScale] = useState(1);

  useEffect(() => {
    setDraftPoints([]);
  }, [activeTool]);

  const meshNodeMap = useMemo(() => {
    const map = new Map<number, Point2D>();
    if (!meshData?.nodes) return map;
    for (const n of meshData.nodes) {
      map.set(n.id, { x: n.x, y: n.y });
    }
    return map;
  }, [meshData]);

  const solveNodeMap = useMemo(() => {
    const map = new Map<number, SolveNodalResult>();
    if (!solveData?.nodes) return map;
    for (const n of solveData.nodes) {
      map.set(n.id, n);
    }
    return map;
  }, [solveData]);

  const toWorld = (clientX: number, clientY: number): Point2D => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const cx = rect.width / 2 + pan.x;
    const cy = rect.height / 2 + pan.y;
    let wx = (clientX - rect.left - cx) / zoom;
    let wy = -(clientY - rect.top - cy) / zoom;

    if (vertexSnap && outerLoop.length > 0) {
      for (const v of outerLoop) {
        if (Math.hypot(wx - v.x, wy - v.y) < 12 / zoom) {
          return { x: v.x, y: v.y };
        }
      }
    }

    if (gridSnap) {
      wx = Math.round(wx / gridSpacing) * gridSpacing;
      wy = Math.round(wy / gridSpacing) * gridSpacing;
    }

    if (ortho && draftPoints.length > 0) {
      const anchor = draftPoints[draftPoints.length - 1];
      if (Math.abs(wx - anchor.x) >= Math.abs(wy - anchor.y)) {
        wy = anchor.y;
      } else {
        wx = anchor.x;
      }
    }

    return { x: Number(wx.toFixed(3)), y: Number(wy.toFixed(3)) };
  };

  const toScreen = (pt: Point2D): Point2D => {
    const rect = svgRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 800;
    const h = rect?.height ?? 600;
    return {
      x: w / 2 + pan.x + pt.x * zoom,
      y: h / 2 + pan.y - pt.y * zoom,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextZoom = Math.max(8, Math.min(200, zoom * factor));
    setZoom(nextZoom);
    onZoomChange(nextZoom);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    const pt = toWorld(e.clientX, e.clientY);

    if (activeTool === 'rectangle') {
      if (draftPoints.length === 0) {
        setDraftPoints([pt]);
      } else {
        const p1 = draftPoints[0];
        onSetOuterLoop([
          { x: p1.x, y: p1.y },
          { x: pt.x, y: p1.y },
          { x: pt.x, y: pt.y },
          { x: p1.x, y: pt.y },
        ]);
        setDraftPoints([]);
      }
    } else if (activeTool === 'polyline') {
      if (
        draftPoints.length >= 3 &&
        Math.hypot(pt.x - draftPoints[0].x, pt.y - draftPoints[0].y) < gridSpacing * 0.5
      ) {
        onSetOuterLoop(draftPoints);
        setDraftPoints([]);
      } else {
        setDraftPoints((prev) => [...prev, pt]);
      }
    } else if (activeTool === 'circle_hole') {
      if (draftPoints.length === 0) {
        setDraftPoints([pt]);
      } else {
        const center = draftPoints[0];
        const radius = Math.hypot(pt.x - center.x, pt.y - center.y);
        if (radius > 0.01) {
          onAddHole({
            id: `hole_${Date.now()}`,
            type: 'circle',
            center,
            radius: Number(radius.toFixed(3)),
          });
        } else {
          onNotify('Hole radius must be greater than zero.');
        }
        setDraftPoints([]);
      }
    } else if (activeTool === 'polygon_hole') {
      if (
        draftPoints.length >= 3 &&
        Math.hypot(pt.x - draftPoints[0].x, pt.y - draftPoints[0].y) < gridSpacing * 0.5
      ) {
        onAddHole({
          id: `hole_${Date.now()}`,
          type: 'polygon',
          points: draftPoints,
        });
        setDraftPoints([]);
      } else {
        setDraftPoints((prev) => [...prev, pt]);
      }
    } else if (activeTool === 'support') {
      onAddSupport(pt);
    } else if (activeTool === 'load') {
      onAddLoad(pt);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    const pt = toWorld(e.clientX, e.clientY);
    setCursorWorld(pt);
    onCursorMove(pt);
  };

  const handleMouseUp = () => setIsPanning(false);

  const origin = toScreen({ x: 0, y: 0 });
  const outerStr = outerLoop
    .map((p) => {
      const s = toScreen(p);
      return `${s.x},${s.y}`;
    })
    .join(' ');

  const vmMin = solveData?.summary?.von_mises_range_elements?.min ?? 0;
  const vmMax = solveData?.summary?.von_mises_range_elements?.max ?? 0;

  return (
    <div
      className="flex-1 h-full relative bg-[#0F1115] overflow-hidden select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg
        ref={svgRef}
        className="w-full h-full cursor-crosshair"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          <pattern
            id="cad-grid"
            width={zoom * gridSpacing}
            height={zoom * gridSpacing}
            patternUnits="userSpaceOnUse"
            x={origin.x % (zoom * gridSpacing)}
            y={origin.y % (zoom * gridSpacing)}
          >
            <path
              d={`M ${zoom * gridSpacing} 0 L 0 0 0 ${zoom * gridSpacing}`}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Grid */}
        <rect width="100%" height="100%" fill="url(#cad-grid)" />

        {/* Origin Crosshair */}
        <line x1={0} y1={origin.y} x2="100%" y2={origin.y} stroke="rgba(239,68,68,0.35)" strokeWidth="1" />
        <line x1={origin.x} y1={0} x2={origin.x} y2="100%" stroke="rgba(34,197,94,0.35)" strokeWidth="1" />

        {/* Outer Loop */}
        {outerLoop.length >= 3 && (
          <polygon
            points={outerStr}
            fill="rgba(43,112,250,0.08)"
            stroke="#2B70FA"
            strokeWidth={solveData ? '1.2' : '2'}
            strokeDasharray={solveData ? '4 3' : undefined}
          />
        )}

        {/* Holes */}
        {holes.map((h) => {
          if (h.type === 'circle') {
            const c = toScreen(h.center);
            return (
              <circle
                key={h.id}
                cx={c.x}
                cy={c.y}
                r={h.radius * zoom}
                fill="#0F1115"
                stroke="#F59E0B"
                strokeWidth="1.5"
              />
            );
          }
          const pts = h.points
            .map((p) => {
              const s = toScreen(p);
              return `${s.x},${s.y}`;
            })
            .join(' ');
          return (
            <polygon
              key={h.id}
              points={pts}
              fill="#0F1115"
              stroke="#F59E0B"
              strokeWidth="1.5"
            />
          );
        })}

        {/* Solver Results (Stress Heatmap + Deformed Shape) */}
        {solveData && solveData.elements.length > 0 && (
          <g className="pointer-events-none">
            {solveData.elements.map((el) => {
              const n0 = solveNodeMap.get(el.nodes[0]);
              const n1 = solveNodeMap.get(el.nodes[1]);
              const n2 = solveNodeMap.get(el.nodes[2]);
              if (!n0 || !n1 || !n2) return null;

              const p0 = toScreen({ x: n0.x + n0.ux * deformScale, y: n0.y + n0.uy * deformScale });
              const p1 = toScreen({ x: n1.x + n1.ux * deformScale, y: n1.y + n1.uy * deformScale });
              const p2 = toScreen({ x: n2.x + n2.ux * deformScale, y: n2.y + n2.uy * deformScale });

              const fill = showStress
                ? stressToColor(el.stress.von_mises, vmMin, vmMax)
                : 'rgba(56,189,248,0.14)';

              return (
                <polygon
                  key={el.id}
                  points={`${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`}
                  fill={fill}
                  stroke="rgba(15,23,42,0.45)"
                  strokeWidth="0.6"
                />
              );
            })}
          </g>
        )}

        {/* Mesh-only Wireframe (shown when no solveData yet) */}
        {!solveData && meshData && meshData.elements.length > 0 && (
          <g className="pointer-events-none">
            {meshData.elements.map((el) => {
              const n0 = meshNodeMap.get(el.nodes[0]);
              const n1 = meshNodeMap.get(el.nodes[1]);
              const n2 = meshNodeMap.get(el.nodes[2]);
              if (!n0 || !n1 || !n2) return null;
              const p0 = toScreen(n0);
              const p1 = toScreen(n1);
              const p2 = toScreen(n2);
              return (
                <polygon
                  key={el.id}
                  points={`${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`}
                  fill="rgba(56,189,248,0.06)"
                  stroke="rgba(56,189,248,0.6)"
                  strokeWidth="1"
                />
              );
            })}
            {meshData.nodes.map((n) => {
              const p = toScreen(n);
              return <circle key={n.id} cx={p.x} cy={p.y} r={1.8} fill="rgba(186,230,253,0.9)" />;
            })}
          </g>
        )}

        {/* Draft Preview */}
        {draftPoints.length > 0 &&
          activeTool === 'rectangle' &&
          (() => {
            const p1 = toScreen(draftPoints[0]);
            const p2 = toScreen(cursorWorld);
            return (
              <rect
                x={Math.min(p1.x, p2.x)}
                y={Math.min(p1.y, p2.y)}
                width={Math.abs(p2.x - p1.x)}
                height={Math.abs(p2.y - p1.y)}
                fill="rgba(43,112,250,0.08)"
                stroke="#60A5FA"
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
            );
          })()}

        {draftPoints.length > 0 &&
          activeTool === 'circle_hole' &&
          (() => {
            const c = toScreen(draftPoints[0]);
            const r = Math.hypot(cursorWorld.x - draftPoints[0].x, cursorWorld.y - draftPoints[0].y) * zoom;
            return (
              <circle
                cx={c.x}
                cy={c.y}
                r={r}
                fill="none"
                stroke="#FBBF24"
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
            );
          })()}

        {draftPoints.length > 0 && (activeTool === 'polyline' || activeTool === 'polygon_hole') && (
          <polyline
            points={[...draftPoints, cursorWorld]
              .map((p) => {
                const s = toScreen(p);
                return `${s.x},${s.y}`;
              })
              .join(' ')}
            fill="none"
            stroke="#60A5FA"
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
        )}

        {/* Supports */}
        {supports.map((s) => {
          const p = toScreen(s.position);
          return (
            <g key={s.id}>
              <polygon
                points={`${p.x},${p.y} ${p.x - 8},${p.y + 12} ${p.x + 8},${p.y + 12}`}
                fill="rgba(16,185,129,0.25)"
                stroke="#10B981"
                strokeWidth="1.5"
              />
            </g>
          );
        })}

        {/* Loads */}
        {loads.map((l) => {
          const p = toScreen(l.position);
          return (
            <g key={l.id}>
              <line x1={p.x} y1={p.y - 26} x2={p.x} y2={p.y - 2} stroke="#EF4444" strokeWidth="2" />
              <polygon points={`${p.x},${p.y} ${p.x - 5},${p.y - 8} ${p.x + 5},${p.y - 8}`} fill="#EF4444" />
            </g>
          );
        })}
      </svg>

      {/* Active Draft Hint */}
      {draftPoints.length > 0 && (
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-900/90 border border-slate-700 text-[11px] font-mono text-slate-300">
          Anchor ({draftPoints[draftPoints.length - 1].x}, {draftPoints[draftPoints.length - 1].y}) · Click next point
        </div>
      )}

      {/* Mesh Badge */}
      {!solveData && meshData && (
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-slate-900/90 border border-sky-500/40 text-[11px] font-mono text-sky-300">
          Mesh: {meshData.node_count} nodes · {meshData.element_count} elems
        </div>
      )}

      {/* Solver Results HUD */}
      {solveData && (
        <div className="absolute top-3 right-3 w-64 rounded-lg bg-slate-900/95 border border-slate-700 p-3 text-slate-200 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400">
              Solved Results
            </span>
            <button
              onClick={() => setShowStress((v) => !v)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium border transition ${
                showStress
                  ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                  : 'bg-slate-800 border-slate-600 text-slate-400'
              }`}
            >
              {showStress ? 'Stress On' : 'Stress Off'}
            </button>
          </div>

          <div className="space-y-1 text-[11px] font-mono text-slate-300 mb-2.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Max Disp:</span>
              <span>{solveData.summary.max_displacement.toExponential(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">VM Min:</span>
              <span>{vmMin.toExponential(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">VM Max:</span>
              <span>{vmMax.toExponential(2)}</span>
            </div>
          </div>

          {showStress && (
            <div className="mb-2.5">
              <div
                className="h-2 w-full rounded"
                style={{
                  background:
                    'linear-gradient(to right, hsl(240,85%,52%), hsl(180,85%,52%), hsl(120,85%,52%), hsl(60,85%,52%), hsl(0,85%,52%))',
                }}
              />
              <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                <span>Low</span>
                <span>von Mises</span>
                <span>High</span>
              </div>
            </div>
          )}

          <div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
              <span>Deform Scale</span>
              <span>{deformScale}x</span>
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              step={10}
              value={deformScale}
              onChange={(e) => setDeformScale(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>
        </div>
      )}
    </div>
  );
}