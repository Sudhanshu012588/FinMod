/**
 * Point-in-polygon ray-casting test to detect whether a point lies inside a polygon
 */
function isPointInsidePolygon(pt, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x,
      yi = polygon[i].y;
    const xj = polygon[j].x,
      yj = polygon[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Minimum distance from point P to segment AB
 */
function distancePointToSegment(p, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const wx = p.x - a.x;
  const wy = p.y - a.y;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-12 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  const projX = a.x + t * vx;
  const projY = a.y + t * vy;
  return Math.hypot(p.x - projX, p.y - projY);
}

/**
 * Validates that a point lies strictly inside the outer polygon with clearance margin
 */
function isStrictlyInsideOuter(pt, outerVerts, clearance = 1e-3) {
  if (!isPointInsidePolygon(pt, outerVerts)) return false;
  for (let i = 0; i < outerVerts.length; i++) {
    const a = outerVerts[i];
    const b = outerVerts[(i + 1) % outerVerts.length];
    if (distancePointToSegment(pt, a, b) <= clearance) return false;
  }
  return true;
}

function polygonSignedArea(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return area / 2;
}

export const DEFAULT_MESH_ENDPOINT = 'http://localhost:8000/api/analysis/run/mesh';
export const DEFAULT_SOLVE_ENDPOINT = 'http://localhost:8000/api/analysis/run/solve';

export function createDefaultFinModProject(name = 'Untitled_Model') {
  return {
    id: `proj_${Date.now()}`,
    name,
    updatedAt: new Date().toISOString(),
    backendEndpoint: DEFAULT_MESH_ENDPOINT,
    solveEndpoint: DEFAULT_SOLVE_ENDPOINT,
    geometry: {
      nodes: [],
      shapes: [],
    },
    material: {
      young_modulus: 210000000000, // 210 GPa (Steel)
      poisson_ratio: 0.3,
      density: 7850,
      thickness: 0.01,
    },
    meshing: {
      mesh_quality: 0.3,
      enable_edge_flipping: true,
      smoothing_iterations: 3,
    },
    boundary_conditions: [],
    loads: {
      nodal_loads: [],
      point_loads: [],
      line_loads: [],
      pressure_loads: [],
      body_acceleration: {
        ax: 0.0,
        ay: 0.0,
        units: 'm/s^2',
      },
    },
    solver: {
      linear_solver: 'direct',
      matrix_storage: 'sparse',
      relative_tolerance: 1e-10,
      absolute_tolerance: 1e-12,
      maximum_iterations: 10000,
      apply_boundary_conditions: true,
    },
    post_processing: {
      calculate_nodal_displacements: true,
      calculate_element_strain: true,
      calculate_element_stress: true,
      calculate_support_reactions: true,
      calculate_principal_stresses: true,
      calculate_von_mises_stress: true,
    },
    visualization: {
      show_mesh: true,
      show_node_ids: false,
      show_element_ids: false,
      show_boundary_conditions: true,
      show_load_vectors: true,
      show_deformed_shape: true,
      deformation_scale: 100.0,
      show_stress_contours: true,
      show_strain_contours: true,
    },
    export: {
      mesh: true,
      global_force_vector: true,
      global_stiffness_matrix: true,
      displacement_vector: true,
      element_stress: true,
      element_strain: true,
      format: ['json', 'csv'],
    },
  };
}

/**
 * Validates that all circular and polygonal holes lie strictly inside the outer boundary
 */
export function validateGeometryHoles(project) {
  const closedPolygons = [];
  const circularHoles = [];

  for (const s of project.geometry.shapes) {
    if ((s.type === 'rectangle' || s.type === 'polyline') && s.closed && s.points?.length >= 3) {
      const verts = s.points.map((p) => ({ x: Number(p.x), y: Number(p.y) }));
      closedPolygons.push({
        id: s.id,
        isHoleExplicit: typeof s.isHole === 'boolean' ? s.isHole : null,
        vertices: verts,
        area: Math.abs(polygonSignedArea(verts)),
      });
    } else if (s.type === 'circle' && s.radius > 0) {
      circularHoles.push({
        id: s.id,
        center: { x: Number(s.center.x), y: Number(s.center.y) },
        radius: Number(s.radius),
        segments: 32,
      });
    }
  }

  if (closedPolygons.length === 0) {
    return 'Draw at least one closed outer region (Rectangle or closed Polyline) first.';
  }

  const explicitOuter = closedPolygons.find((p) => p.isHoleExplicit === false);
  const sortedByArea = [...closedPolygons].sort((a, b) => b.area - a.area);
  const outerPoly = explicitOuter || sortedByArea[0];

  for (const ch of circularHoles) {
    for (let i = 0; i < 32; i++) {
      const theta = (i / 32) * 2 * Math.PI;
      const pt = {
        x: ch.center.x + ch.radius * Math.cos(theta),
        y: ch.center.y + ch.radius * Math.sin(theta),
      };
      if (!isStrictlyInsideOuter(pt, outerPoly.vertices)) {
        return `Circular hole at (${ch.center.x}, ${ch.center.y}) with r=${ch.radius} m touches or crosses the outer boundary. Move it strictly inside.`;
      }
    }
  }

  for (const poly of closedPolygons) {
    if (poly.id === outerPoly.id) continue;
    const isHole =
      poly.isHoleExplicit !== null
        ? poly.isHoleExplicit
        : isPointInsidePolygon(poly.vertices[0], outerPoly.vertices);

    if (isHole) {
      for (const v of poly.vertices) {
        if (!isStrictlyInsideOuter(v, outerPoly.vertices)) {
          return `Polygonal hole vertex (${v.x}, ${v.y}) touches or crosses the outer boundary. Keep all hole vertices strictly inside.`;
        }
      }
    }
  }

  return null;
}

/**
 * Builds the exact JSON payload shared by both /api/analysis/run/mesh and /api/analysis/run/solve
 */
export function buildBackendPayload(project) {
  const closedPolygons = [];
  const circularHoles = [];

  for (const s of project.geometry.shapes) {
    if ((s.type === 'rectangle' || s.type === 'polyline') && s.closed && s.points?.length >= 3) {
      const verts = s.points.map((p) => ({ x: Number(p.x), y: Number(p.y) }));
      closedPolygons.push({
        id: s.id,
        isHoleExplicit: typeof s.isHole === 'boolean' ? s.isHole : null,
        vertices: verts,
        area: Math.abs(polygonSignedArea(verts)),
      });
    } else if (s.type === 'circle' && s.radius > 0) {
      circularHoles.push({
        id: s.id,
        center: { x: Number(s.center.x), y: Number(s.center.y) },
        radius: Number(s.radius),
        segments: 32,
      });
    }
  }

  const explicitOuter = closedPolygons.find((p) => p.isHoleExplicit === false);
  const sortedByArea = [...closedPolygons].sort((a, b) => b.area - a.area);
  const outerPoly = explicitOuter || sortedByArea[0];

  const boundary_loops = closedPolygons.map((poly, idx) => {
    const isHole =
      poly.isHoleExplicit !== null
        ? poly.isHoleExplicit
        : outerPoly && poly.id !== outerPoly.id
        ? isPointInsidePolygon(poly.vertices[0], outerPoly.vertices)
        : false;

    return {
      id: idx,
      is_hole: isHole,
      vertices: poly.vertices,
    };
  });

  const normalizedCircularHoles = circularHoles.map((ch, idx) => ({
    id: boundary_loops.length + idx,
    center: ch.center,
    radius: ch.radius,
    segments: ch.segments,
  }));

  // Track exact 0-based node_id order created by geometry_service.py (geo.add_node)
  const orderedGeoNodes = [];
  for (const loop of boundary_loops) {
    for (const v of loop.vertices) {
      orderedGeoNodes.push({ id: orderedGeoNodes.length, x: v.x, y: v.y });
    }
  }

  // Map supports to SupportInput
  const supports = (project.boundary_conditions || []).map((bc, idx) => {
    if (bc.type === 'point_support' || bc.type === 'node_support') {
      const px = Number(bc.location[0]);
      const py = Number(bc.location[1]);
      const matchedNode = orderedGeoNodes.find(
        (n) => Math.hypot(n.x - px, n.y - py) < 1e-4
      );

      if (matchedNode) {
        return {
          id: idx,
          type: 'node_support',
          node_id: matchedNode.id,
          support_type: bc.support_type || 'pinned',
          tolerance: 0.000001,
        };
      }

      return {
        id: idx,
        type: 'line_support',
        start: { x: px, y: py },
        end: { x: px, y: py },
        support_type: bc.support_type || 'pinned',
        tolerance: 0.0001,
      };
    }

    return {
      id: idx,
      type: 'line_support',
      start: { x: Number(bc.selection.start[0]), y: Number(bc.selection.start[1]) },
      end: { x: Number(bc.selection.end[0]), y: Number(bc.selection.end[1]) },
      support_type: bc.support_type || 'fixed',
      tolerance: Number(bc.selection.tolerance ?? 0.000001),
    };
  });

  // Flatten point_loads, line_loads, and nodal_loads into LoadInput[]
  const loads = [];
  let loadCounter = 0;

  for (const pl of project.loads?.point_loads || []) {
    loads.push({
      id: loadCounter++,
      type: 'point_load',
      location: { x: Number(pl.location[0]), y: Number(pl.location[1]) },
      fx: Number(pl.force?.fx ?? 0),
      fy: Number(pl.force?.fy ?? 0),
      maximum_snap_distance:
        pl.maximum_snap_distance != null ? Number(pl.maximum_snap_distance) : 0.0001,
    });
  }

  for (const ll of project.loads?.line_loads || []) {
    loads.push({
      id: loadCounter++,
      type: 'line_load',
      start: { x: Number(ll.selection.start[0]), y: Number(ll.selection.start[1]) },
      end: { x: Number(ll.selection.end[0]), y: Number(ll.selection.end[1]) },
      qx: Number(ll.qx ?? 0),
      qy: Number(ll.qy ?? 0),
    });
  }

  for (const nl of project.loads?.nodal_loads || []) {
    loads.push({
      id: loadCounter++,
      type: 'nodal_load',
      node_id: Number(nl.node_id ?? 0),
      fx: Number(nl.fx ?? 0),
      fy: Number(nl.fy ?? 0),
    });
  }

  return {
    geometry: {
      boundary_loops,
      circular_holes: normalizedCircularHoles,
    },
    material: {
      young_modulus: Number(project.material?.young_modulus ?? 210000000000),
      poisson_ratio: Number(project.material?.poisson_ratio ?? 0.3),
      density: Number(project.material?.density ?? 7850),
      thickness: Number(project.material?.thickness ?? 0.01),
    },
    meshing: {
      mesh_quality: Number(project.meshing?.mesh_quality ?? 0.3),
      enable_edge_flipping: Boolean(project.meshing?.enable_edge_flipping ?? true),
      smoothing_iterations: Number(project.meshing?.smoothing_iterations ?? 3),
    },
    supports,
    loads,
    body_acceleration: {
      ax: Number(project.loads?.body_acceleration?.ax ?? 0.0),
      ay: Number(project.loads?.body_acceleration?.ay ?? 0.0),
    },
  };
}