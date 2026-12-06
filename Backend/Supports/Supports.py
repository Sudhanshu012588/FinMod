from __future__ import annotations

import math
from dataclasses import dataclass
from enum import Enum, IntEnum
from typing import Dict, Iterable, List, Protocol, Sequence, Set


class SupportType(Enum):
    FIXED = "FIXED"
    PINNED = "PINNED"
    ROLLER_X = "ROLLER_X"  # UX = 0, UY is free
    ROLLER_Y = "ROLLER_Y"  # UY = 0, UX is free


class DOF(IntEnum):
    UX = 0
    UY = 1


@dataclass
class Constraint:
    node_id: int
    dof: DOF
    value: float


class _ElementLike(Protocol):
    n0: int
    n1: int
    n2: int


class _NodeLike(Protocol):
    id: int
    x: float
    y: float


class _GeometryLike(Protocol):
    def get_nodes(self) -> Sequence[_NodeLike]: ...


# --------------------------------------------------
# Build a compact node-index map from mesh elements.
# Only nodes participating in elements are included.
# --------------------------------------------------
def build_node_index_map(elements: Iterable[_ElementLike]) -> Dict[int, int]:
    node_to_index: Dict[int, int] = {}

    def insert_node(node_id: int) -> None:
        if node_id < 0:
            raise RuntimeError("Invalid negative node ID in mesh.")
        if node_id not in node_to_index:
            node_to_index[node_id] = len(node_to_index)

    for element in elements:
        insert_node(element.n0)
        insert_node(element.n1)
        insert_node(element.n2)

    return node_to_index


class BoundaryConditions:
    def __init__(self) -> None:
        self._constraints: List[Constraint] = []

    # Get unique node IDs participating in the mesh.
    @staticmethod
    def _get_active_nodes(elements: Iterable[_ElementLike]) -> Set[int]:
        active_nodes: Set[int] = set()
        for element in elements:
            active_nodes.update((element.n0, element.n1, element.n2))
        return active_nodes

    # --------------------------------------------------
    # Add support to an individual node.
    # --------------------------------------------------
    def add_support(self, node_id: int, support_type: SupportType) -> None:
        if support_type in (SupportType.FIXED, SupportType.PINNED):
            self.add_constraint(node_id, DOF.UX, 0.0)
            self.add_constraint(node_id, DOF.UY, 0.0)
        elif support_type == SupportType.ROLLER_X:
            self.add_constraint(node_id, DOF.UX, 0.0)
        elif support_type == SupportType.ROLLER_Y:
            self.add_constraint(node_id, DOF.UY, 0.0)
        else:
            raise ValueError("Invalid support type.")

    # --------------------------------------------------
    # Add an individual displacement constraint.
    # --------------------------------------------------
    def add_constraint(self, node_id: int, dof: DOF, value: float) -> None:
        if node_id < 0:
            raise ValueError("Invalid node ID.")

        if dof not in (DOF.UX, DOF.UY):
            raise ValueError("Invalid DOF.")

        if not math.isfinite(value):
            raise ValueError("Displacement value must be finite.")

        for c in self._constraints:
            if c.node_id == node_id and c.dof == dof:
                if abs(c.value - value) > 1e-10:
                    raise RuntimeError(
                        f"Conflicting boundary conditions at node {node_id}"
                    )
                return

        self._constraints.append(Constraint(node_id, DOF(dof), value))

    # --------------------------------------------------
    # Add support to all active mesh nodes on a line.
    # --------------------------------------------------
    def add_line_support(
        self,
        geom: _GeometryLike,
        elements: Iterable[_ElementLike],
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        support_type: SupportType,
        tol: float = 1e-6,
    ) -> int:
        if not math.isfinite(tol) or tol < 0.0:
            raise ValueError("Invalid line tolerance.")

        dx = x2 - x1
        dy = y2 - y1
        len_sq = dx * dx + dy * dy

        if len_sq < 1e-18:
            raise ValueError("Support line has zero length.")

        length = math.sqrt(len_sq)
        active_nodes = self._get_active_nodes(elements)
        count = 0

        for node in geom.get_nodes():
            if node.id not in active_nodes:
                continue

            # Perpendicular distance from node to line.
            cross_val = abs((node.x - x1) * dy - (node.y - y1) * dx)
            distance = cross_val / length

            if distance > tol:
                continue

            # Projection onto the line segment.
            dot = (node.x - x1) * dx + (node.y - y1) * dy

            if -tol * length <= dot <= len_sq + tol * length:
                self.add_support(node.id, support_type)
                count += 1

        return count

    # --------------------------------------------------
    # Add support to active mesh nodes on a circle.
    # --------------------------------------------------
    def add_circle_support(
        self,
        geom: _GeometryLike,
        elements: Iterable[_ElementLike],
        cx: float,
        cy: float,
        radius: float,
        support_type: SupportType,
        tol: float = 1e-5,
    ) -> int:
        if not math.isfinite(radius) or radius <= 0.0:
            raise ValueError("Invalid circle radius.")

        if not math.isfinite(tol) or tol < 0.0:
            raise ValueError("Invalid circle tolerance.")

        active_nodes = self._get_active_nodes(elements)
        count = 0

        for node in geom.get_nodes():
            if node.id not in active_nodes:
                continue

            r = math.hypot(node.x - cx, node.y - cy)
            if abs(r - radius) <= tol:
                self.add_support(node.id, support_type)
                count += 1

        return count

    # --------------------------------------------------
    # Convert node IDs into actual global DOF indices.
    #
    # IMPORTANT:
    # node_to_index must be the SAME mapping used
    # during global stiffness matrix assembly.
    # --------------------------------------------------
    def get_prescribed_dof_map(
        self, node_to_index: Dict[int, int]
    ) -> Dict[int, float]:
        dof_map: Dict[int, float] = {}

        for c in self._constraints:
            if c.node_id not in node_to_index:
                raise RuntimeError(
                    f"Support references node not present in mesh: {c.node_id}"
                )

            global_dof = 2 * node_to_index[c.node_id] + int(c.dof)
            dof_map[global_dof] = c.value

        return dof_map

    def get_constraints(self) -> List[Constraint]:
        return self._constraints

    def clear(self) -> None:
        self._constraints.clear()

    def display(self) -> None:
        print("\n========== BOUNDARY CONDITIONS ==========")
        for c in self._constraints:
            dof_label = "UX" if c.dof == DOF.UX else "UY"
            print(f"Node {c.node_id} | {dof_label} = {c.value}")
        print(f"Total constrained DOFs: {len(self._constraints)}")