from __future__ import annotations

import math
import sys
from collections import Counter
from dataclasses import dataclass
from typing import TYPE_CHECKING, Dict, List, Tuple

if TYPE_CHECKING:
    # Assumes equivalent types exist in your meshing module
    from meshing.two_dimension_obj import Geometry, TriangleElement


@dataclass
class _NodalLoad:
    node_id: int
    fx: float
    fy: float


@dataclass
class _PointLoad:
    x: float
    y: float
    fx: float
    fy: float


@dataclass
class _LineLoad:
    x1: float
    y1: float
    x2: float
    y2: float
    qx: float  # force per unit edge length (N/m), thickness already included
    qy: float


class LoadConditions:
    def __init__(self) -> None:
        self._nodal_loads: List[_NodalLoad] = []
        self._point_loads: List[_PointLoad] = []
        self._line_loads: List[_LineLoad] = []

    # ------------------------------------------------
    # Add force to the global force vector
    # ------------------------------------------------
    @staticmethod
    def _add_force(
        F: List[float],
        node_to_index: Dict[int, int],
        node_id: int,
        fx: float,
        fy: float,
    ) -> None:
        if node_id not in node_to_index:
            raise RuntimeError(
                f"Load applied to node {node_id} which is not present in the mesh."
            )

        index = node_to_index[node_id]
        F[2 * index] += fx
        F[2 * index + 1] += fy

    # ------------------------------------------------
    # Is a point on a segment? tol is an absolute distance.
    # ------------------------------------------------
    @staticmethod
    def _point_on_segment(
        px: float,
        py: float,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        tol: float,
    ) -> bool:
        dx = x2 - x1
        dy = y2 - y1
        length = math.hypot(dx, dy)

        if length < 1e-14:
            return False

        t = ((px - x1) * dx + (py - y1) * dy) / (length * length)
        t_tol = tol / length

        if t < -t_tol or t > 1.0 + t_tol:
            return False

        closest_x = x1 + t * dx
        closest_y = y1 + t * dy

        return math.hypot(px - closest_x, py - closest_y) <= tol

    # ------------------------------------------------
    # Boundary edges = edges used by exactly one triangle
    # ------------------------------------------------
    @staticmethod
    def _get_boundary_edges(
        elements: List[TriangleElement],
    ) -> List[Tuple[int, int]]:
        edge_count: Counter[Tuple[int, int]] = Counter()

        for el in elements:
            for a, b in ((el.n0, el.n1), (el.n1, el.n2), (el.n2, el.n0)):
                edge = (a, b) if a <= b else (b, a)
                edge_count[edge] += 1

        return [edge for edge, count in edge_count.items() if count == 1]

    # =================================================
    # 0. NODE ID -> DOF INDEX MAP
    # =================================================
    @staticmethod
    def build_node_index(elements: List[TriangleElement]) -> Dict[int, int]:
        ids = set()
        for el in elements:
            ids.update((el.n0, el.n1, el.n2))

        sorted_ids = sorted(ids)
        return {node_id: idx for idx, node_id in enumerate(sorted_ids)}

    # =================================================
    # 1. NODAL FORCE (by node id)
    # =================================================
    def add_nodal_load(self, node_id: int, fx: float, fy: float) -> None:
        if not (math.isfinite(fx) and math.isfinite(fy)):
            raise ValueError("Invalid nodal force.")

        self._nodal_loads.append(_NodalLoad(node_id, fx, fy))

    # =================================================
    # 1b. POINT FORCE (by coordinates)
    # =================================================
    def add_point_load(self, x: float, y: float, fx: float, fy: float) -> None:
        if not (
            math.isfinite(x)
            and math.isfinite(y)
            and math.isfinite(fx)
            and math.isfinite(fy)
        ):
            raise ValueError("Invalid point load.")

        self._point_loads.append(_PointLoad(x, y, fx, fy))

    # =================================================
    # 2. DISTRIBUTED LINE LOAD
    # =================================================
    def add_line_load(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        qx: float,
        qy: float,
    ) -> None:
        if not (
            math.isfinite(x1)
            and math.isfinite(y1)
            and math.isfinite(x2)
            and math.isfinite(y2)
            and math.isfinite(qx)
            and math.isfinite(qy)
        ):
            raise ValueError("Invalid line load.")

        if math.hypot(x2 - x1, y2 - y1) < 1e-12:
            raise ValueError("Line load has zero length.")

        self._line_loads.append(_LineLoad(x1, y1, x2, y2, qx, qy))

    # =================================================
    # 3. ASSEMBLE GLOBAL FORCE VECTOR
    # =================================================
    def assemble_loads(
        self,
        geom: Geometry,
        elements: List[TriangleElement],
        node_to_index: Dict[int, int],
        ax: float = 0.0,
        ay: float = 0.0,
    ) -> List[float]:
        if not node_to_index or not elements:
            raise RuntimeError("Mesh contains no active nodes or elements.")

        if not (math.isfinite(ax) and math.isfinite(ay)):
            raise ValueError("Invalid body acceleration.")

        total_dofs = 2 * len(node_to_index)
        F = [0.0] * total_dofs

        # Mesh size, used for tolerances
        min_x = min_y = float("inf")
        max_x = max_y = float("-inf")

        for node_id in node_to_index:
            n = geom.get_node(node_id)
            if n is None:
                raise RuntimeError(f"Mesh node {node_id} not found in geometry.")
            min_x = min(min_x, n.x)
            max_x = max(max_x, n.x)
            min_y = min(min_y, n.y)
            max_y = max(max_y, n.y)

        diag = math.hypot(max_x - min_x, max_y - min_y)
        tol = 1e-6 * max(diag, 1e-12)

        # ---------------------------------------------
        # A. NODAL LOADS (by id)
        # ---------------------------------------------
        for load in self._nodal_loads:
            self._add_force(F, node_to_index, load.node_id, load.fx, load.fy)

        # ---------------------------------------------
        # A2. POINT LOADS (by coordinates)
        # ---------------------------------------------
        for load in self._point_loads:
            best_id = -1
            best_dist = float("inf")

            for node_id in node_to_index:
                n = geom.get_node(node_id)
                d = math.hypot(n.x - load.x, n.y - load.y)
                if d < best_dist:
                    best_dist = d
                    best_id = node_id

            if best_id < 0 or best_dist > tol:
                raise RuntimeError(
                    f"No mesh node at point load location ({load.x}, {load.y}). "
                    f"Nearest node is {best_dist} away."
                )

            self._add_force(F, node_to_index, best_id, load.fx, load.fy)

        # ---------------------------------------------
        # B. DISTRIBUTED LINE LOADS
        # ---------------------------------------------
        boundary_edges = self._get_boundary_edges(elements)

        for load in self._line_loads:
            load_length = math.hypot(load.x2 - load.x1, load.y2 - load.y1)
            matched_length = 0.0
            matched_edges = 0

            for n1, n2 in boundary_edges:
                a = geom.get_node(n1)
                b = geom.get_node(n2)

                if a is None or b is None:
                    raise RuntimeError("Invalid boundary node.")

                on_segment = self._point_on_segment(
                    a.x, a.y, load.x1, load.y1, load.x2, load.y2, tol
                ) and self._point_on_segment(
                    b.x, b.y, load.x1, load.y1, load.x2, load.y2, tol
                )

                if not on_segment:
                    continue

                length = math.hypot(b.x - a.x, b.y - a.y)

                # Uniform load on a linear edge: half of the total to each end node
                fx = load.qx * length / 2.0
                fy = load.qy * length / 2.0

                self._add_force(F, node_to_index, n1, fx, fy)
                self._add_force(F, node_to_index, n2, fx, fy)

                matched_length += length
                matched_edges += 1

            if matched_edges == 0:
                raise RuntimeError(
                    f"Line load from ({load.x1}, {load.y1}) to ({load.x2}, {load.y2}) "
                    "does not lie on any mesh boundary edge."
                )

            if abs(matched_length - load_length) > 1e-4 * load_length:
                print(
                    f"Warning: line load covers {matched_length} of boundary "
                    f"but was defined with length {load_length}. "
                    "Part of it is not on the boundary.",
                    file=sys.stderr,
                )

        # ---------------------------------------------
        # C. BODY FORCES
        # ---------------------------------------------
        if ax != 0.0 or ay != 0.0:
            for el in elements:
                n0 = geom.get_node(el.n0)
                n1 = geom.get_node(el.n1)
                n2 = geom.get_node(el.n2)

                if n0 is None or n1 is None or n2 is None:
                    raise RuntimeError("Invalid element connectivity.")

                cross = (n1.x - n0.x) * (n2.y - n0.y) - (n2.x - n0.x) * (n1.y - n0.y)
                area = 0.5 * abs(cross)

                if area <= 1e-14:
                    raise RuntimeError("Degenerate triangular element.")

                region = geom.get_region(el.region_id)
                if region is None:
                    raise RuntimeError("Invalid element region.")

                material = geom.get_material(region.material_id)
                if material is None:
                    raise RuntimeError("Invalid material.")

                rho = material.density
                thickness = material.thickness

                if not (
                    math.isfinite(rho)
                    and rho >= 0.0
                    and math.isfinite(thickness)
                    and thickness > 0.0
                ):
                    raise RuntimeError("Invalid material density or thickness.")

                # Total body force on the triangle, split equally among 3 nodes
                fx = rho * thickness * area * ax / 3.0
                fy = rho * thickness * area * ay / 3.0

                self._add_force(F, node_to_index, el.n0, fx, fy)
                self._add_force(F, node_to_index, el.n1, fx, fy)
                self._add_force(F, node_to_index, el.n2, fx, fy)

        return F

    # =================================================
    # 4. CLEAR LOADS
    # =================================================
    def clear(self) -> None:
        self._nodal_loads.clear()
        self._point_loads.clear()
        self._line_loads.clear()