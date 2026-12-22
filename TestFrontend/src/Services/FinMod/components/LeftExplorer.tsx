import { Trash2 } from 'lucide-react';
import type { Hole2D, NodalLoad, Point2D, SelectedEntity, SupportBC } from '../finmodTypes';

interface LeftExplorerProps {
  outerLoop: Point2D[];
  holes: Hole2D[];
  supports: SupportBC[];
  loads: NodalLoad[];
  selected: SelectedEntity;
  onSelect: (entity: SelectedEntity) => void;
  onDeleteHole: (id: string) => void;
  onDeleteSupport: (id: string) => void;
  onDeleteLoad: (id: string) => void;
}

export function LeftExplorer({
  outerLoop,
  holes,
  supports,
  loads,
  selected,
  onSelect,
  onDeleteHole,
  onDeleteSupport,
  onDeleteLoad,
}: LeftExplorerProps) {
  return (
    <aside className="w-[240px] shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col overflow-y-auto">
      <div className="h-9 px-3 border-b border-[#E2E8F0] flex items-center">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Model Explorer
        </span>
      </div>

      <div className="p-2.5 space-y-4 text-xs">
        {/* Geometry */}
        <section>
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Geometry
          </p>
          <button
            type="button"
            onClick={() => onSelect({ kind: 'outer' })}
            className={`w-full px-2 py-1.5 rounded text-left flex items-center justify-between ${
              selected?.kind === 'outer'
                ? 'bg-blue-50 text-[#2B70FA] font-medium'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>Outer Boundary</span>
            <span className="font-mono text-[10px] text-slate-400">{outerLoop.length} pts</span>
          </button>
        </section>

        {/* Holes */}
        <section>
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Holes ({holes.length})
          </p>
          {holes.length === 0 ? (
            <p className="px-2 text-[11px] text-slate-400">None</p>
          ) : (
            <div className="space-y-0.5">
              {holes.map((h, i) => (
                <div
                  key={h.id}
                  onClick={() => onSelect({ kind: 'hole', id: h.id })}
                  className={`px-2 py-1.5 rounded flex items-center justify-between cursor-pointer ${
                    selected?.kind === 'hole' && selected.id === h.id
                      ? 'bg-blue-50 text-[#2B70FA] font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="capitalize">
                    {h.type} Hole #{i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteHole(h.id);
                    }}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Material */}
        <section>
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Properties
          </p>
          <button
            type="button"
            onClick={() => onSelect({ kind: 'material' })}
            className={`w-full px-2 py-1.5 rounded text-left ${
              selected?.kind === 'material'
                ? 'bg-blue-50 text-[#2B70FA] font-medium'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Material &amp; Mesh
          </button>
        </section>

        {/* Supports */}
        <section>
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Supports ({supports.length})
          </p>
          {supports.length === 0 ? (
            <p className="px-2 text-[11px] text-slate-400">None</p>
          ) : (
            <div className="space-y-0.5">
              {supports.map((s, i) => (
                <div
                  key={s.id}
                  onClick={() => onSelect({ kind: 'support', id: s.id })}
                  className={`px-2 py-1.5 rounded flex items-center justify-between cursor-pointer ${
                    selected?.kind === 'support' && selected.id === s.id
                      ? 'bg-blue-50 text-[#2B70FA] font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    Support #{i + 1} ({s.dof})
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSupport(s.id);
                    }}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Loads */}
        <section>
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Loads ({loads.length})
          </p>
          {loads.length === 0 ? (
            <p className="px-2 text-[11px] text-slate-400">None</p>
          ) : (
            <div className="space-y-0.5">
              {loads.map((l, i) => (
                <div
                  key={l.id}
                  onClick={() => onSelect({ kind: 'load', id: l.id })}
                  className={`px-2 py-1.5 rounded flex items-center justify-between cursor-pointer ${
                    selected?.kind === 'load' && selected.id === l.id
                      ? 'bg-blue-50 text-[#2B70FA] font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>Load #{i + 1}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteLoad(l.id);
                    }}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}