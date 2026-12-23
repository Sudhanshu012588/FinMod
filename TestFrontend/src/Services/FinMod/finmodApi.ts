import { supabase } from '../../lib/supabase';
import type { ModelPayload, Point2D } from './finmodTypes';

const API_BASE = import.meta.env.VITE_BACKEND_BASE_URI || 'http://127.0.0.1:8000';

async function authHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ── PROJECT CONTROLLER (/api/project) ───────────────────────────────
export async function getAllProjects(userId: string) {
  const res = await fetch(`${API_BASE}/api/project/getAll/${userId}`, {
    method: 'GET',
    headers: await authHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ message: string; projects: any }>;
}

export async function createProject(payload: {
  userID: string;
  ProjectName: string;
  serviceID: number;
}) {
  const res = await fetch(`${API_BASE}/api/project/create`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ message: string; project: any }>;
}

export async function renameProject(payload: {
  userID: string;
  projectID: string;
  ProjectName: string;
}) {
  const res = await fetch(`${API_BASE}/api/project/rename`, {
    method: 'PUT',
    headers: await authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ message: string; project: any }>;
}

export async function deleteProject(projectId: string, userId: string) {
  const res = await fetch(
    `${API_BASE}/api/project/delete/${projectId}?userID=${encodeURIComponent(userId)}`,
    {
      method: 'DELETE',
      headers: await authHeaders(),
    }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── ANALYSIS REQUEST MAPPER (matches FastAPI AnalysisRequest schema) ─
function buildAnalysisRequest(p: ModelPayload) {
  const boundary_loops = [
    {
      id: 1,
      is_hole: false,
      vertices: p.outerLoop.map((pt) => ({ x: pt.x, y: pt.y })),
    },
    ...p.holes
      .filter((h) => h.type === 'polygon' && (h as any).points?.length >= 3)
      .map((h, i) => ({
        id: i + 2,
        is_hole: true,
        vertices: (h as any).points.map((pt: Point2D) => ({ x: pt.x, y: pt.y })),
      })),
  ];

  const circular_holes = p.holes
    .filter((h) => h.type === 'circle')
    .map((h, i) => ({
      id: i + 1,
      center: { x: (h as any).center.x, y: (h as any).center.y },
      radius: (h as any).radius,
      segments: 32,
    }));

  const material = {
    young_modulus: Number(p.material.youngsModulus),
    poisson_ratio: Number(p.material.poissonsRatio),
    density: 0,
    thickness: Number(p.material.thickness),
  };

  const supports = p.supports.map((s, i) => ({
    id: i + 1,
    type: 'line_support' as const,
    node_id: null,
    start: { x: s.position.x, y: s.position.y },
    end: { x: s.position.x + 1e-4, y: s.position.y },
    center: null,
    radius: null,
    support_type:
      s.dof === 'fixed'
        ? 'fixed'
        : s.dof === 'pin'
        ? 'pinned'
        : s.dof === 'roller_x'
        ? 'roller_x'
        : 'roller_y',
    dof: null,
    value: 0,
    tolerance: 1e-2,
  }));

  const loads = p.loads.map((l, i) => ({
    id: i + 1,
    type: 'point_load' as const,
    node_id: null,
    location: { x: l.position.x, y: l.position.y },
    start: null,
    end: null,
    fx: Number(l.fx),
    fy: Number(l.fy),
    qx: 0,
    qy: 0,
    maximum_snap_distance: Math.max(0.5, Number(p.material.meshSize) || 0.5),
  }));

  return {
    geometry: {
      boundary_loops,
      circular_holes,
    },
    material,
    meshing: {
      mesh_quality: 0.3,
      enable_edge_flipping: true,
      smoothing_iterations: 3,
    },
    supports,
    loads,
    body_acceleration: {
      ax: 0,
      ay: 0,
    },
    visualization: {},
  };
}

// ── MESH & SOLVE ────────────────────────────────────────────────────
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function generateMesh(_projectId: string, payload: ModelPayload) {
  const res = await fetch(`${API_BASE}/api/analysis/run/mesh`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(buildAnalysisRequest(payload)),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function solveModel(_projectId: string, payload: ModelPayload) {
  const res = await fetch(`${API_BASE}/api/analysis/run/solve`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(buildAnalysisRequest(payload)),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function loadModel(projectId: string, userId: string) {
  const res = await fetch(
    `${API_BASE}/api/project/get/${projectId}?userID=${encodeURIComponent(userId)}`,
    {
      method: 'GET',
      headers: await authHeaders(),
    }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function SaveModel(projectId: string,userId: string,payload: ModelPayload) {
  const res = await fetch(`${API_BASE}/api/project/save`, {
    method: 'POST',
    headers: {
      ...(await authHeaders()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      projectID: projectId,
      userID: userId,
      ...buildAnalysisRequest(payload),
    }),
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}