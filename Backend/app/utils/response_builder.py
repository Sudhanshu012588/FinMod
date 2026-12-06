def build_analysis_response(
    geometry,
    elements,
    node_to_index,
    bc,
    force_vector,
    visualization
):

    nodes = []

    for node_id in node_to_index:

        node = geometry.get_node(node_id)

        nodes.append({
            "id": node.id,
            "x": node.x,
            "y": node.y
        })

    element_data = []

    for element in elements:

        element_data.append({
            "id": element.id,
            "nodes": [
                element.n0,
                element.n1,
                element.n2
            ],
            "region_id": element.region_id
        })

    constraints = []

    for constraint in bc.get_constraints():

        constraints.append({
            "node_id": constraint.node_id,
            "dof": constraint.dof.name,
            "value": constraint.value
        })

    return {
        "success": True,
        "analysis_status": "preprocessing_completed",
        "message": (
            "Geometry, mesh, supports and loads were prepared. "
            "Structural solving is not yet connected."
        ),
        "mesh": {
            "node_count": len(nodes),
            "element_count": len(element_data),
            "nodes": nodes,
            "elements": element_data
        },
        "supports": constraints,
        "force_vector": force_vector,
        "visualization": visualization
    }