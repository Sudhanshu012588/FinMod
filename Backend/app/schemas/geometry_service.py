from FinModEngine.Meshing.TwoDimensionObj import Geometry


def build_geometry(request):

    geo = Geometry()

    loop_id_map = {}

    outer_loop_count = 0

    # --------------------------------
    # Polygonal boundary loops
    # --------------------------------

    for loop in request.geometry.boundary_loops:

        if loop.is_hole:
            pass
        else:
            outer_loop_count += 1

        node_ids = []

        for point in loop.vertices:

            node_id = geo.add_node(
                point.x,
                point.y
            )

            node_ids.append(node_id)

        internal_loop_id = geo.add_boundary_loop(
            node_ids,
            is_hole=loop.is_hole,
            allow_discontinuities=True
        )

        if internal_loop_id < 0:
            raise ValueError(
                f"Failed to construct boundary loop {loop.id}"
            )

        loop_id_map[loop.id] = internal_loop_id

    if outer_loop_count != 1:
        raise ValueError(
            "The current PlanarMesher supports exactly one outer boundary per region."
        )

    # --------------------------------
    # Circular holes
    # --------------------------------

    for hole in request.geometry.circular_holes:

        hole_id = geo.add_circular_hole(
            hole.center.x,
            hole.center.y,
            hole.radius,
            hole.segments
        )

        if hole_id < 0:
            raise ValueError(
                f"Failed to construct circular hole {hole.id}"
            )

        loop_id_map[hole.id] = hole_id

    # --------------------------------
    # Material
    # --------------------------------

    material = request.material

    material_id = geo.add_material(
        material.young_modulus,
        material.poisson_ratio,
        material.density,
        material.thickness
    )

    if material_id < 0:
        raise ValueError("Failed to create material.")

    # --------------------------------
    # Region
    # --------------------------------

    loop_ids = list(loop_id_map.values())

    region_id = geo.add_region(
        loop_ids,
        material_id
    )

    if region_id < 0:
        raise ValueError("Failed to create region.")

    surface_id = geo.add_surface(
        loop_ids,
        [region_id]
    )

    if surface_id < 0:
        raise ValueError("Failed to create surface.")

    return {
        "geometry": geo,
        "region_id": region_id,
        "material_id": material_id,
        "loop_id_map": loop_id_map
    }