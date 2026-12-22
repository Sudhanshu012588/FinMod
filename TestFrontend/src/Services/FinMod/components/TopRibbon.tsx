import {
  ArrowLeft,
  ArrowDown,
  Circle,
  Grid,
  Hexagon,
  MousePointer2,
  PenTool,
  Play,
  Pin,
  Redo2,
  Square,
  Undo2,
} from 'lucide-react';
import type { ActiveTool, UnitSystem } from '../finmodTypes';

interface TopRibbonProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onBack: () => void;
  activeTool: ActiveTool;
  onSelectTool: (tool: ActiveTool) => void;
  units: UnitSystem;
  onToggleUnits: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onMesh: () => void;
  onSolve: () => void;
  Save:()=>void;
  busyAction: 'mesh' | 'solve' |'save' | null;
}

const TOOLS: { id: ActiveTool; label: string; icon: typeof MousePointer2 }[] = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'rectangle', label: 'Rectangle', icon: Square },
  { id: 'polyline', label: 'Polyline', icon: PenTool },
  { id: 'circle_hole', label: 'Circle Hole', icon: Circle },
  { id: 'polygon_hole', label: 'Poly Hole', icon: Hexagon },
  { id: 'support', label: 'Support', icon: Pin },
  { id: 'load', label: 'Load', icon: ArrowDown },
];

export function TopRibbon({
  projectName,
  onProjectNameChange,
  onBack,
  activeTool,
  onSelectTool,
  units,
  onToggleUnits,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onMesh,
  onSolve,
  Save,
  busyAction,
}: TopRibbonProps) {
  return (
    <header className="h-[52px] shrink-0 bg-white border-b border-[#E2E8F0] px-3 flex items-center justify-between gap-3">
      {/* Left: Back + Editable Name */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onBack}
          title="Back to Projects"
          className="h-8 w-8 rounded-md border border-[#E2E8F0] flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          className="h-8 px-2 rounded-md text-xs font-semibold text-slate-900 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#2B70FA] w-40 sm:w-48 truncate"
        />
      </div>

      {/* Center: Tool Groups */}
      <div className="flex items-center gap-1 overflow-x-auto">
        {TOOLS.map(({ id, label, icon: Icon }) => {
          const active = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTool(id)}
              title={label}
              className={`h-8 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[11px] font-medium transition shrink-0 ${
                active
                  ? 'bg-[#2B70FA] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{label}</span>
            </button>
          );
        })}

        <div className="h-5 w-px bg-[#E2E8F0] mx-1" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
          className="h-8 w-8 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
          className="h-8 w-8 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleUnits}
          title="Toggle Units"
          className="h-8 px-2.5 rounded-md border border-[#E2E8F0] text-[11px] font-mono font-semibold text-slate-700 hover:bg-slate-50 ml-1"
        >
          {units}
        </button>
      </div>

      {/* Right: Mesh & Solve */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={Save}
          disabled={busyAction !== null}
          className="h-8 px-3 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onMesh}
          disabled={busyAction !== null}
          className="h-8 px-3 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Grid className="w-3.5 h-3.5" />
          {busyAction === 'mesh' ? 'Meshing...' : 'Mesh'}
        </button>
        <button
          type="button"
          onClick={onSolve}
          disabled={busyAction !== null}
          className="h-8 px-3.5 rounded-md bg-[#2B70FA] hover:bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          {busyAction === 'solve' ? 'Solving...' : 'Solve'}
        </button>
      </div>
    </header>
  );
}