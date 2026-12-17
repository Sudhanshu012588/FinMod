import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  Circle,
  Cpu,
  Crosshair,
  Hexagon,
  LogOut,
  Magnet,
  Minus,
  MousePointer,
  Play,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Spline,
  Square,
  Undo2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type {
  ActiveTool,
  FinModModelState,
  RibbonTab,
} from './finmodTypes';

const INITIAL_MODEL: FinModModelState = {
  name: 'Model_01',
  boundary_loops: [],
  circular_holes: [],
  material: {
    young_modulus: 210_000_000_000,
    poisson_ratio: 0.3,
    density: 7850,
    thickness: 0.01,
  },
  meshing: {
    mesh_quality: 0.3,
    enable_edge_flipping: true,
    smoothing_iterations: 3,
  },
  supports: [],
  loads: [],
  body_acceleration: {
    ax: 0,
    ay: 0,
  },
};

const RIBBON_TABS: Array<{ id: RibbonTab; code: string; label: string }> = [
  { id: 'geometry', code: '01', label: 'Geometry' },
  { id: 'supports', code: '02', label: 'Supports' },
  { id: 'loads', code: '03', label: 'Loads' },
  { id: 'solve', code: '04', label: 'Mesh & Solve' },
];

export const FinMod: React.FC = () => {
  const navigate = useNavigate();

  const [userEmail, setUserEmail] = useState<string>('');
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const [model, setModel] = useState<FinModModelState>(INITIAL_MODEL);
  const [undoStack, setUndoStack] = useState<FinModModelState[]>([]);
  const [redoStack, setRedoStack] = useState<FinModModelState[]>([]);

  const [activeTab, setActiveTab] = useState<RibbonTab>('geometry');
  const [activeTool, setActiveTool] = useState<ActiveTool>('rectangle');
  const [orthoMode, setOrthoMode] = useState<boolean>(true);
  const [snapMode, setSnapMode] = useState<boolean>(true);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [commandPrompt, setCommandPrompt] = useState<string>(
    'READY · Select Rectangle or Polyline to define outer domain.'
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setUserEmail(data.session.user.email ?? 'Authenticated Engineer');
        setAccessToken(data.session.access_token);
      }
    });
  }, []);

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, model]);
    setModel(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, model]);
    setModel(next);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/', { replace: true });
  };

  const selectTool = (tool: ActiveTool, hint: string) => {
    setActiveTool(tool);
    setCommandPrompt(hint);
  };

  const toolBtnClass = (tool: ActiveTool) =>
    `h-12 min-w-[68px] px-2.5 flex flex-col items-center justify-center gap-1 border text-[11px] font-medium transition-colors cursor-pointer ${
      activeTool === tool
        ? 'border-blue-600 bg-blue-50/80 text-blue-700'
        : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-[#141414]'
    }`;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-white text-[#141414]">
      {/* 1. Top Application Bar (Light Chrome matching CipherLabs) */}
      <header className="h-11 px-4 border-b border-neutral-200 bg-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-[#141414] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            CipherLabs
          </button>

          <span className="text-neutral-300">/</span>

          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-blue-600 font-semibold">
            FINMOD 2D
          </span>

          <input
            type="text"
            value={model.name}
            onChange={(e) => setModel((prev) => ({ ...prev, name: e.target.value }))}
            aria-label="Model Name"
            className="h-7 w-44 px-2.5 border border-neutral-200 bg-[#FAFAFA] font-mono text-xs text-[#141414] focus:outline-none focus:border-blue-600"
          />

          <div className="flex items-center border border-neutral-200 divide-x divide-neutral-200 ml-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo (Ctrl+Z)"
              className="h-7 w-7 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Y)"
              className="h-7 w-7 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setUndoStack((u) => [...u, model]);
                setModel({ ...INITIAL_MODEL, name: model.name });
                setCommandPrompt('WORKSPACE RESET · Canvas cleared.');
              }}
              title="Reset Workspace"
              className="h-7 w-7 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center/Right: Solver Actions & Authenticated Session */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('solve')}
            className="h-7 px-3 border border-neutral-300 bg-white hover:border-neutral-900 text-[#141414] font-mono text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3 text-blue-600" />
            MESH
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('solve')}
            className="h-7 px-3.5 bg-[#141414] hover:bg-blue-600 text-white font-mono text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Cpu className="w-3 h-3" />
            SOLVE 2D
          </button>

          <span className="h-4 w-px bg-neutral-200 mx-1" />

          <span
            title={accessToken ? 'Session Authenticated' : 'Checking Session'}
            className="hidden sm:inline-block font-mono text-[11px] text-neutral-500 max-w-[180px] truncate"
          >
            {userEmail}
          </span>

          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className="h-7 px-2.5 border border-neutral-200 hover:border-red-600 hover:text-red-600 text-neutral-600 font-mono text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
          </button>
        </div>
      </header>

      {/* 2. STAAD / AutoCAD Workflow Ribbon */}
      <div className="border-b border-neutral-200 bg-[#FAFAFA] shrink-0">
        {/* Workflow Tabs */}
        <div className="flex items-center px-4 border-b border-neutral-200 bg-white">
          {RIBBON_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'border-blue-600 text-[#141414]'
                    : 'border-transparent text-neutral-500 hover:text-[#141414]'
                }`}
              >
                <span className="font-mono text-[10px] text-blue-600">{tab.code}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Ribbon Tool Strip */}
        <div className="h-15 px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectTool('select', 'SELECT · Click an entity to inspect.')}
              className={toolBtnClass('select')}
            >
              <MousePointer className="w-4 h-4" />
              <span>Select</span>
            </button>

            <span className="h-8 w-px bg-neutral-200 mx-1" />

            {activeTab === 'geometry' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    selectTool('rectangle', 'RECTANGLE · Specify first corner (X,Y).')
                  }
                  className={toolBtnClass('rectangle')}
                >
                  <Square className="w-4 h-4" />
                  <span>Rectangle</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectTool('polyline', 'POLYLINE · Pick vertices; close loop on start point.')
                  }
                  className={toolBtnClass('polyline')}
                >
                  <Spline className="w-4 h-4" />
                  <span>Polyline</span>
                </button>
                <span className="h-8 w-px bg-neutral-200 mx-1" />
                <button
                  type="button"
                  onClick={() =>
                    selectTool(
                      'circle_hole',
                      'CIRCLE HOLE · Pick center strictly inside outer domain.'
                    )
                  }
                  className={toolBtnClass('circle_hole')}
                >
                  <Circle className="w-4 h-4 text-rose-600" />
                  <span>Circle Hole</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectTool(
                      'poly_hole',
                      'POLYGON HOLE · Pick interior hole vertices strictly inside outer domain.'
                    )
                  }
                  className={toolBtnClass('poly_hole')}
                >
                  <Hexagon className="w-4 h-4 text-rose-600" />
                  <span>Poly Hole</span>
                </button>
              </>
            )}

            {activeTab === 'supports' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    selectTool('node_support', 'NODE SUPPORT · Click boundary vertex to restrain.')
                  }
                  className={toolBtnClass('node_support')}
                >
                  <Anchor className="w-4 h-4 text-blue-600" />
                  <span>Node Support</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectTool(
                      'line_support',
                      'LINE SUPPORT · Pick start and end points of restrained edge.'
                    )
                  }
                  className={toolBtnClass('line_support')}
                >
                  <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                  <span>Line Support</span>
                </button>
              </>
            )}

            {activeTab === 'loads' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    selectTool('point_load', 'POINT LOAD · Pick node/point for concentrated load.')
                  }
                  className={toolBtnClass('point_load')}
                >
                  <ArrowDown className="w-4 h-4 text-amber-600" />
                  <span>Point Load</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectTool('line_load', 'LINE UDL · Pick start and end points of loaded edge.')
                  }
                  className={toolBtnClass('line_load')}
                >
                  <Minus className="w-4 h-4 text-amber-600" />
                  <span>Line UDL</span>
                </button>
              </>
            )}

            {activeTab === 'solve' && (
              <div className="font-mono text-xs text-neutral-600 px-2">
                Configure material &amp; T3 mesh quality in the Inspector, then run{' '}
                <span className="text-[#141414] font-semibold">MESH</span> or{' '}
                <span className="text-blue-600 font-semibold">SOLVE 2D</span>.
              </div>
            )}
          </div>

          {/* Drafting Constraints (ORTHO / SNAP) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOrthoMode((v) => !v)}
              className={`h-7 px-2.5 border font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer ${
                orthoMode
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-neutral-200 bg-white text-neutral-500'
              }`}
            >
              <Crosshair className="w-3 h-3" />
              ORTHO {orthoMode ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setSnapMode((v) => !v)}
              className={`h-7 px-2.5 border font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer ${
                snapMode
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                  : 'border-neutral-200 bg-white text-neutral-500'
              }`}
            >
              <Magnet className="w-3 h-3" />
              SNAP {snapMode ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Main 3-Pane Engineering Split */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Model Explorer Tree (Light Chrome) */}
        <aside className="w-60 border-r border-neutral-200 bg-[#FAFAFA] flex flex-col shrink-0 overflow-y-auto">
          <div className="px-3.5 py-2.5 border-b border-neutral-200 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500 font-semibold">
              00 · MODEL TREE
            </span>
            <span className="font-mono text-[10px] text-neutral-400">SI (m, N, Pa)</span>
          </div>

          <div className="p-3 space-y-4 text-xs">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-400 mb-1.5">
                Domain &amp; Loops ({model.boundary_loops.length})
              </div>
              {model.boundary_loops.length === 0 ? (
                <p className="text-[11px] text-neutral-400">No outer boundary defined</p>
              ) : (
                <ul className="space-y-1 font-mono text-[11px]">
                  {model.boundary_loops.map((loop) => (
                    <li
                      key={loop.id}
                      className="px-2 py-1 bg-white border border-neutral-200 flex justify-between"
                    >
                      <span>{loop.label}</span>
                      <span className={loop.is_hole ? 'text-rose-600' : 'text-blue-600'}>
                        {loop.is_hole ? 'HOLE' : 'OUTER'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-400 mb-1.5">
                Circular Holes ({model.circular_holes.length})
              </div>
              {model.circular_holes.length === 0 ? (
                <p className="text-[11px] text-neutral-400">None</p>
              ) : (
                <ul className="space-y-1 font-mono text-[11px]">
                  {model.circular_holes.map((h) => (
                    <li key={h.id} className="px-2 py-1 bg-white border border-neutral-200">
                      C({h.center.x}, {h.center.y}) · r={h.radius}m
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-400 mb-1.5">
                Supports ({model.supports.length})
              </div>
              <p className="text-[11px] text-neutral-400">
                {model.supports.length === 0 ? 'None assigned' : `${model.supports.length} active`}
              </p>
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-400 mb-1.5">
                Load Cases ({model.loads.length})
              </div>
              <p className="text-[11px] text-neutral-400">
                {model.loads.length === 0 ? 'None assigned' : `${model.loads.length} active`}
              </p>
            </div>
          </div>
        </aside>

        {/* Center: High-Contrast Dark Drafting Canvas (#0C0D10) */}
        <main
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const wx = ((e.clientX - rect.left - 100) / 75).toFixed(2);
            const wy = ((rect.height - 90 - (e.clientY - rect.top)) / 75).toFixed(2);
            setCursorCoords({ x: Number(wx), y: Number(wy) });
          }}
          className="flex-1 bg-[#0C0D10] relative flex flex-col overflow-hidden select-none"
        >
          {/* Viewport HUD Overlay */}
          <div className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-[#14161B]/90 border border-neutral-800 font-mono text-[11px] text-neutral-300">
            [TOP · 2D PLANE] · TOOL: <span className="text-sky-400">{activeTool.toUpperCase()}</span>
          </div>

          {/* Precision Grid Canvas */}
          <svg className="w-full h-full cursor-crosshair">
            <defs>
              <pattern id="minorGrid" width="18.75" height="18.75" patternUnits="userSpaceOnUse">
                <path
                  d="M 18.75 0 L 0 0 0 18.75"
                  fill="none"
                  stroke="rgba(255,255,255,0.035)"
                  strokeWidth="1"
                />
              </pattern>
              <pattern id="majorGrid" width="75" height="75" patternUnits="userSpaceOnUse">
                <rect width="75" height="75" fill="url(#minorGrid)" />
                <path
                  d="M 75 0 L 0 0 0 75"
                  fill="none"
                  stroke="rgba(255,255,255,0.085)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#majorGrid)" />
            <line
              x1="100"
              y1="460"
              x2="760"
              y2="460"
              stroke="rgba(239,68,68,0.65)"
              strokeWidth="1.2"
            />
            <line
              x1="100"
              y1="460"
              x2="100"
              y2="60"
              stroke="rgba(34,197,94,0.65)"
              strokeWidth="1.2"
            />
            <text x="82" y="474" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono">
              0,0
            </text>
          </svg>

          {/* AutoCAD Bottom Command & Coordinate Telemetry Bar */}
          <div className="h-8 px-3 bg-[#14161B] border-t border-neutral-800 flex items-center justify-between gap-4 font-mono text-[11px]">
            <div className="flex items-center gap-2 text-neutral-300 truncate">
              <span className="text-sky-400">COMMAND:</span>
              <span className="truncate">{commandPrompt}</span>
            </div>
            <div className="text-neutral-300 tabular-nums shrink-0">
              X: {cursorCoords.x.toFixed(2)} m · Y: {cursorCoords.y.toFixed(2)} m
            </div>
          </div>
        </main>

        {/* Right: Property & Material Inspector (Light Chrome) */}
        <aside className="w-76 border-l border-neutral-200 bg-[#FAFAFA] flex flex-col shrink-0 overflow-y-auto">
          <div className="px-3.5 py-2.5 border-b border-neutral-200 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-blue-600 font-semibold">
              INSPECTOR · {activeTab.toUpperCase()}
            </span>
          </div>

          <div className="p-3.5 space-y-4">
            {/* Material Properties */}
            <div className="p-3 bg-white border border-neutral-200 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                Isotropic Material
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block font-mono text-[10px] text-neutral-500">
                  E (Pa)
                  <input
                    type="number"
                    value={model.material.young_modulus}
                    onChange={(e) =>
                      setModel((prev) => ({
                        ...prev,
                        material: {
                          ...prev.material,
                          young_modulus: parseFloat(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full h-7 px-2 border border-neutral-200 bg-[#FAFAFA] text-[#141414] text-[11px]"
                  />
                </label>
                <label className="block font-mono text-[10px] text-neutral-500">
                  Poisson ν
                  <input
                    type="number"
                    step="0.01"
                    value={model.material.poisson_ratio}
                    onChange={(e) =>
                      setModel((prev) => ({
                        ...prev,
                        material: {
                          ...prev.material,
                          poisson_ratio: parseFloat(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full h-7 px-2 border border-neutral-200 bg-[#FAFAFA] text-[#141414] text-[11px]"
                  />
                </label>
                <label className="block font-mono text-[10px] text-neutral-500">
                  Density (kg/m³)
                  <input
                    type="number"
                    value={model.material.density}
                    onChange={(e) =>
                      setModel((prev) => ({
                        ...prev,
                        material: {
                          ...prev.material,
                          density: parseFloat(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full h-7 px-2 border border-neutral-200 bg-[#FAFAFA] text-[#141414] text-[11px]"
                  />
                </label>
                <label className="block font-mono text-[10px] text-neutral-500">
                  Thickness (m)
                  <input
                    type="number"
                    step="0.005"
                    value={model.material.thickness}
                    onChange={(e) =>
                      setModel((prev) => ({
                        ...prev,
                        material: {
                          ...prev.material,
                          thickness: parseFloat(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full h-7 px-2 border border-neutral-200 bg-[#FAFAFA] text-[#141414] text-[11px]"
                  />
                </label>
              </div>
            </div>

            {/* T3 Meshing Parameters */}
            <div className="p-3 bg-white border border-neutral-200 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                T3 Mesher Controls
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block font-mono text-[10px] text-neutral-500">
                  Quality (0–1)
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="1"
                    value={model.meshing.mesh_quality}
                    onChange={(e) =>
                      setModel((prev) => ({
                        ...prev,
                        meshing: {
                          ...prev.meshing,
                          mesh_quality: parseFloat(e.target.value) || 0.3,
                        },
                      }))
                    }
                    className="mt-1 w-full h-7 px-2 border border-neutral-200 bg-[#FAFAFA] text-[#141414] text-[11px]"
                  />
                </label>
                <label className="block font-mono text-[10px] text-neutral-500">
                  Smoothing
                  <input
                    type="number"
                    min="0"
                    value={model.meshing.smoothing_iterations}
                    onChange={(e) =>
                      setModel((prev) => ({
                        ...prev,
                        meshing: {
                          ...prev.meshing,
                          smoothing_iterations: parseInt(e.target.value, 10) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full h-7 px-2 border border-neutral-200 bg-[#FAFAFA] text-[#141414] text-[11px]"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 font-mono text-[11px] text-neutral-700 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={model.meshing.enable_edge_flipping}
                  onChange={(e) =>
                    setModel((prev) => ({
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
          </div>
        </aside>
      </div>
    </div>
  );
};