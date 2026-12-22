import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, LogOut, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import type { ProjectMeta, UnitSystem } from '../Services/FinMod/finmodTypes';

const STORAGE_KEY = 'finmod_projects_v1';

function loadLocalProjects(): ProjectMeta[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [projects, setProjects] = useState<ProjectMeta[]>(loadLocalProjects);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [units, setUnits] = useState<UnitSystem>('m');
  const [gridSpacing, setGridSpacing] = useState('1');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `proj_${Date.now()}`;
    const next: ProjectMeta = {
      id,
      name: name.trim() || 'Untitled Model',
      units,
      gridSpacing: Number(gridSpacing) > 0 ? Number(gridSpacing) : 1,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [next, ...prev]);
    setModalOpen(false);
    setName('');
    navigate(`/workspace/${id}`, { state: { project: next } });
  };

  const handleDelete = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen w-full bg-[#F8F9FB] text-slate-900 flex flex-col">
      <header className="h-14 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[#2B70FA] flex items-center justify-center text-white text-xs font-bold font-mono">
            FM
          </div>
          <span className="font-semibold text-sm tracking-tight">FinMod</span>
          <span className="text-slate-300">/</span>
          <span className="text-xs text-slate-500">Projects</span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-500 font-mono hidden sm:inline">
            {user?.email}
          </span>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-md border border-[#E2E8F0] bg-white hover:bg-slate-50 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Recent Projects
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Open an existing 2D FEA model or start a new workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#2B70FA] hover:bg-[#2563EB] text-white text-xs font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="bg-white border border-dashed border-[#E2E8F0] rounded-xl p-14 text-center">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">No projects yet</p>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Create your first 2D domain model to launch the CAD workspace.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#2B70FA] hover:bg-[#2563EB] text-white text-xs font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              Create New Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="group bg-white border border-[#E2E8F0] rounded-xl overflow-hidden hover:border-blue-300 transition flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/workspace/${project.id}`, { state: { project } })}
                  className="h-32 bg-[#0F1115] relative flex items-center justify-center border-b border-[#E2E8F0]"
                >
                  <div
                    className="w-28 h-16 border border-blue-500/70 bg-blue-500/10"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
                      backgroundSize: '12px 12px',
                    }}
                  />
                  <span className="absolute bottom-2 right-2.5 text-[10px] font-mono text-slate-400 uppercase">
                    {project.units} · grid {project.gridSpacing}
                  </span>
                </button>

                <div className="p-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/workspace/${project.id}`, { state: { project } })}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-[#2B70FA] transition">
                      {project.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(project.id)}
                    title="Delete project"
                    className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Create New Project</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Plate with Circular Hole"
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2B70FA]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit System
                  </label>
                  <select
                    value={units}
                    onChange={(e) => setUnits(e.target.value as UnitSystem)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2B70FA]"
                  >
                    <option value="m">Meters (m)</option>
                    <option value="mm">Millimeters (mm)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Grid Spacing
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={gridSpacing}
                    onChange={(e) => setGridSpacing(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2B70FA]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#2B70FA] hover:bg-[#2563EB] text-xs font-semibold text-white"
                >
                  Create & Open
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectsPage;