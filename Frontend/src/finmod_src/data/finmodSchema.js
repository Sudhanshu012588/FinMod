/**
 * Point-in-polygon ray-casting test to detect whether a shape lies inside the outer boundary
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

function polygonSignedArea(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return area / 2;
}

export function createDefaultFinModProject(name = 'Untitled_Model') {
  return {
    id: `proj_${Date.now()}`,
    name,
    updatedAt: new Date().toISOString(),
    backendEndpoint: 'http://127.0.0.1:8000/api/analysis/run',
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
      deformation_scale: 1.0,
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
 * Builds strict JSON payload matching Backend/app/schemas/analysis_schemas.py (extra="forbid")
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

  // Pick explicit outer boundary (isHole === false) first, otherwise largest closed polygon
  const explicitOuter = closedPolygons.find((p) => p.isHoleExplicit === false);
  const sortedByArea = [...closedPolygons].sort((a, b) => b.area - a.area);
  const outerPoly = explicitOuter || sortedByArea[0];

  const boundary_loops = closedPolygons.map((poly) => {
    const isHole =
      poly.isHoleExplicit !== null
        ? poly.isHoleExplicit
        : outerPoly && poly.id !== outerPoly.id
        ? isPointInsidePolygon(poly.vertices[0], outerPoly.vertices)
        : false;

    return {
      id: poly.id,
      is_hole: isHole,
      vertices: poly.vertices,
    };
  });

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
          id: bc.id ?? idx + 1,
          type: 'node_support',
          node_id: matchedNode.id,
          support_type: bc.support_type || 'pinned',
          tolerance: 1e-6,
        };
      }

      return {
        id: bc.id ?? idx + 1,
        type: 'line_support',
        start: { x: px, y: py },
        end: { x: px, y: py },
        support_type: bc.support_type || 'pinned',
        tolerance: 1e-4,
      };
    }

    return {
      id: bc.id ?? idx + 1,
      type: 'line_support',
      start: { x: Number(bc.selection.start[0]), y: Number(bc.selection.start[1]) },
      end: { x: Number(bc.selection.end[0]), y: Number(bc.selection.end[1]) },
      support_type: bc.support_type || 'roller_y',
      tolerance: Number(bc.selection.tolerance ?? 1e-6),
    };
  });

  // Flatten point_loads, line_loads, and nodal_loads into LoadInput[]
  const loads = [];
  let loadCounter = 1;

  for (const pl of project.loads?.point_loads || []) {
    loads.push({
      id: loadCounter++,
      type: 'point_load',
      location: { x: Number(pl.location[0]), y: Number(pl.location[1]) },
      fx: Number(pl.force?.fx ?? 0),
      fy: Number(pl.force?.fy ?? 0),
      maximum_snap_distance:
        pl.maximum_snap_distance != null ? Number(pl.maximum_snap_distance) : 1e-4,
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
      circular_holes: circularHoles,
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
    visualization: project.visualization || {},
  };
}