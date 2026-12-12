from __future__ import annotations

import numpy as np
import matplotlib.pyplot as plt
import matplotlib.tri as mtri
import sys
from FinModEngine.Loading.Loads import LoadConditions
from FinModEngine.Meshing.TwoDimensionObj import Geometry,PlanarMesher,clamp01, TriangleElement
from FinModEngine.Supports.Supports import (
    BoundaryConditions,
    SupportType,
    build_node_index_map,
)
from Assemble import export_fem_model_svg


def calculate_area(nodes):
    x1, y1 = nodes[0].x, nodes[0].y
    x2, y2 = nodes[1].x, nodes[1].y
    x3, y3 = nodes[2].x, nodes[2].y

    return 0.5 * abs(
        x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)
    )


def calculate_B_mat(nodes, area):
    x = [node.x for node in nodes]
    y = [node.y for node in nodes]

    b = [y[1] - y[2], y[2] - y[0], y[0] - y[1]]
    c = [x[2] - x[1], x[0] - x[2], x[1] - x[0]]

    B = np.array([
        [b[0], 0, b[1], 0, b[2], 0],
        [0, c[0], 0, c[1], 0, c[2]],
        [c[0], b[0], c[1], b[1], c[2], b[2]]
    ])

    return B / (2 * area)


def calculate_D_mat(E, v):
    return (E / (1 - v**2)) * np.array([
        [1, v, 0],
        [v, 1, 0],
        [0, 0, (1 - v) / 2]
    ])


def assemble_global_stiffness(elements, geo, node_to_index, E, v, t):
    nodes = {node.id: node for node in geo.get_nodes()}
    total_dofs = 2 * len(node_to_index)
    K = np.zeros((total_dofs, total_dofs))
    D = calculate_D_mat(E, v)

    for element in elements:
        element_nodes = [nodes[element.n0], nodes[element.n1], nodes[element.n2]]

        A = calculate_area(element_nodes)
        B = calculate_B_mat(element_nodes, A)
        Ke = t * A * (B.T @ D @ B)

        dofs = []
        for node_id in [element.n0, element.n1, element.n2]:
            i = node_to_index[node_id]
            dofs.extend([2 * i, 2 * i + 1])

        K[np.ix_(dofs, dofs)] += Ke

    return K


def solve(geo, elements, bc, loads, E, v, t):
    node_to_index = build_node_index_map(elements)

    K = assemble_global_stiffness(elements, geo, node_to_index, E, v, t)

    F = np.asarray(
        loads.assemble_loads(geo, elements, node_to_index, 0.0, 0.0),
        dtype=float
    ).reshape(-1)

    prescribed = bc.get_prescribed_dof_map(node_to_index)

    fixed_dofs = sorted(prescribed)
    free_dofs = [i for i in range(len(F)) if i not in prescribed]

    U = np.zeros(len(F))

    for dof, value in prescribed.items():
        U[dof] = value

    Kff = K[np.ix_(free_dofs, free_dofs)]
    Ff = F[free_dofs]

    if fixed_dofs:
        Ff -= K[np.ix_(free_dofs, fixed_dofs)] @ U[fixed_dofs]

    U[free_dofs] = np.linalg.solve(Kff, Ff)

    R = K @ U - F

    displacement = {
        node_id: {
            "ux": U[2 * i],
            "uy": U[2 * i + 1],
            "magnitude": np.hypot(U[2 * i], U[2 * i + 1])
        }
        for node_id, i in node_to_index.items()
    }

    reactions = {
        node_id: {
            "rx": R[2 * i],
            "ry": R[2 * i + 1]
        }
        for node_id, i in node_to_index.items()
    }

    return {
        "displacement": displacement,
        "reactions": reactions,
        "U": U,
        "R": R,
        "K": K,
        "F": F,
        "node_to_index": node_to_index
    }


def visualize_displacement(geo, elements, displacement, scale=1000):
    nodes = {node.id: node for node in geo.get_nodes()}
    fig, ax = plt.subplots(figsize=(10, 8))

    for element in elements:
        ids = [element.n0, element.n1, element.n2]
        original = [nodes[i] for i in ids]

        x = [n.x for n in original] + [original[0].x]
        y = [n.y for n in original] + [original[0].y]
        ax.plot(x, y, 'b--')

        xd = [nodes[i].x + scale * displacement[i]["ux"] for i in ids]
        yd = [nodes[i].y + scale * displacement[i]["uy"] for i in ids]

        ax.plot(xd + [xd[0]], yd + [yd[0]], 'r-')

    ax.set_aspect("equal")
    ax.set_xlabel("X (m)")
    ax.set_ylabel("Y (m)")
    ax.set_title(f"Deformed Structure (Scale = {scale})")
    ax.plot([], [], 'b--', label="Original")
    ax.plot([], [], 'r-', label="Deformed")
    ax.legend()
    ax.grid(True)
    plt.show()
def plot_displacement_contour(geo, elements, displacement, scale=1000):
    nodes = {node.id: node for node in geo.get_nodes()}

    node_ids = list(displacement.keys())
    node_to_index = {node_id: i for i, node_id in enumerate(node_ids)}

    x, y, values = [], [], []

    for node_id in node_ids:
        node = nodes[node_id]

        ux = displacement[node_id]["ux"]
        uy = displacement[node_id]["uy"]

        x.append(node.x + scale * ux)
        y.append(node.y + scale * uy)
        values.append(displacement[node_id]["magnitude"])

    triangles = [
        [
            node_to_index[element.n0],
            node_to_index[element.n1],
            node_to_index[element.n2]
        ]
        for element in elements
    ]

    triangulation = mtri.Triangulation(x, y, triangles)

    fig, ax = plt.subplots(figsize=(10, 8))

    contour = ax.tricontourf(
        triangulation,
        values,
        levels=30,
        cmap="RdYlGn_r"
    )

    ax.triplot(
        triangulation,
        color="black",
        linewidth=0.25,
        alpha=0.35
    )

    cbar = fig.colorbar(contour, ax=ax)
    cbar.set_label("Displacement Magnitude (m)")

    ax.set_title("Displacement Magnitude Contour")
    ax.set_xlabel("X (m)")
    ax.set_ylabel("Y (m)")
    ax.set_aspect("equal")
    ax.grid(False)

    plt.tight_layout()
    plt.show()

def main():

    E = 210e9
    v = 0.3
    t = 0.01

    geo = Geometry()

    # 1. Square plate (4.0 m x 4.0 m) — save corner node IDs
    n_bl = geo.add_node(0.0, 0.0)
    n_br = geo.add_node(4.0, 0.0)
    n_tr = geo.add_node(4.0, 4.0)
    n_tl = geo.add_node(0.0, 4.0)

    outer_nodes = [n_bl, n_br, n_tr, n_tl]

    outer_loop = geo.add_boundary_loop(
        outer_nodes,
        is_hole=False,
        allow_discontinuities=True,
    )

    mesh_quality = clamp01(0.4)

    # 2. Central circular hole (center at (2.0, 2.0), radius 0.8 m)
    hole_radius = 0.8
    hole_segments = 16 + int(round(mesh_quality * 64.0))
    circular_hole = geo.add_circular_hole(
        2.0, 2.0, hole_radius, hole_segments
    )

    if outer_loop < 0 or circular_hole < 0:
        print("Failed to construct geometry loops.", file=sys.stderr)
        return 1

    steel = geo.add_material(E, v, 7850.0, t)

    region = geo.add_region([outer_loop, circular_hole], steel)
    geo.add_surface([outer_loop, circular_hole], [region])

    mesher = PlanarMesher(geo)

    config = PlanarMesher.MeshConfig(
        mesh_quality=mesh_quality,
        enable_edge_flipping=True,
        smoothing_iterations=3,
    )

    if not mesher.mesh_region(region, config):
        print("Meshing failed.", file=sys.stderr)
        return 1

    elements = mesher.get_elements()

    # 3. Statically determinate corner supports (prevents rigid-body translation & rotation)
    bc = BoundaryConditions()
    # bc.add_support(n_bl, SupportType.FIXED)     # UX = 0, UY = 0 at (0, 0)
    # bc.add_support(n_br, SupportType.ROLLER_Y)  # UY = 0 at (4, 0)
    bc.display()

    # 4. Equal and opposite UDL on left (x = 0) and right (x = 4) edges (uniaxial tension: 100 kN/m)
    loads = LoadConditions()

    loads.add_line_load(
        0.0, 0.0, 0.0, 4.0,
        -100000.0, 0.0,  # 100 kN/m pulling left (-x)
    )

    loads.add_line_load(
        4.0, 0.0, 4.0, 4.0,
        100000.0, 0.0,   # 100 kN/m pulling right (+x)
    )

    node_to_index = build_node_index_map(elements)

    F = loads.assemble_loads(
        geo, elements, node_to_index, 0.0, 0.0
    )

    results = solve(geo, elements, bc, loads, E, v, t)

    export_fem_model_svg(
        geo,
        elements,
        results["node_to_index"],
        bc,
        results["F"],
        "Plate_Hole_Opposite_UDL.svg",
        show_node_ids=False,
    )
    # visualize_displacement(
    #     geo, elements, results["displacement"], scale=1000
    # )
    plot_displacement_contour(geo,elements,results["displacement"])

    return 0

if __name__ == "__main__":
    raise SystemExit(main())