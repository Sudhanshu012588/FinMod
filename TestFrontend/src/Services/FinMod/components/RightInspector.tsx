import type {
  Hole2D,
  MaterialProps,
  NodalLoad,
  Point2D,
  SelectedEntity,
  SupportBC,
  UnitSystem,
} from '../finmodTypes';

interface RightInspectorProps {
  units: UnitSystem;
  selected: SelectedEntity;
  outerLoop: Point2D[];
  holes: Hole2D[];
  supports: SupportBC[];
  loads: NodalLoad[];
  material: MaterialProps;
  onUpdateMaterial: (next: MaterialProps) => void;
  onUpdateSupport: (id: string, next: Partial<SupportBC>) => void;
  onUpdateLoad: (id: string, next: Partial<NodalLoad>) => void;
}

export function RightInspector({
  units,
  selected,
  outerLoop,
  holes,
  supports,
  loads,
  material,
  onUpdateMaterial,
  onUpdateSupport,
  onUpdateLoad,
}: RightInspectorProps) {
  const hole = selected?.kind === 'hole' ? holes.find((h) => h.id === selected.id) : null;
  const support = selected?.kind === 'support' ? supports.find((s) => s.id === selected.id) : null;
  const load = selected?.kind === 'load' ? loads.find((l) => l.id === selected.id) : null;

  return (
    <aside className="w-[260px] shrink-0 bg-white border-l border-[#E2E8F0] flex flex-col overflow-y-auto">
      <div className="h-9 px-3 border-b border-[#E2E8F0] flex items-center">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Property Inspector
        </span>
      </div>

      <div className="p-3.5 space-y-4 text-xs">
        {(!selected || selected.kind === 'material') && (
          <div className="space-y-3">
            <p className="font-semibold text-slate-800">Material &amp; Mesh</p>

            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Young&apos;s Modulus E
              </label>
              <input
                type="number"
                step="any"
                value={material.youngsModulus}
                onChange={(e) =>
                  onUpdateMaterial({ ...material, youngsModulus: Number(e.target.value) })
                }
                className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Poisson&apos;s Ratio &nu;
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="0.49"
                value={material.poissonsRatio}
                onChange={(e) =>
                  onUpdateMaterial({ ...material, poissonsRatio: Number(e.target.value) })
                }
                className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Thickness t ({units})
              </label>
              <input
                type="number"
                step="any"
                value={material.thickness}
                onChange={(e) =>
                  onUpdateMaterial({ ...material, thickness: Number(e.target.value) })
                }
                className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Mesh Element Size ({units})
              </label>
              <input
                type="number"
                step="any"
                value={material.meshSize}
                onChange={(e) =>
                  onUpdateMaterial({ ...material, meshSize: Number(e.target.value) })
                }
                className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] font-mono text-xs"
              />
            </div>
          </div>
        )}

        {selected?.kind === 'outer' && (
          <div className="space-y-2">
            <p className="font-semibold text-slate-800">Outer Boundary Vertices</p>
            {outerLoop.length === 0 ? (
              <p className="text-[11px] text-slate-400">Use Rectangle or Polyline tool to draw.</p>
            ) : (
              <div className="space-y-1 font-mono text-[11px]">
                {outerLoop.map((pt, i) => (
                  <div
                    key={i}
                    className="flex justify-between px-2 py-1 rounded bg-slate-50 border border-[#E2E8F0]"
                  >
                    <span className="text-slate-400">V{i + 1}</span>
                    <span>
                      ({pt.x.toFixed(2)}, {pt.y.toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {hole && (
          <div className="space-y-2">
            <p className="font-semibold text-slate-800 capitalize">{hole.type} Hole</p>
            {hole.type === 'circle' ? (
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Center X:</span>
                  <span>{hole.center.x.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Center Y:</span>
                  <span>{hole.center.y.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Radius:</span>
                  <span>{hole.radius.toFixed(2)} {units}</span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] font-mono text-slate-500">
                {hole.points.length} vertices
              </p>
            )}
          </div>
        )}

        {support && (
          <div className="space-y-3">
            <p className="font-semibold text-slate-800">Support Boundary Condition</p>
            <p className="font-mono text-[11px] text-slate-500">
              Pos: ({support.position.x.toFixed(2)}, {support.position.y.toFixed(2)})
            </p>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Restraint Type</label>
              <select
                value={support.dof}
                onChange={(e) =>
                  onUpdateSupport(support.id, {
                    dof: e.target.value as SupportBC['dof'],
                  })
                }
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] font-mono text-xs bg-white"
              >
                <option value="fixed">Fixed (Ux=0, Uy=0)</option>
                <option value="pin">Pin (Ux=0, Uy=0)</option>
                <option value="roller_x">Roller X (Uy=0)</option>
                <option value="roller_y">Roller Y (Ux=0)</option>
              </select>
            </div>
          </div>
        )}

        {load && (
          <div className="space-y-3">
            <p className="font-semibold text-slate-800">Nodal Load</p>
            <p className="font-mono text-[11px] text-slate-500">
              Pos: ({load.position.x.toFixed(2)}, {load.position.y.toFixed(2)})
            </p>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Fx</label>
              <input
                type="number"
                step="any"
                value={load.fx}
                onChange={(e) => onUpdateLoad(load.id, { fx: Number(e.target.value) })}
                className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Fy</label>
              <input
                type="number"
                step="any"
                value={load.fy}
                onChange={(e) => onUpdateLoad(load.id, { fy: Number(e.target.value) })}
                className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] font-mono text-xs"
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}