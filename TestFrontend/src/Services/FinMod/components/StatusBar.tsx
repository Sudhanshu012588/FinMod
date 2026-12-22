import type { ActiveTool, Point2D, UnitSystem } from '../finmodTypes';

interface StatusBarProps {
  cursor: Point2D;
  units: UnitSystem;
  activeTool: ActiveTool;
  zoom: number;
  gridSnap: boolean;
  vertexSnap: boolean;
  ortho: boolean;
  onToggleGridSnap: () => void;
  onToggleVertexSnap: () => void;
  onToggleOrtho: () => void;
  backendOnline: boolean;
}

export function StatusBar({
  cursor,
  units,
  activeTool,
  zoom,
  gridSnap,
  vertexSnap,
  ortho,
  onToggleGridSnap,
  onToggleVertexSnap,
  onToggleOrtho,
  backendOnline,
}: StatusBarProps) {
  return (
    <footer className="h-[28px] shrink-0 bg-white border-t border-[#E2E8F0] px-3 flex items-center justify-between text-[11px] font-mono text-slate-600 select-none">
      <div className="flex items-center gap-4">
        <span>
          X:{cursor.x.toFixed(2)} Y:{cursor.y.toFixed(2)} {units}
        </span>
        <span className="text-slate-300">|</span>
        <span className="uppercase text-slate-500">{activeTool.replace('_', ' ')}</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleGridSnap}
          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
            gridSnap ? 'bg-blue-50 text-[#2B70FA]' : 'text-slate-400'
          }`}
        >
          GRID SNAP
        </button>
        <button
          type="button"
          onClick={onToggleVertexSnap}
          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
            vertexSnap ? 'bg-blue-50 text-[#2B70FA]' : 'text-slate-400'
          }`}
        >
          VERTEX SNAP
        </button>
        <button
          type="button"
          onClick={onToggleOrtho}
          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
            ortho ? 'bg-blue-50 text-[#2B70FA]' : 'text-slate-400'
          }`}
        >
          ORTHO
        </button>
        <span className="text-slate-300">|</span>
        <span>{Math.round((zoom / 40) * 100)}%</span>
        <span className="text-slate-300">|</span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-emerald-500' : 'bg-red-500'}`}
          />
          {backendOnline ? 'API' : 'OFFLINE'}
        </span>
      </div>
    </footer>
  );
}