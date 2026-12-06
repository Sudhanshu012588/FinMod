from FinModEngine.Supports.Supports import (
    BoundaryConditions,
    SupportType,
    DOF
)


SUPPORT_MAP = {
    "fixed": SupportType.FIXED,
    "pinned": SupportType.PINNED,
    "roller_x": SupportType.ROLLER_X,
    "roller_y": SupportType.ROLLER_Y
}


DOF_MAP = {
    "ux": DOF.UX,
    "uy": DOF.UY
}


def apply_supports(geometry, elements, support_data):

    bc = BoundaryConditions()

    for support in support_data:

        support_type = support.support_type

        if support.type != "displacement_constraint":

            if support_type not in SUPPORT_MAP:
                raise ValueError(
                    f"Invalid support type in support {support.id}"
                )

            st = SUPPORT_MAP[support_type]

        # --------------------------------
        # Node support
        # --------------------------------

        if support.type == "node_support":

            if support.node_id is None:
                raise ValueError("Node support requires node_id.")

            bc.add_support(
                support.node_id,
                st
            )

        # --------------------------------
        # Line support
        # --------------------------------

        elif support.type == "line_support":

            if support.start is None or support.end is None:
                raise ValueError("Line support requires start and end.")

            count = bc.add_line_support(
                geometry,
                elements,
                support.start.x,
                support.start.y,
                support.end.x,
                support.end.y,
                st,
                support.tolerance
            )

            if count == 0:
                raise ValueError(
                    f"No mesh nodes found for support {support.id}"
                )

        # --------------------------------
        # Circular support
        # --------------------------------

        elif support.type == "circle_support":

            if support.center is None or support.radius is None:
                raise ValueError(
                    "Circular support requires center and radius."
                )

            count = bc.add_circle_support(
                geometry,
                elements,
                support.center.x,
                support.center.y,
                support.radius,
                st,
                support.tolerance
            )

            if count == 0:
                raise ValueError(
                    f"No mesh nodes found for support {support.id}"
                )

        # --------------------------------
        # Prescribed displacement
        # --------------------------------

        elif support.type == "displacement_constraint":

            if support.node_id is None or support.dof is None:
                raise ValueError(
                    "Displacement constraint requires node_id and dof."
                )

            bc.add_constraint(
                support.node_id,
                DOF_MAP[support.dof],
                support.value
            )

        else:
            raise ValueError(
                f"Unsupported support operation: {support.type}"
            )

    return bc