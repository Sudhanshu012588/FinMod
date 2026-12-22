from FinModEngine.Loading.Loads import LoadConditions
from FinModEngine.Supports.Supports import build_node_index_map


def apply_loads(
    geometry,
    elements,
    load_data,
    acceleration
):

    loads = LoadConditions()

    node_to_index = build_node_index_map(elements)

    # --------------------------------
    # Applied loads
    # --------------------------------

    for load in load_data:

        # Nodal load
        if load.type == "nodal_load":

            if load.node_id is None:
                raise ValueError(
                    "Nodal load requires node_id."
                )

            loads.add_nodal_load(
                load.node_id,
                load.fx,
                load.fy
            )

        # Point load
        elif load.type == "point_load":

            if load.location is None:
                raise ValueError(
                    "Point load requires location."
                )

            # Validate snapping distance before calling the engine.
            nearest_distance = float("inf")
            nearest_node = None

            for node_id in node_to_index:

                node = geometry.get_node(node_id)

                distance = (
                    (node.x - load.location.x) ** 2
                    + (node.y - load.location.y) ** 2
                ) ** 0.5

                if distance < nearest_distance:
                    nearest_distance = distance
                    nearest_node = node_id

            if load.maximum_snap_distance is not None:

                if nearest_distance > load.maximum_snap_distance:
                    raise ValueError(
                        f"Point load {load.id} is too far from the mesh. "
                        f"Nearest distance: {nearest_distance}"
                    )

            if nearest_node is None:
                raise ValueError(f"No mesh nodes available for point load {load.id}.")

            loads.add_nodal_load(
                nearest_node,
                load.fx,
                load.fy
            )

        # Distributed line load
        elif load.type == "line_load":

            if load.start is None or load.end is None:
                raise ValueError(
                    "Line load requires start and end."
                )

            loads.add_line_load(
                load.start.x,
                load.start.y,
                load.end.x,
                load.end.y,
                load.qx,
                load.qy
            )

        else:
            raise ValueError(
                f"Unsupported load type: {load.type}"
            )

    # --------------------------------
    # Assemble global force vector
    # --------------------------------

    F = loads.assemble_loads(
        geometry,
        elements,
        node_to_index,
        acceleration.ax,
        acceleration.ay
    )

    return {
        "loads": loads,
        "node_to_index": node_to_index,
        "force_vector": F
    }