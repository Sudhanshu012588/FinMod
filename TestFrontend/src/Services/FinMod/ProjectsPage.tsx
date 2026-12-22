import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Loader2, LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  createProject,
  deleteProject,
  getAllProjects,
  renameProject,
} from './finmodApi';
import type { UnitSystem } from './finmodTypes';

// Match this to FinMod's service_id in your Supabase `services` table
const FINMOD_SERVICE_ID = 1;

interface BackendProject {
  project_id: string;
  project_name: string;
  service_id: number;
  created_at?: string;
  updated_at?: string;
  services?: { service_name?: string };
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [units, setUnits] = useState<UnitSystem>('m');
  const [gridSpacing, setGridSpacing] = useState('1');
  const [creating, setCreating] = useState(false);

  const [renamingProject, setRenamingProject] = useState<BackendProject | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const fetchProjects = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getAllProjects(user.id);
      const list = Array.isArray(res?.projects)
        ? res.projects
        : Array.isArray((res?.projects as any)?.data)
        ? (res.projects as any).data
        : [];
      setProjects(list);
    } catch (err: any) {
      setError(err?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [user?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !name.trim()) return;

    setCreating(true);
    setError(null);
    try {
      const res = await createProject({
        userID: user.id,
        ProjectName: name.trim(),
        serviceID: FINMOD_SERVICE_ID,
      });

      const created: BackendProject = res.project;
      setProjects((prev) => [created, ...prev]);
      setModalOpen(false);
      setName('');

      navigate(`/finmod/mesher/${created.project_id}`, {
        state: {
          project: {
            id: created.project_id,
            name: created.project_name,
            units,
            gridSpacing: Number(gridSpacing) > 0 ? Number(gridSpacing) : 1,
            updatedAt: created.created_at || new Date().toISOString(),
          },
        },
      });
    } catch (err: any) {
      setError(err?.message || 'Could not create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !renamingProject || !renameValue.trim()) return;

    setError(null);
    try {
      const res = await renameProject({
        userID: user.id,
        projectID: renamingProject.project_id,
        ProjectName: renameValue.trim(),
      });
      setProjects((prev) =>
        prev.map((p) =>
          p.project_id === renamingProject.project_id
            ? { ...p, project_name: res.project.project_name }
            : p
        )
      );
      setRenamingProject(null);
      setRenameValue('');
    } catch (err: any) {
      setError(err?.message || 'Could not rename project.');
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!user?.id) return;
    setError(null);
    try {
      await deleteProject(projectId, user.id);
      setProjects((prev) => prev.filter((p) => p.project_id !== projectId));
    } catch (err: any) {
      setError(err?.message || 'Could not delete project.');
    }
  };

  const openProject = (project: BackendProject) => {
    navigate(`/finmod/mesher/${project.project_id}`, {
      state: {
        project: {
          id: project.project_id,
          name: project.project_name,
          units: 'm' as UnitSystem,
          gridSpacing: 1,
          updatedAt: project.updated_at || project.created_at || new Date().toISOString(),
        },
      },
    });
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
              Select a project to open the FinMod mesher workspace or create a new one.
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

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-[#2B70FA]" />
            <span className="text-xs font-mono">Loading projects...</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white border border-dashed border-[#E2E8F0] rounded-xl p-14 text-center">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">No projects yet</p>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Create your first 2D domain model to launch the CAD mesher.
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
                key={project.project_id}
                className="group bg-white border border-[#E2E8F0] rounded-xl overflow-hidden hover:border-blue-300 transition flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => openProject(project)}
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
                  <span className="absolute bottom-2 right-2.5 text-[10px] font-mono text-slate-400">
                    {project.services?.service_name || 'FinMod'}
                  </span>
                </button>

                <div className="p-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openProject(project)}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-[#2B70FA] transition">
                      {project.project_name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                      {project.project_id.slice(0, 8)} ·{' '}
                      {project.created_at
                        ? new Date(project.created_at).toLocaleDateString()
                        : 'Recent'}
                    </p>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingProject(project);
                        setRenameValue(project.project_name);
                      }}
                      title="Rename project"
                      className="p-1.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(project.project_id)}
                      title="Delete project"
                      className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create New Project Modal */}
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
                  disabled={creating}
                  className="h-9 px-4 rounded-lg bg-[#2B70FA] hover:bg-[#2563EB] text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {creating ? 'Creating...' : 'Create & Open'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Project Modal */}
      {renamingProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-xl shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Rename Project</h2>
              <button
                type="button"
                onClick={() => setRenamingProject(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRenameSubmit} className="p-5 space-y-4">
              <input
                type="text"
                required
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2B70FA]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenamingProject(null)}
                  className="h-9 px-3.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#2B70FA] hover:bg-[#2563EB] text-xs font-semibold text-white"
                >
                  Save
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