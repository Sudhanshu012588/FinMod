from FinModEngine.Meshing.TwoDimensionObj import PlanarMesher


def generate_mesh(geometry, region_id, config):

    mesher = PlanarMesher(geometry)

    mesh_config = PlanarMesher.MeshConfig(
        mesh_quality=config.mesh_quality,
        enable_edge_flipping=config.enable_edge_flipping,
        smoothing_iterations=config.smoothing_iterations
    )

    success = mesher.mesh_region(
        region_id,
        mesh_config
    )

    if not success:
        raise RuntimeError("Mesh generation failed.")

    elements = mesher.get_elements()

    if not elements:
        raise RuntimeError("Mesher generated zero elements.")

    return {
        "mesher": mesher,
        "elements": elements,
        "node_count": len(geometry.get_nodes()),
        "element_count": len(elements),
        "used_edge_length": mesher.used_edge_length
    }