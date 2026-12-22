export type UnitSystem = 'm' | 'mm';

export type ActiveTool =
  | 'select'
  | 'rectangle'
  | 'polyline'
  | 'circle_hole'
  | 'polygon_hole'
  | 'support'
  | 'load';

export interface Point2D {
  x: number;
  y: number;
}

export interface ProjectMeta {
  id: string;
  name: string;
  units: UnitSystem;
  gridSpacing: number;
  updatedAt: string;
}

export interface CircleHole {
  id: string;
  type: 'circle';
  center: Point2D;
  radius: number;
}

export interface PolygonHole {
  id: string;
  type: 'polygon';
  points: Point2D[];
}

export type Hole2D = CircleHole | PolygonHole;

export interface SupportBC {
  id: string;
  position: Point2D;
  dof: 'fixed' | 'pin' | 'roller_x' | 'roller_y';
}

export interface NodalLoad {
  id: string;
  position: Point2D;
  fx: number;
  fy: number;
}

export interface MaterialProps {
  youngsModulus: number; // GPa or MPa matching units
  poissonsRatio: number;
  thickness: number;
  meshSize: number;
}

export type SelectedEntity =
  | { kind: 'outer' }
  | { kind: 'hole'; id: string }
  | { kind: 'support'; id: string }
  | { kind: 'load'; id: string }
  | { kind: 'material' }
  | null;

export interface ModelPayload {
  projectId: string;
  units: UnitSystem;
  outerLoop: Point2D[];
  holes: Hole2D[];
  material: MaterialProps;
  supports: SupportBC[];
  loads: NodalLoad[];
}

export interface MeshNode {
  id: number;
  x: number;
  y: number;
}

export interface MeshElement {
  id: number;
  nodes: [number, number, number];
  region_id: number;
}

export interface MeshResult {
  node_count: number;
  element_count: number;
  nodes: MeshNode[];
  elements: MeshElement[];
  used_edge_length?: number;
}

export interface ScalarRange {
  min: number;
  max: number;
}

export interface SolveSummary {
  max_displacement: number;
  displacement_range: ScalarRange;
  von_mises_range_elements: ScalarRange;
  von_mises_range_nodes: ScalarRange;
  sxx_range: ScalarRange;
  syy_range: ScalarRange;
  txy_range: ScalarRange;
}

export interface SolveNodalResult {
  id: number;
  x: number;
  y: number;
  ux: number;
  uy: number;
  u_magnitude: number;
  reaction: { rx: number; ry: number };
  strain: { exx: number; eyy: number; gxy: number };
  stress: { sxx: number; syy: number; txy: number; von_mises: number };
}

export interface SolveElementResult {
  id: number;
  nodes: [number, number, number];
  strain: { exx: number; eyy: number; gxy: number };
  stress: {
    sxx: number;
    syy: number;
    txy: number;
    von_mises: number;
    principal_1: number;
    principal_2: number;
  };
}

export interface SolveAnalysisResponse {
  success: boolean;
  analysis_status: 'solved';
  summary: SolveSummary;
  nodes: SolveNodalResult[];
  elements: SolveElementResult[];
  used_edge_length?: number | null;
}