export function createDefaultFinModProject(name = 'Untitled_Model') {
  return {
    id: `proj_${Date.now()}`,
    name,
    updatedAt: new Date().toISOString(),
    backendEndpoint: 'http://127.0.0.1:8000/api/finmod/mesh',
    geometry: {
      nodes: [],
      shapes: [], // 'line', 'polyline', 'rectangle', 'circle', 'arc'
    },
    boundary_conditions: [],
    loads: {
      nodal_loads: [],
      point_loads: [],
      line_loads: [],
      body_acceleration: {
        ax: 0.0,
        ay: 0.0,
        units: 'm/s^2',
      },
      pressure_loads: [],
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

export function buildBackendPayload(project) {
  return {
    geometry: project.geometry,
    boundary_conditions: project.boundary_conditions,
    loads: project.loads,
    solver: project.solver,
    post_processing: project.post_processing,
    visualization: project.visualization,
    export: project.export,
  };
}