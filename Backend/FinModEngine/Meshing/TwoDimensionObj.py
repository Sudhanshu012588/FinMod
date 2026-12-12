from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

PI = 3.14159265358979323846


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


@dataclass
class Node:
    id: int
    x: float
    y: float


@dataclass
class Edge:
    id: int
    start_node_id: int
    end_node_id: int


@dataclass
class TriangleElement:
    id: int
    n0: int
    n1: int
    n2: int  # Node IDs
    region_id: int


@dataclass
class BoundaryLoop:
    id: int
    node_ids: List[int]
    is_hole: bool


@dataclass
class Region:
    id: int
    material_id: int
    boundary_loop_ids: List[int]


@dataclass
class Surface:
    id: int
    boundary_loop_ids: List[int]
    region_ids: List[int]


@dataclass
class Material:
    id: int
    E: float
    poisson_ratio: float
    density: float
    thickness: float


class Geometry:
    def __init__(self) -> None:
        self._nodes: List[Node] = []
        self._edges: List[Edge] = []
        self._loops: List[BoundaryLoop] = []
        self._regions: List[Region] = []
        self._surfaces: List[Surface] = []
        self._materials: List[Material] = []

        self._next_node_id = 0
        self._next_edge_id = 0
        self._next_loop_id = 0
        self._next_region_id = 0
        self._next_surface_id = 0
        self._next_material_id = 0

        self._node_index: Dict[int, int] = {}
        self._edge_index: Dict[int, int] = {}
        self._loop_index: Dict[int, int] = {}
        self._region_index: Dict[int, int] = {}
        self._surface_index: Dict[int, int] = {}
        self._material_index: Dict[int, int] = {}

    def get_material(self, material_id: int) -> Optional[Material]:
        idx = self._material_index.get(material_id)
        return None if idx is None else self._materials[idx]

    def add_node(self, x: float, y: float) -> int:
        # Reuse existing node if coordinates match within tolerance
        for n in self._nodes:
            if abs(n.x - x) < 1e-9 and abs(n.y - y) < 1e-9:
                return n.id

        node_id = self._next_node_id
        self._next_node_id += 1
        self._nodes.append(Node(node_id, x, y))
        self._node_index[node_id] = len(self._nodes) - 1
        return node_id

    def delete_node(self, node_id: int) -> bool:
        if node_id not in self._node_index:
            return False

        for edge in self._edges:
            if edge.start_node_id == node_id or edge.end_node_id == node_id:
                return False

        for loop in self._loops:
            if node_id in loop.node_ids:
                return False

        idx = self._node_index[node_id]
        self._nodes.pop(idx)
        del self._node_index[node_id]
        self.rebuild_node_index()
        return True

    def update_node(self, node_id: int, x: float, y: float) -> bool:
        idx = self._node_index.get(node_id)
        if idx is None:
            return False
        self._nodes[idx].x = x
        self._nodes[idx].y = y
        return True

    def rebuild_node_index(self) -> None:
        self._node_index.clear()
        for i, node in enumerate(self._nodes):
            self._node_index[node.id] = i

    def get_node(self, node_id: int) -> Optional[Node]:
        idx = self._node_index.get(node_id)
        return None if idx is None else self._nodes[idx]

    def add_edge(self, u: int, v: int) -> int:
        if u not in self._node_index or v not in self._node_index or u == v:
            return -1
        edge_id = self._next_edge_id
        self._next_edge_id += 1
        self._edges.append(Edge(edge_id, u, v))
        self._edge_index[edge_id] = len(self._edges) - 1
        return edge_id

    # Generates nodes along a circular arc from start_angle_deg to end_angle_deg
    def add_circular_arc_nodes(
        self,
        cx: float,
        cy: float,
        radius: float,
        start_angle_deg: float,
        end_angle_deg: float,
        segments: int,
    ) -> List[int]:
        arc_node_ids: List[int] = []
        if radius <= 0 or segments < 1:
            return arc_node_ids

        start_rad = start_angle_deg * PI / 180.0
        end_rad = end_angle_deg * PI / 180.0

        for i in range(segments + 1):
            t = float(i) / segments
            theta = start_rad + t * (end_rad - start_rad)
            x = cx + radius * math.cos(theta)
            y = cy + radius * math.sin(theta)
            arc_node_ids.append(self.add_node(x, y))

        return arc_node_ids

    # Creates a closed circular outer boundary loop with `segments` subdivisions
    def add_circular_boundary(
        self, cx: float, cy: float, radius: float, segments: int = 48
    ) -> int:
        if radius <= 0 or segments < 3:
            return -1
        outer_nodes: List[int] = []
        for i in range(segments):
            # Counter-clockwise angle progression for outer boundary
            theta = 2.0 * PI * float(i) / segments
            x = cx + radius * math.cos(theta)
            y = cy + radius * math.sin(theta)
            outer_nodes.append(self.add_node(x, y))
        return self.add_boundary_loop(outer_nodes, is_hole=False, allow_discontinuities=False)

    # Creates a closed circular hole loop with `segments` subdivisions
    def add_circular_hole(
        self, cx: float, cy: float, radius: float, segments: int = 24
    ) -> int:
        if radius <= 0 or segments < 3:
            return -1
        hole_nodes: List[int] = []
        for i in range(segments):
            # Clockwise angle progression for hole
            theta = -2.0 * PI * float(i) / segments
            x = cx + radius * math.cos(theta)
            y = cy + radius * math.sin(theta)
            hole_nodes.append(self.add_node(x, y))
        return self.add_hole(hole_nodes)

    # allow_discontinuities = True permits internal slits/cracks that retrace a path
    def add_boundary_loop(
        self,
        raw_ids: List[int],
        is_hole: bool = False,
        allow_discontinuities: bool = True,
    ) -> int:
        ids: List[int] = []

        # Automatically remove consecutive duplicate node IDs
        for node_id in raw_ids:
            if node_id not in self._node_index:
                return -1
            if not ids or ids[-1] != node_id:
                ids.append(node_id)

        # Remove closing duplicate if last node equals first node
        if len(ids) > 1 and ids[0] == ids[-1]:
            ids.pop()

        if len(ids) < 3:
            return -1

        if not allow_discontinuities:
            if len(set(ids)) != len(ids):
                return -1

        loop_id = self._next_loop_id
        self._next_loop_id += 1
        self._loops.append(BoundaryLoop(loop_id, ids, is_hole))
        self._loop_index[loop_id] = len(self._loops) - 1
        return loop_id

    def add_hole(self, node_ids: List[int]) -> int:
        return self.add_boundary_loop(node_ids, is_hole=True, allow_discontinuities=False)

    def add_material(
        self, E: float, poisson_ratio: float, density: float, thickness: float
    ) -> int:
        if (
            E <= 0
            or poisson_ratio <= -1
            or poisson_ratio >= 0.5
            or density < 0
            or thickness <= 0
        ):
            return -1
        material_id = self._next_material_id
        self._next_material_id += 1
        self._materials.append(
            Material(material_id, E, poisson_ratio, density, thickness)
        )
        self._material_index[material_id] = len(self._materials) - 1
        return material_id

    def add_region(self, loop_ids: List[int], material_id: int) -> int:
        if not loop_ids or material_id not in self._material_index:
            return -1
        seen: Set[int] = set()
        for loop_id in loop_ids:
            if loop_id not in self._loop_index or loop_id in seen:
                return -1
            seen.add(loop_id)

        region_id = self._next_region_id
        self._next_region_id += 1
        self._regions.append(Region(region_id, material_id, list(loop_ids)))
        self._region_index[region_id] = len(self._regions) - 1
        return region_id

    def add_surface(self, loop_ids: List[int], region_ids: List[int]) -> int:
        if not loop_ids or not region_ids:
            return -1
        if any(lid not in self._loop_index for lid in loop_ids):
            return -1
        if any(rid not in self._region_index for rid in region_ids):
            return -1

        surface_id = self._next_surface_id
        self._next_surface_id += 1
        self._surfaces.append(Surface(surface_id, list(loop_ids), list(region_ids)))
        self._surface_index[surface_id] = len(self._surfaces) - 1
        return surface_id

    def get_loop(self, loop_id: int) -> Optional[BoundaryLoop]:
        idx = self._loop_index.get(loop_id)
        return None if idx is None else self._loops[idx]

    def get_region(self, region_id: int) -> Optional[Region]:
        idx = self._region_index.get(region_id)
        return None if idx is None else self._regions[idx]

    def get_nodes(self) -> List[Node]:
        return self._nodes

    def get_loops(self) -> List[BoundaryLoop]:
        return self._loops

    def get_regions(self) -> List[Region]:
        return self._regions

    def get_surfaces(self) -> List[Surface]:
        return self._surfaces

    def display(self) -> None:
        print("\n========== GEOMETRY SUMMARY ==========")
        print(f"Total Nodes: {len(self._nodes)}")
        print(f"Total Boundary Loops: {len(self._loops)}")
        for loop in self._loops:
            tag = " [HOLE]" if loop.is_hole else " [OUTER]"
            print(f"  Loop {loop.id}{tag} -> {len(loop.node_ids)} nodes")


# ============================================================================
# COMMERCIAL-FREE 2D PLANAR MESHER (Ear Clipping + Hole Bridging + Bisection)
# ============================================================================
class PlanarMesher:
    @dataclass
    class MeshConfig:
        mesh_quality: float = 0.5        # 0.0 = coarsest, 1.0 = finest
        enable_edge_flipping: bool = True  # Swaps diagonals to improve triangle angles
        smoothing_iterations: int = 3    # Relaxes interior nodes for uniform element sizes

    def __init__(self, geometry: Geometry) -> None:
        self._geom = geometry
        self._mesh_elements: List[TriangleElement] = []
        self._next_element_id = 0
        self.used_edge_length: float = 0.0  # Edge length used by last mesh_region call

    @staticmethod
    def _make_edge_key(u: int, v: int) -> Tuple[int, int]:
        return (u, v) if u <= v else (v, u)

    def _cross(self, id_a: int, id_b: int, id_c: int) -> float:
        a = self._geom.get_node(id_a)
        b = self._geom.get_node(id_b)
        c = self._geom.get_node(id_c)
        return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

    def _dist_sq(self, id_a: int, id_b: int) -> float:
        a = self._geom.get_node(id_a)
        b = self._geom.get_node(id_b)
        return (a.x - b.x) ** 2 + (a.y - b.y) ** 2

    def _signed_area(self, ring: List[int]) -> float:
        area = 0.0
        n = len(ring)
        for i in range(n):
            p1 = self._geom.get_node(ring[i])
            p2 = self._geom.get_node(ring[(i + 1) % n])
            area += p1.x * p2.y - p2.x * p1.y
        return area * 0.5

    def _point_in_ring(self, x: float, y: float, ring: List[int]) -> bool:
        inside = False
        n = len(ring)
        for i in range(n):
            a = self._geom.get_node(ring[i])
            b = self._geom.get_node(ring[(i + 1) % n])
            if ((a.y > y) != (b.y > y)) and (
                x < (b.x - a.x) * (y - a.y) / (b.y - a.y + 1e-18) + a.x
            ):
                inside = not inside
        return inside

    def _is_segment_inside_domain(
        self, id_a: int, id_b: int, outer_ring: List[int], hole_rings: List[List[int]]
    ) -> bool:
        a = self._geom.get_node(id_a)
        b = self._geom.get_node(id_b)
        mx, my = 0.5 * (a.x + b.x), 0.5 * (a.y + b.y)
        if not self._point_in_ring(mx, my, outer_ring):
            return False
        for hole in hole_rings:
            if self._point_in_ring(mx, my, hole):
                return False
        return True

    # Dynamically subdivides boundary/hole segments so wall resolution matches target edge length
    def _resample_ring(self, ring: List[int], max_edge_len: float) -> List[int]:
        if not ring or max_edge_len <= 1e-9:
            return ring

        refined: List[int] = []
        n = len(ring)
        for i in range(n):
            id_a = ring[i]
            id_b = ring[(i + 1) % n]
            refined.append(id_a)

            a = self._geom.get_node(id_a)
            b = self._geom.get_node(id_b)
            length = math.sqrt(self._dist_sq(id_a, id_b))

            if length > max_edge_len:
                splits = math.ceil(length / max_edge_len)
                for s in range(1, splits):
                    t = float(s) / splits
                    mid_id = self._geom.add_node(
                        a.x + t * (b.x - a.x), a.y + t * (b.y - a.y)
                    )
                    refined.append(mid_id)
        return refined

    def _point_in_triangle(self, id_p: int, id_a: int, id_b: int, id_c: int) -> bool:
        c1 = self._cross(id_a, id_b, id_p)
        c2 = self._cross(id_b, id_c, id_p)
        c3 = self._cross(id_c, id_a, id_p)
        has_neg = (c1 < -1e-9) or (c2 < -1e-9) or (c3 < -1e-9)
        has_pos = (c1 > 1e-9) or (c2 > 1e-9) or (c3 > 1e-9)
        return not (has_neg and has_pos)

    def _ray_segment_intersect(
        self, ray_origin: Node, id_a: int, id_b: int
    ) -> Optional[float]:
        a = self._geom.get_node(id_a)
        b = self._geom.get_node(id_b)
        if (a.y > ray_origin.y) == (b.y > ray_origin.y):
            return None
        t = (ray_origin.y - a.y) / (b.y - a.y)
        intersect_x = a.x + t * (b.x - a.x)
        if intersect_x >= ray_origin.x - 1e-9:
            return intersect_x
        return None

    def _merge_hole(self, outer_ring: List[int], hole_ring: List[int]) -> List[int]:
        max_hole_pos = max(
            range(len(hole_ring)), key=lambda i: self._geom.get_node(hole_ring[i]).x
        )
        m_id = hole_ring[max_hole_pos]
        M = self._geom.get_node(m_id)

        min_x = float("inf")
        best_edge_pos = 0
        found_edge = False

        n_outer = len(outer_ring)
        for i in range(n_outer):
            id_a = outer_ring[i]
            id_b = outer_ring[(i + 1) % n_outer]
            hit_x = self._ray_segment_intersect(M, id_a, id_b)
            if hit_x is not None and hit_x < min_x:
                min_x = hit_x
                best_edge_pos = i
                found_edge = True

        if not found_edge:
            return outer_ring

        id_a = outer_ring[best_edge_pos]
        id_b = outer_ring[(best_edge_pos + 1) % n_outer]
        target_outer_pos = (
            best_edge_pos
            if self._geom.get_node(id_a).x > self._geom.get_node(id_b).x
            else (best_edge_pos + 1) % n_outer
        )

        p_id = outer_ring[target_outer_pos]
        P = self._geom.get_node(p_id)

        best_angle = float("inf")
        for i, cand_id in enumerate(outer_ring):
            if cand_id == p_id:
                continue
            cand = self._geom.get_node(cand_id)
            if M.x <= cand.x <= max(min_x, P.x):
                c1 = (min_x - M.x) * (cand.y - M.y)
                c2 = (P.x - min_x) * (cand.y - M.y) - (P.y - M.y) * (cand.x - min_x)
                c3 = (M.x - P.x) * (cand.y - P.y) - (M.y - P.y) * (cand.x - P.x)
                has_neg = (c1 < -1e-9) or (c2 < -1e-9) or (c3 < -1e-9)
                has_pos = (c1 > 1e-9) or (c2 > 1e-9) or (c3 > 1e-9)
                if not (has_neg and has_pos):
                    angle = abs(math.atan2(cand.y - M.y, cand.x - M.x))
                    if angle < best_angle:
                        best_angle = angle
                        target_outer_pos = i

        merged: List[int] = []
        merged.extend(outer_ring[: target_outer_pos + 1])
        n_hole = len(hole_ring)
        for i in range(n_hole):
            merged.append(hole_ring[(max_hole_pos + i) % n_hole])
        merged.append(hole_ring[max_hole_pos])
        merged.extend(outer_ring[target_outer_pos:])

        return merged

    def _ear_clip(self, poly: List[int], region_id: int) -> None:
        poly = list(poly)
        guard = 0
        max_guard = len(poly) * len(poly) + 500

        while len(poly) > 3 and guard < max_guard:
            guard += 1
            ear_found = False
            n = len(poly)

            for i in range(n):
                prev_id = poly[(i + n - 1) % n]
                curr_id = poly[i]
                next_id = poly[(i + 1) % n]

                if self._cross(prev_id, curr_id, next_id) <= 1e-9:
                    continue

                contains_point = False
                for test_id in poly:
                    if test_id in (prev_id, curr_id, next_id):
                        continue
                    if self._point_in_triangle(test_id, prev_id, curr_id, next_id):
                        contains_point = True
                        break

                if not contains_point:
                    self._mesh_elements.append(
                        TriangleElement(
                            self._next_element_id, prev_id, curr_id, next_id, region_id
                        )
                    )
                    self._next_element_id += 1
                    poly.pop(i)
                    ear_found = True
                    break

            if not ear_found:
                removed_collinear = False
                for i in range(n):
                    prev_id = poly[(i + n - 1) % n]
                    curr_id = poly[i]
                    next_id = poly[(i + 1) % n]
                    if abs(self._cross(prev_id, curr_id, next_id)) <= 1e-9:
                        poly.pop(i)
                        removed_collinear = True
                        break
                if not removed_collinear:
                    self._mesh_elements.append(
                        TriangleElement(
                            self._next_element_id, poly[0], poly[1], poly[2], region_id
                        )
                    )
                    self._next_element_id += 1
                    poly.pop(1)

        if len(poly) == 3 and abs(self._cross(poly[0], poly[1], poly[2])) > 1e-9:
            self._mesh_elements.append(
                TriangleElement(
                    self._next_element_id, poly[0], poly[1], poly[2], region_id
                )
            )
            self._next_element_id += 1

    # Dynamic refinement driven directly by target_edge_length
    def _refine_interior(
        self,
        target_edge_length: float,
        domain_area: float,
        locked_boundary_edges: Set[Tuple[int, int]],
        boundary_nodes: Set[int],
    ) -> None:
        target_area = (math.sqrt(3.0) / 4.0) * target_edge_length ** 2
        max_edge_sq = target_edge_length ** 2

        dynamic_max_elements = int((domain_area / max(target_area, 1e-7)) * 4.0) + 500
        dynamic_max_elements = min(dynamic_max_elements, 100000)

        while len(self._mesh_elements) < dynamic_max_elements:
            target_idx = -1
            worst_score = 1.0

            for i, el in enumerate(self._mesh_elements):
                area = 0.5 * abs(self._cross(el.n0, el.n1, el.n2))
                max_len_sq = max(
                    self._dist_sq(el.n0, el.n1),
                    self._dist_sq(el.n1, el.n2),
                    self._dist_sq(el.n2, el.n0),
                )
                score = max(area / target_area, max_len_sq / max_edge_sq)
                if score > worst_score:
                    worst_score = score
                    target_idx = i

            if target_idx == -1:
                break

            t = self._mesh_elements[target_idx]
            d01 = self._dist_sq(t.n0, t.n1)
            d12 = self._dist_sq(t.n1, t.n2)
            d20 = self._dist_sq(t.n2, t.n0)

            if d01 >= d12 and d01 >= d20:
                a, b, c = t.n0, t.n1, t.n2
            elif d12 >= d01 and d12 >= d20:
                a, b, c = t.n1, t.n2, t.n0
            else:
                a, b, c = t.n2, t.n0, t.n1

            na = self._geom.get_node(a)
            nb = self._geom.get_node(b)
            m_id = self._geom.add_node(0.5 * (na.x + nb.x), 0.5 * (na.y + nb.y))

            # If a boundary edge was split, propagate boundary lock to m_id and both sub-edges
            split_key = self._make_edge_key(a, b)
            if split_key in locked_boundary_edges:
                locked_boundary_edges.remove(split_key)
                locked_boundary_edges.add(self._make_edge_key(a, m_id))
                locked_boundary_edges.add(self._make_edge_key(m_id, b))
                boundary_nodes.add(m_id)

            self._mesh_elements[target_idx] = TriangleElement(
                t.id, a, m_id, c, t.region_id
            )
            self._mesh_elements.append(
                TriangleElement(self._next_element_id, m_id, b, c, t.region_id)
            )
            self._next_element_id += 1

            # Split adjacent triangle sharing edge (a, b) to keep mesh 100% conforming
            for i in range(len(self._mesh_elements) - 1):
                if i == target_idx:
                    continue
                adj = self._mesh_elements[i]
                if (adj.n0 == a and adj.n1 == b) or (adj.n0 == b and adj.n1 == a):
                    self._mesh_elements[i] = TriangleElement(
                        adj.id, adj.n0, m_id, adj.n2, adj.region_id
                    )
                    self._mesh_elements.append(
                        TriangleElement(
                            self._next_element_id, m_id, adj.n1, adj.n2, adj.region_id
                        )
                    )
                    self._next_element_id += 1
                    break
                elif (adj.n1 == a and adj.n2 == b) or (adj.n1 == b and adj.n2 == a):
                    self._mesh_elements[i] = TriangleElement(
                        adj.id, adj.n1, m_id, adj.n0, adj.region_id
                    )
                    self._mesh_elements.append(
                        TriangleElement(
                            self._next_element_id, m_id, adj.n2, adj.n0, adj.region_id
                        )
                    )
                    self._next_element_id += 1
                    break
                elif (adj.n2 == a and adj.n0 == b) or (adj.n2 == b and adj.n0 == a):
                    self._mesh_elements[i] = TriangleElement(
                        adj.id, adj.n2, m_id, adj.n1, adj.region_id
                    )
                    self._mesh_elements.append(
                        TriangleElement(
                            self._next_element_id, m_id, adj.n0, adj.n1, adj.region_id
                        )
                    )
                    self._next_element_id += 1
                    break

    def _flip_edges(
        self,
        locked_boundary_edges: Set[Tuple[int, int]],
        clean_outer_ring: List[int],
        hole_rings: List[List[int]],
    ) -> None:
        def in_circumcircle(id_a: int, id_b: int, id_c: int, id_d: int) -> bool:
            a = self._geom.get_node(id_a)
            b = self._geom.get_node(id_b)
            c = self._geom.get_node(id_c)
            d = self._geom.get_node(id_d)

            ax, ay = a.x - d.x, a.y - d.y
            bx, by = b.x - d.x, b.y - d.y
            cx, cy = c.x - d.x, c.y - d.y

            det = (
                (ax * ax + ay * ay) * (bx * cy - cx * by)
                - (bx * bx + by * by) * (ax * cy - cx * ay)
                + (cx * cx + cy * cy) * (ax * by - bx * ay)
            )
            return det > 1e-9

        flipped = True
        pass_count = 0
        while flipped and pass_count < 15:
            pass_count += 1
            flipped = False
            num_els = len(self._mesh_elements)
            for i in range(num_els):
                for j in range(i + 1, num_els):
                    el_i = self._mesh_elements[i]
                    el_j = self._mesh_elements[j]
                    t1 = (el_i.n0, el_i.n1, el_i.n2)
                    t2 = (el_j.n0, el_j.n1, el_j.n2)

                    shared: List[int] = []
                    opp1 = -1
                    for u in t1:
                        if u in t2:
                            shared.append(u)
                        else:
                            opp1 = u

                    if len(shared) != 2:
                        continue
                    if self._make_edge_key(shared[0], shared[1]) in locked_boundary_edges:
                        continue

                    opp2 = next(v for v in t2 if v not in shared)

                    if (
                        self._cross(opp1, shared[0], opp2)
                        - self._cross(opp1, opp2, shared[1])
                        <= 1e-9
                    ):
                        continue

                    # Prevent flipping a diagonal across a hole or outside a concave outer boundary
                    if not self._is_segment_inside_domain(
                        opp1, opp2, clean_outer_ring, hole_rings
                    ):
                        continue

                    a, b, c = shared[0], shared[1], opp1
                    if self._cross(a, b, c) < 0:
                        a, b = b, a

                    if in_circumcircle(a, b, c, opp2):
                        el_i.n0, el_i.n1, el_i.n2 = opp1, a, opp2
                        if self._cross(el_i.n0, el_i.n1, el_i.n2) < 0:
                            el_i.n1, el_i.n2 = el_i.n2, el_i.n1

                        el_j.n0, el_j.n1, el_j.n2 = opp2, b, opp1
                        if self._cross(el_j.n0, el_j.n1, el_j.n2) < 0:
                            el_j.n1, el_j.n2 = el_j.n2, el_j.n1

                        flipped = True
                        break
                if flipped:
                    break

    def _smooth_interior_nodes(
        self, boundary_node_ids: Set[int], passes: int
    ) -> None:
        for _ in range(passes):
            adj: Dict[int, Set[int]] = {}
            for el in self._mesh_elements:
                adj.setdefault(el.n0, set()).update((el.n1, el.n2))
                adj.setdefault(el.n1, set()).update((el.n0, el.n2))
                adj.setdefault(el.n2, set()).update((el.n0, el.n1))

            for node_id, neighbors in adj.items():
                if node_id in boundary_node_ids or not neighbors:
                    continue

                sum_x = 0.0
                sum_y = 0.0
                for nb_id in neighbors:
                    nb = self._geom.get_node(nb_id)
                    sum_x += nb.x
                    sum_y += nb.y

                new_x = sum_x / len(neighbors)
                new_y = sum_y / len(neighbors)

                curr = self._geom.get_node(node_id)
                old_x, old_y = curr.x, curr.y
                self._geom.update_node(node_id, new_x, new_y)

                valid = True
                for el in self._mesh_elements:
                    if node_id in (el.n0, el.n1, el.n2):
                        if self._cross(el.n0, el.n1, el.n2) <= 1e-9:
                            valid = False
                            break

                if not valid:
                    self._geom.update_node(node_id, old_x, old_y)

    def clear(self) -> None:
        self._mesh_elements.clear()
        self._next_element_id = 0

    @staticmethod
    def quality_to_edge_length(quality: float, char_length: float) -> float:
        q = clamp01(quality)
        h_coarse = char_length / 2.0
        h_fine = char_length / 40.0
        return h_coarse * math.pow(h_fine / h_coarse, q)

    def mesh_region(self, region_id: int, config: MeshConfig) -> bool:
        self.clear()
        region = self._geom.get_region(region_id)
        if region is None or not math.isfinite(config.mesh_quality):
            return False

        outer_ring: List[int] = []
        hole_rings: List[List[int]] = []

        for loop_id in region.boundary_loop_ids:
            loop = self._geom.get_loop(loop_id)
            if loop is None:
                continue
            if loop.is_hole:
                hole_rings.append(list(loop.node_ids))
            else:
                outer_ring = list(loop.node_ids)

        if len(outer_ring) < 3:
            return False

        if self._signed_area(outer_ring) < 0:
            outer_ring.reverse()

        domain_area = abs(self._signed_area(outer_ring))
        if domain_area <= 1e-12:
            return False

        h = self.quality_to_edge_length(config.mesh_quality, math.sqrt(domain_area))
        self.used_edge_length = h

        # 1. Resample boundary & hole edges to match the target edge length
        outer_ring = self._resample_ring(outer_ring, h)
        for i, hole in enumerate(hole_rings):
            if self._signed_area(hole) > 0:
                hole.reverse()
            hole_rings[i] = self._resample_ring(hole, h)

        # Keep clean copies before hole-bridging mutates outer_ring
        clean_outer_ring = list(outer_ring)
        clean_hole_rings = [list(hr) for hr in hole_rings]

        locked_boundary_edges: Set[Tuple[int, int]] = set()
        boundary_nodes: Set[int] = set()

        def lock_ring(r: List[int]) -> None:
            n = len(r)
            for i in range(n):
                boundary_nodes.add(r[i])
                locked_boundary_edges.add(self._make_edge_key(r[i], r[(i + 1) % n]))

        lock_ring(outer_ring)
        for h_ring in hole_rings:
            lock_ring(h_ring)

        # 2. Sort & merge holes into outer ring
        hole_rings.sort(
            key=lambda r: max(self._geom.get_node(nid).x for nid in r),
            reverse=True,
        )
        for hole in hole_rings:
            outer_ring = self._merge_hole(outer_ring, hole)

        # 3. Initial triangulation + interior refinement
        self._ear_clip(outer_ring, region_id)
        self._refine_interior(h, domain_area, locked_boundary_edges, boundary_nodes)

        # 4. Optional quality optimization
        if config.enable_edge_flipping:
            self._flip_edges(locked_boundary_edges, clean_outer_ring, clean_hole_rings)
        if config.smoothing_iterations > 0:
            self._smooth_interior_nodes(boundary_nodes, config.smoothing_iterations)

        return True

    def get_elements(self) -> List[TriangleElement]:
        return self._mesh_elements

    # Renders both the boundary geometry and the generated finite-element triangles to SVG
    def visualize_mesh(
        self, filename: str = "meshed_surface.svg", show_node_labels: bool = False
    ) -> bool:
        nodes = self._geom.get_nodes()
        loops = self._geom.get_loops()
        if not nodes or not self._mesh_elements:
            return False

        out_path = Path(filename)
        if out_path.parent != Path("."):
            out_path.parent.mkdir(parents=True, exist_ok=True)

        min_x = min(n.x for n in nodes)
        min_y = min(n.y for n in nodes)
        max_x = max(n.x for n in nodes)
        max_y = max(n.y for n in nodes)

        width = max_x - min_x
        height = max_y - min_y
        canvas_width, canvas_height, padding, legend_height = 1000.0, 720.0, 70.0, 70.0
        draw_height = canvas_height - legend_height

        scale = min(
            (canvas_width - 2 * padding) / width,
            (draw_height - 2 * padding) / height,
        )
        offset_x = (canvas_width - width * scale) / 2.0
        offset_y = (draw_height - height * scale) / 2.0

        def transform(x: float, y: float) -> Tuple[float, float]:
            sx = offset_x + (x - min_x) * scale
            sy = draw_height - (offset_y + (y - min_y) * scale)
            return sx, sy

        lines: List[str] = [
            '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="720" viewBox="0 0 1000 720">',
            '<rect width="100%" height="100%" fill="#f8fafc"/>',
            f'<text x="500" y="32" text-anchor="middle" font-size="20" font-weight="bold" fill="#0f172a">'
            f"2D Surface Mesh ({len(self._mesh_elements)} Elements, {len(nodes)} Nodes)</text>",
        ]

        # 1. Draw Mesh Triangles
        for el in self._mesh_elements:
            n0 = self._geom.get_node(el.n0)
            n1 = self._geom.get_node(el.n1)
            n2 = self._geom.get_node(el.n2)
            x0, y0 = transform(n0.x, n0.y)
            x1, y1 = transform(n1.x, n1.y)
            x2, y2 = transform(n2.x, n2.y)
            lines.append(
                f'<polygon points="{x0},{y0} {x1},{y1} {x2},{y2}" '
                'fill="#bbf7d0" fill-opacity="0.75" stroke="#0284c7" stroke-width="0.9" stroke-linejoin="round"/>'
            )

        # 2. Highlight Outer Boundaries, Arches, Discontinuities, and Holes
        for loop in loops:
            pts = " ".join(
                f"{x},{y}"
                for node_id in loop.node_ids
                for x, y in [transform(self._geom.get_node(node_id).x, self._geom.get_node(node_id).y)]
            )
            fill = "#f8fafc" if loop.is_hole else "none"
            stroke = "#dc2626" if loop.is_hole else "#15803d"
            lines.append(
                f'<polygon points="{pts} " fill="{fill}" stroke="{stroke}" stroke-width="2.2" stroke-linejoin="round"/>'
            )

        # 3. Draw Mesh Nodes
        for node in nodes:
            x, y = transform(node.x, node.y)
            lines.append(f'<circle cx="{x}" cy="{y}" r="2.2" fill="#1e3a8a"/>')
            if show_node_labels:
                lines.append(
                    f'<text x="{x + 4}" y="{y - 4}" font-size="9" fill="#334155">N{node.id}</text>'
                )

        # 4. Legend
        lines.extend([
            '<rect x="30" y="650" width="940" height="50" rx="8" fill="white" stroke="#cbd5e1"/>',
            '<rect x="55" y="667" width="18" height="18" fill="#bbf7d0" stroke="#0284c7"/>',
            '<text x="82" y="681" font-size="13">Mesh Elements</text>',
            '<line x1="210" y1="676" x2="235" y2="676" stroke="#15803d" stroke-width="3"/>',
            '<text x="245" y="681" font-size="13">Outer / Arch / Slit Boundary</text>',
            '<rect x="455" y="667" width="18" height="18" fill="#f8fafc" stroke="#dc2626" stroke-width="2"/>',
            '<text x="482" y="681" font-size="13">Circular &amp; Polygonal Holes</text>',
            "</svg>",
        ])

        try:
            out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        except OSError:
            return False

        print(f"Mesh visualization saved to: {out_path.resolve()}")
        return True