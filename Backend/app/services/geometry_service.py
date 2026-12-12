from FinModEngine.Meshing.TwoDimensionObj import Geometry


def build_geometry(request):

    geo = Geometry()

    loop_id_map = {}
    loop_ids = []
    outer_loop_count = 0

    # --------------------------------
    # Polygonal boundary loops
    # --------------------------------

    for loop in getattr(request.geometry, "boundary_loops", []) or []:

        if not loop.is_hole:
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

        loop_id_map[("boundary", loop.id)] = internal_loop_id
        loop_ids.append(internal_loop_id)

    # --------------------------------
    # Optional circular outer regions
    # --------------------------------

    for circle in getattr(request.geometry, "circular_boundaries", []) or []:

        outer_loop_count += 1

        internal_loop_id = geo.add_circular_boundary(
            circle.center.x,
            circle.center.y,
            circle.radius,
            circle.segments
        )

        if internal_loop_id < 0:
            raise ValueError(
                f"Failed to construct circular boundary {circle.id}"
            )

        loop_id_map[("circular_boundary", circle.id)] = internal_loop_id
        loop_ids.append(internal_loop_id)

    if outer_loop_count != 1:
        raise ValueError(
            "The current PlanarMesher supports exactly one outer boundary per region."
        )

    # --------------------------------
    # Circular holes (unmeshed voids)
    # --------------------------------

    for hole in getattr(request.geometry, "circular_holes", []) or []:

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

        loop_id_map[("circular_hole", hole.id)] = hole_id
        loop_ids.append(hole_id)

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
    # Region & Surface
    # --------------------------------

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