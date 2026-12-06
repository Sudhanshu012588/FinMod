from __future__ import annotations

import math
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

from FinModEngine.Loading.Loads import LoadConditions
from FinModEngine.Meshing.TwoDimensionObj import (
    Geometry,
    PlanarMesher,
    TriangleElement,
    clamp01,
)
from FinModEngine.Supports.Supports import (
    DOF,
    BoundaryConditions,
    SupportType,
    build_node_index_map,
)


@dataclass
class _NodeSupportState:
    has_ux: bool = False
    has_uy: bool = False
    ux_val: float = 0.0
    uy_val: float = 0.0


def export_fem_model_svg(
    geom: Geometry,
    elements: Sequence[TriangleElement],
    node_to_index: Dict[int, int],
    bc: BoundaryConditions,
    global_force_vector: Sequence[float],
    filename: str = "fem_model.svg",
    show_node_ids: bool = False,
    min_force_threshold: float = 1e-6,
) -> bool:
    if not elements or not node_to_index:
        return False

    out_path = Path(filename)
    if out_path.parent != Path("."):
        out_path.parent.mkdir(parents=True, exist_ok=True)

    # 1. Compute bounding box over active mesh nodes
    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")

    for node_id in node_to_index:
        n = geom.get_node(node_id)
        if n is None:
            continue
        min_x = min(min_x, n.x)
        min_y = min(min_y, n.y)
        max_x = max(max_x, n.x)
        max_y = max(max_y, n.y)

    width = max(max_x - min_x, 1e-9)
    height = max(max_y - min_y, 1e-9)

    canvas_width = 1100.0
    canvas_height = 800.0
    padding = 95.0  # Extra margin for external force arrows & support symbols
    header_height = 45.0
    legend_height = 75.0
    draw_height = canvas_height - header_height - legend_height

    scale = min(
        (canvas_width - 2.0 * padding) / width,
        (draw_height - 2.0 * padding) / height,
    )

    offset_x = (canvas_width - width * scale) / 2.0
    offset_y = (draw_height - height * scale) / 2.0

    def transform(x: float, y: float) -> Tuple[float, float]:
        sx = offset_x + (x - min_x) * scale
        sy = header_height + draw_height - (offset_y + (y - min_y) * scale)
        return sx, sy

    # 2. Group constraints per node so we can draw Fixed/Pinned vs Roller X vs Roller Y
    support_states: Dict[int, _NodeSupportState] = {}
    for c in bc.get_constraints():
        st = support_states.setdefault(c.node_id, _NodeSupportState())
        if c.dof == DOF.UX:
            st.has_ux = True
            st.ux_val = c.value
        elif c.dof == DOF.UY:
            st.has_uy = True
            st.uy_val = c.value

    # 3. Find maximum nodal force magnitude for proportional arrow scaling
    max_force_mag = 0.0
    loaded_node_count = 0
    for node_id, idx in node_to_index.items():
        if 2 * idx + 1 >= len(global_force_vector):
            continue
        fx = global_force_vector[2 * idx]
        fy = global_force_vector[2 * idx + 1]
        mag = math.hypot(fx, fy)
        if mag > min_force_threshold:
            max_force_mag = max(max_force_mag, mag)
            loaded_node_count += 1

    lines: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{canvas_width}" '
        f'height="{canvas_height}" viewBox="0 0 {canvas_width} {canvas_height}">',
        "<defs>",
        '  <marker id="forceArrow" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
        '    <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#dc2626"/>',
        "  </marker>",
        '  <marker id="dispArrow" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
        '    <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#7c3aed"/>',
        "  </marker>",
        "</defs>",
        '<rect width="100%" height="100%" fill="#f8fafc"/>',
        f'<text x="{canvas_width / 2.0}" y="30" text-anchor="middle" '
        'font-family="sans-serif" font-size="20" font-weight="bold" fill="#0f172a">'
        f"2D FEM Assembly: Mesh ({len(elements)} Elements), Supports &amp; Loads</text>",
    ]

    # ---------------------------------------------------------
    # LAYER 1: MESH TRIANGLES
    # ---------------------------------------------------------
    for el in elements:
        n0 = geom.get_node(el.n0)
        n1 = geom.get_node(el.n1)
        n2 = geom.get_node(el.n2)
        if n0 is None or n1 is None or n2 is None:
            continue

        x0, y0 = transform(n0.x, n0.y)
        x1, y1 = transform(n1.x, n1.y)
        x2, y2 = transform(n2.x, n2.y)

        lines.append(
            f'<polygon points="{x0},{y0} {x1},{y1} {x2},{y2}" '
            'fill="#dcfce7" fill-opacity="0.75" stroke="#0284c7" '
            'stroke-width="0.85" stroke-linejoin="round"/>'
        )

    # ---------------------------------------------------------
    # LAYER 2: GEOMETRY BOUNDARIES & HOLES
    # ---------------------------------------------------------
    for loop in geom.get_loops():
        if len(loop.node_ids) < 3:
            continue
        pts: List[str] = []
        for node_id in loop.node_ids:
            node = geom.get_node(node_id)
            if node is None:
                continue
            x, y = transform(node.x, node.y)
            pts.append(f"{x},{y}")

        fill = "#f8fafc" if loop.is_hole else "none"
        stroke = "#475569" if loop.is_hole else "#15803d"
        lines.append(
            f'<polygon points="{" ".join(pts)} " fill="{fill}" stroke="{stroke}" '
            'stroke-width="2.0" stroke-linejoin="round"/>'
        )

    # ---------------------------------------------------------
    # LAYER 3: MESH NODES
    # ---------------------------------------------------------
    for node_id in node_to_index:
        node = geom.get_node(node_id)
        if node is None:
            continue
        x, y = transform(node.x, node.y)
        lines.append(f'<circle cx="{x}" cy="{y}" r="2.0" fill="#1e3a8a"/>')
        if show_node_ids:
            lines.append(
                f'<text x="{x + 4}" y="{y - 4}" font-family="monospace" '
                f'font-size="9" fill="#334155">{node_id}</text>'
            )

    # ---------------------------------------------------------
    # LAYER 4: BOUNDARY CONDITIONS (SUPPORTS)
    # ---------------------------------------------------------
    for node_id, st in support_states.items():
        if node_id not in node_to_index:
            continue
        node = geom.get_node(node_id)
        if node is None:
            continue
        sx, sy = transform(node.x, node.y)

        if (
            st.has_ux
            and st.has_uy
            and abs(st.ux_val) < 1e-10
            and abs(st.uy_val) < 1e-10
        ):
            # FIXED / PINNED: Solid triangle pointing to node + ground bar
            lines.append(
                f'<polygon points="{sx},{sy} {sx - 7},{sy + 12} {sx + 7},{sy + 12}" '
                'fill="#059669" fill-opacity="0.85" stroke="#064e3b" stroke-width="1.2"/>'
            )
            lines.append(
                f'<line x1="{sx - 9}" y1="{sy + 12}" x2="{sx + 9}" y2="{sy + 12}" '
                'stroke="#064e3b" stroke-width="1.8"/>'
            )
        elif st.has_uy and not st.has_ux and abs(st.uy_val) < 1e-10:
            # ROLLER_Y (Vertical restrained, horizontal free): Triangle + wheels + ground line
            lines.append(
                f'<polygon points="{sx},{sy} {sx - 6},{sy + 10} {sx + 6},{sy + 10}" '
                'fill="#d97706" fill-opacity="0.85" stroke="#78350f" stroke-width="1.2"/>'
            )
            lines.append(
                f'<circle cx="{sx - 3.5}" cy="{sy + 12.5}" r="2.0" fill="#78350f"/>'
            )
            lines.append(
                f'<circle cx="{sx + 3.5}" cy="{sy + 12.5}" r="2.0" fill="#78350f"/>'
            )
            lines.append(
                f'<line x1="{sx - 9}" y1="{sy + 15}" x2="{sx + 9}" y2="{sy + 15}" '
                'stroke="#78350f" stroke-width="1.5"/>'
            )
        elif st.has_ux and not st.has_uy and abs(st.ux_val) < 1e-10:
            # ROLLER_X (Horizontal restrained, vertical free): Sideways triangle + wheels + vertical wall
            lines.append(
                f'<polygon points="{sx},{sy} {sx - 10},{sy - 6} {sx - 10},{sy + 6}" '
                'fill="#2563eb" fill-opacity="0.85" stroke="#1e3a8a" stroke-width="1.2"/>'
            )
            lines.append(
                f'<circle cx="{sx - 12.5}" cy="{sy - 3.5}" r="2.0" fill="#1e3a8a"/>'
            )
            lines.append(
                f'<circle cx="{sx - 12.5}" cy="{sy + 3.5}" r="2.0" fill="#1e3a8a"/>'
            )
            lines.append(
                f'<line x1="{sx - 15}" y1="{sy - 9}" x2="{sx - 15}" y2="{sy + 9}" '
                'stroke="#1e3a8a" stroke-width="1.5"/>'
            )
        else:
            # Non-zero prescribed displacement
            lines.append(
                f'<circle cx="{sx}" cy="{sy}" r="5" fill="none" stroke="#7c3aed" stroke-width="2"/>'
            )

    # ---------------------------------------------------------
    # LAYER 5: NODAL, DISTRIBUTED & BODY FORCE VECTORS
    # ---------------------------------------------------------
    if max_force_mag > min_force_threshold:
        max_arrow_px = 58.0
        min_arrow_px = 14.0

        for node_id, idx in node_to_index.items():
            if 2 * idx + 1 >= len(global_force_vector):
                continue
            fx = global_force_vector[2 * idx]
            fy = global_force_vector[2 * idx + 1]
            mag = math.hypot(fx, fy)

            if mag <= min_force_threshold:
                continue

            node = geom.get_node(node_id)
            if node is None:
                continue
            tx, ty = transform(node.x, node.y)

            # Unit force direction in SVG screen coordinates (+fy in physics is -y in SVG)
            ux = fx / mag
            uy = -fy / mag

            # Square-root scaling keeps both large point loads and small gravity/UDL vectors readable
            ratio = math.sqrt(mag / max_force_mag)
            arrow_len = min_arrow_px + ratio * (max_arrow_px - min_arrow_px)

            # Arrow points INTO the node (tip at node, tail offset backwards)
            tail_x = tx - ux * arrow_len
            tail_y = ty - uy * arrow_len
            tip_x = tx - ux * 3.0
            tip_y = ty - uy * 3.0

            is_major_load = mag > 0.25 * max_force_mag
            stroke_w = 2.4 if is_major_load else 1.2
            opacity = 0.95 if is_major_load else 0.72

            lines.append(
                f'<line x1="{tail_x}" y1="{tail_y}" x2="{tip_x}" y2="{tip_y}" '
                f'stroke="#dc2626" stroke-width="{stroke_w}" stroke-opacity="{opacity}" '
                'marker-end="url(#forceArrow)"/>'
            )

            # Label peak forces (> 50% of max_force_mag)
            if mag >= 0.5 * max_force_mag:
                lines.append(
                    f'<text x="{tail_x + 5}" y="{tail_y - 4}" font-family="sans-serif" '
                    f'font-size="11" font-weight="bold" fill="#b91c1c">'
                    f"{mag / 1000.0:.1f} kN</text>"
                )

    # ---------------------------------------------------------
    # LAYER 6: LEGEND
    # ---------------------------------------------------------
    leg_y = canvas_height - legend_height + 10.0
    lines.extend(
        [
            f'<rect x="30" y="{leg_y}" width="{canvas_width - 60}" height="52" '
            'rx="8" fill="white" stroke="#cbd5e1"/>',
            # Mesh item
            f'<rect x="50" y="{leg_y + 17}" width="18" height="18" fill="#dcfce7" stroke="#0284c7"/>',
            f'<text x="75" y="{leg_y + 31}" font-family="sans-serif" font-size="12" fill="#1e293b">Mesh Elements</text>',
            # Fixed support item
            f'<polygon points="195,{leg_y + 17} 188,{leg_y + 31} 202,{leg_y + 31}" '
            'fill="#059669" stroke="#064e3b"/>',
            f'<text x="210" y="{leg_y + 31}" font-family="sans-serif" font-size="12" fill="#1e293b">Fixed / Pinned</text>',
            # Roller Y item
            f'<polygon points="330,{leg_y + 17} 324,{leg_y + 28} 336,{leg_y + 28}" '
            'fill="#d97706" stroke="#78350f"/>',
            f'<circle cx="327" cy="{leg_y + 31}" r="1.8" fill="#78350f"/>',
            f'<circle cx="333" cy="{leg_y + 31}" r="1.8" fill="#78350f"/>',
            f'<text x="344" y="{leg_y + 31}" font-family="sans-serif" font-size="12" fill="#1e293b">Roller Y (UY=0)</text>',
            # Roller X item
            f'<polygon points="475,{leg_y + 25} 465,{leg_y + 19} 465,{leg_y + 31}" '
            'fill="#2563eb" stroke="#1e3a8a"/>',
            f'<text x="483" y="{leg_y + 31}" font-family="sans-serif" font-size="12" fill="#1e293b">Roller X (UX=0)</text>',
            # Force vector item
            f'<line x1="605" y1="{leg_y + 26}" x2="635" y2="{leg_y + 26}" '
            'stroke="#dc2626" stroke-width="2.2" marker-end="url(#forceArrow)"/>',
            f'<text x="643" y="{leg_y + 31}" font-family="sans-serif" font-size="12" fill="#1e293b">'
            f"Applied &amp; Body Forces ({loaded_node_count} loaded nodes)</text>",
            "</svg>",
        ]
    )

    try:
        out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    except OSError:
        return False

    return True


def main() -> int:
    geo = Geometry()

    # 4x4 outer square boundary
    outer_nodes = [
        geo.add_node(0.0, 0.0),
        geo.add_node(4.0, 0.0),
        geo.add_node(4.0, 4.0),
        geo.add_node(0.0, 4.0),
    ]
    outer_loop = geo.add_boundary_loop(outer_nodes, is_hole=False, allow_discontinuities=True)

    mesh_quality = clamp01(0.3)

    # Circular hole resolution also follows the quality value (16 to 80 segments)
    hole_radius = 1.0
    hole_segments = 16 + int(round(mesh_quality * 64.0))
    circular_hole = geo.add_circular_hole(2.0, 2.0, hole_radius, hole_segments)

    if outer_loop < 0 or circular_hole < 0:
        print("Failed to construct geometry loops.", file=sys.stderr)
        return 1

    steel = geo.add_material(210e9, 0.3, 7850, 0.01)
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

    bc = BoundaryConditions()
    elements = mesher.get_elements()

    fixed_left_nodes = bc.add_line_support(
        geo,
        elements,
        0.0,
        0.0,
        0.0,
        4.0,
        SupportType.FIXED,
    )
    roller_bottom_nodes = bc.add_line_support(
        geo,
        elements,
        0.0,
        0.0,
        4.0,
        0.0,
        SupportType.ROLLER_Y,
    )

    print(f"\nFixed left-edge nodes: {fixed_left_nodes}")
    print(f"Bottom roller nodes: {roller_bottom_nodes}")
    bc.display()

    node_to_index = build_node_index_map(elements)

    loads = LoadConditions()
    loads.add_line_load(0.0, 4.0, 4.0, 4.0, 0.0, -1000.0)  # 1000 N/m downward on top edge
    loads.add_point_load(4.0, 0.0, 500.0, 0.0)  # 500 N in +x at corner (4, 0)
    F = loads.assemble_loads(geo, elements, node_to_index, 0.0, 0.0)

    export_fem_model_svg(
        geo,
        elements,
        node_to_index,
        bc,
        F,
        "fem_assembly.svg",
        show_node_ids=False,
    )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())