from __future__ import annotations

import numpy as np

from FinModEngine.Solver.Solver_2D.Solver import (
    calculate_area,
    calculate_B_mat,
    calculate_D_mat,
    assemble_global_stiffness,
)

from app.services.geometry_service import build_geometry
from app.services.meshing_service import generate_mesh
from app.services.support_service import apply_supports
from app.services.loading_service import apply_loads


# ===================================================
# POST-PROCESSING HELPERS
# ===================================================

def _von_mises(sx, sy, txy):

    return float(
        np.sqrt(
            sx**2 - sx * sy + sy**2 + 3.0 * txy**2
        )
    )


def _principal(sx, sy, txy):

    avg = 0.5 * (sx + sy)

    r = np.sqrt(
        (0.5 * (sx - sy)) ** 2 + txy**2
    )

    return float(avg + r), float(avg - r)


def _rng(vals):

    if len(vals) == 0:
        return {"min": 0.0, "max": 0.0}

    return {
        "min": float(np.min(vals)),
        "max": float(np.max(vals))
    }


# ===================================================
# MAIN SOLVER SERVICE
# ===================================================

def solver_service(req):

    # ---------------------------------------------------
    # 1. MATERIAL
    # ---------------------------------------------------

    mat = req.material

    E = mat.young_modulus
    v = mat.poisson_ratio
    t = mat.thickness


    # ---------------------------------------------------
    # 2. PREPROCESSING
    # ---------------------------------------------------

    geometry_result = build_geometry(req)

    geo = geometry_result["geometry"]

    region_id = geometry_result["region_id"]


    # ---------------------------------------------------
    # 3. MESH GENERATION
    # ---------------------------------------------------

    mesh_result = generate_mesh(
        geo,
        region_id,
        req.meshing
    )

    elements = mesh_result["elements"]

    if not elements:
        raise ValueError("Mesh generation produced no elements.")


    # ---------------------------------------------------
    # 4. BOUNDARY CONDITIONS
    # ---------------------------------------------------

    bc = apply_supports(
        geo,
        elements,
        req.supports
    )


    # ---------------------------------------------------
    # 5. LOAD ASSEMBLY
    # ---------------------------------------------------

    load_result = apply_loads(
        geo,
        elements,
        req.loads,
        req.body_acceleration
    )

    node_to_index = load_result["node_to_index"]

    F = np.asarray(
        load_result["force_vector"],
        dtype=float
    ).reshape(-1)

    n_dofs = 2 * len(node_to_index)

    if len(F) != n_dofs:
        raise ValueError(
            f"Invalid force vector size: expected {n_dofs}, got {len(F)}."
        )


    # ---------------------------------------------------
    # 6. GLOBAL STIFFNESS MATRIX
    # ---------------------------------------------------

    K = assemble_global_stiffness(
        elements,
        geo,
        node_to_index,
        E,
        v,
        t
    )


    # ---------------------------------------------------
    # 7. APPLY BOUNDARY CONDITIONS
    # ---------------------------------------------------

    prescribed = bc.get_prescribed_dof_map(node_to_index)

    if not prescribed:

        raise ValueError(
            "No supports defined: the structure is free to move."
        )

    if any(dof < 0 or dof >= n_dofs for dof in prescribed):

        raise ValueError(
            "Boundary condition contains an invalid degree of freedom."
        )

    fixed_dofs = np.array(
        sorted(prescribed),
        dtype=int
    )

    free_dofs = np.array(
        [i for i in range(n_dofs) if i not in prescribed],
        dtype=int
    )

    U = np.zeros(n_dofs)

    for dof, value in prescribed.items():

        U[dof] = value


    # ---------------------------------------------------
    # 8. SOLVE KU = F
    # ---------------------------------------------------

    if len(free_dofs) > 0:

        Kff = K[np.ix_(free_dofs, free_dofs)]

        Kfc = K[np.ix_(free_dofs, fixed_dofs)]

        Ff = F[free_dofs] - Kfc @ U[fixed_dofs]

        try:

            U[free_dofs] = np.linalg.solve(
                Kff,
                Ff
            )

        except np.linalg.LinAlgError:

            raise ValueError(
                "Stiffness matrix is singular. "
                "Check supports, connectivity and rigid body modes."
            )


    # ---------------------------------------------------
    # 9. SUPPORT REACTIONS
    # ---------------------------------------------------

    R = K @ U - F


    # ---------------------------------------------------
    # 10. ELEMENT STRAIN AND STRESS
    # ---------------------------------------------------

    nodes = {
        n.id: n
        for n in geo.get_nodes()
    }

    D = calculate_D_mat(E, v)

    n_nodes = len(node_to_index)

    acc_strain = np.zeros((n_nodes, 3))

    acc_stress = np.zeros((n_nodes, 3))

    acc_w = np.zeros(n_nodes)

    element_results = []


    for e_idx, el in enumerate(elements):

        ids = [el.n0, el.n1, el.n2]

        en = [nodes[i] for i in ids]

        A = calculate_area(en)

        if A <= 0:

            raise ValueError(
                f"Invalid element area in element {e_idx}: {A}"
            )

        B = calculate_B_mat(en, A)


        # --------------------------------
        # Element DOFs
        # --------------------------------

        dofs = []

        for nid in ids:

            i = node_to_index[nid]

            dofs.extend([
                2 * i,
                2 * i + 1
            ])


        ue = U[dofs]


        # --------------------------------
        # Strain
        # --------------------------------

        eps = B @ ue

        # --------------------------------
        # Stress
        # --------------------------------

        sig = D @ eps


        # --------------------------------
        # Principal Stress
        # --------------------------------

        s1, s2 = _principal(
            sig[0],
            sig[1],
            sig[2]
        )


        # --------------------------------
        # Element Results
        # --------------------------------

        element_results.append({

            "id": getattr(el, "id", e_idx),

            "nodes": ids,

            "strain": {

                "exx": float(eps[0]),

                "eyy": float(eps[1]),

                "gxy": float(eps[2])

            },

            "stress": {

                "sxx": float(sig[0]),

                "syy": float(sig[1]),

                "txy": float(sig[2]),

                "von_mises": _von_mises(*sig),

                "principal_1": s1,

                "principal_2": s2

            }

        })


        # --------------------------------
        # Area-weighted Nodal Smoothing
        # --------------------------------

        for nid in ids:

            i = node_to_index[nid]

            acc_strain[i] += A * eps

            acc_stress[i] += A * sig

            acc_w[i] += A


    # ---------------------------------------------------
    # 11. NODAL STRAIN AND STRESS
    # ---------------------------------------------------

    acc_w[acc_w == 0] = 1.0

    nodal_strain = acc_strain / acc_w[:, None]

    nodal_stress = acc_stress / acc_w[:, None]


    # ---------------------------------------------------
    # 12. NODAL RESULTS
    # ---------------------------------------------------

    nodal_results = []


    for nid, i in node_to_index.items():

        node = nodes[nid]

        ux = U[2 * i]

        uy = U[2 * i + 1]

        sx, sy, txy = nodal_stress[i]


        nodal_results.append({

            "id": nid,

            "x": float(node.x),

            "y": float(node.y),

            "ux": float(ux),

            "uy": float(uy),

            "u_magnitude": float(
                np.hypot(ux, uy)
            ),

            "reaction": {

                "rx": float(R[2 * i]),

                "ry": float(R[2 * i + 1])

            },

            "strain": {

                "exx": float(nodal_strain[i][0]),

                "eyy": float(nodal_strain[i][1]),

                "gxy": float(nodal_strain[i][2])

            },

            "stress": {

                "sxx": float(sx),

                "syy": float(sy),

                "txy": float(txy),

                "von_mises": _von_mises(
                    sx,
                    sy,
                    txy
                )

            }

        })


    # ---------------------------------------------------
    # 13. SUMMARY
    # ---------------------------------------------------

    summary = {

        "max_displacement": float(
            max(n["u_magnitude"] for n in nodal_results)
        ),

        "displacement_range": _rng([
            n["u_magnitude"]
            for n in nodal_results
        ]),

        "von_mises_range_elements": _rng([
            e["stress"]["von_mises"]
            for e in element_results
        ]),

        "von_mises_range_nodes": _rng([
            n["stress"]["von_mises"]
            for n in nodal_results
        ]),

        "sxx_range": _rng([
            e["stress"]["sxx"]
            for e in element_results
        ]),

        "syy_range": _rng([
            e["stress"]["syy"]
            for e in element_results
        ]),

        "txy_range": _rng([
            e["stress"]["txy"]
            for e in element_results
        ])

    }


    # ---------------------------------------------------
    # 14. FINAL RESPONSE
    # ---------------------------------------------------

    return {

        "success": True,

        "analysis_status": "solved",

        "summary": summary,

        "nodes": nodal_results,

        "elements": element_results,

        "used_edge_length": mesh_result.get(
            "used_edge_length"
        )

    }