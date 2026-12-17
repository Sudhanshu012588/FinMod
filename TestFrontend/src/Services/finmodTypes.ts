export type RibbonTab = 'geometry' | 'supports' | 'loads' | 'solve';

export type ActiveTool =
  | 'select'
  | 'rectangle'
  | 'polyline'
  | 'circle_hole'
  | 'poly_hole'
  | 'node_support'
  | 'line_support'
  | 'point_load'
  | 'line_load';

export type SupportType = 'fixed' | 'pinned' | 'roller_x' | 'roller_y';

export interface Point2D {
  x: number;
  y: number;
}

export interface BoundaryLoopDraft {
  id: number;
  is_hole: boolean;
  label: string;
  vertices: Point2D[];
}

export interface CircularHoleDraft {
  id: number;
  center: Point2D;
  radius: number;
  segments: number;
}

export interface SupportDraft {
  id: number;
  type: 'node_support' | 'line_support';
  support_type: SupportType;
  node_id?: number;
  location?: Point2D;
  start?: Point2D;
  end?: Point2D;
  tolerance: number;
}

export interface LoadDraft {
  id: number;
  type: 'point_load' | 'line_load';
  location?: Point2D;
  fx?: number;
  fy?: number;
  maximum_snap_distance?: number;
  start?: Point2D;
  end?: Point2D;
  qx?: number;
  qy?: number;
}

export interface MaterialConfig {
  young_modulus: number;
  poisson_ratio: number;
  density: number;
  thickness: number;
}

export interface MeshingConfig {
  mesh_quality: number;
  enable_edge_flipping: boolean;
  smoothing_iterations: number;
}

export interface BodyAccelerationConfig {
  ax: number;
  ay: number;
}

export interface FinModModelState {
  name: string;
  boundary_loops: BoundaryLoopDraft[];
  circular_holes: CircularHoleDraft[];
  material: MaterialConfig;
  meshing: MeshingConfig;
  supports: SupportDraft[];
  loads: LoadDraft[];
  body_acceleration: BodyAccelerationConfig;
}

export interface MeshNode {
  id: number;
  x: number;
  y: number;
  ux?: number;
  uy?: number;
}

export interface MeshElement {
  id?: number;
  nodes?: number[];
  connectivity?: number[];
  von_mises?: number;
  von_mises_stress?: number;
}

export interface MeshResponse {
  mesh?: {
    nodes: MeshNode[];
    elements: MeshElement[];
    node_count?: number;
    element_count?: number;
    used_edge_length?: number;
    target_mesh_size?: number;
  };
  nodes?: MeshNode[];
  elements?: MeshElement[];
  supports?: Array<{ node_id: number; fix_x: boolean; fix_y: boolean }>;
  force_vector?: number[];
  used_edge_length?: number;
}

export interface SolveResponse {
  success: boolean;
  analysis_status: string;
  summary: Record<string, unknown>;
  nodes: MeshNode[];
  elements: MeshElement[];
  reactions: Array<{ node_id: number; rx?: number; ry?: number; fx?: number; fy?: number }>;
  used_edge_length: number;
}