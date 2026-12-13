from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, ConfigDict, PositiveFloat


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------------------------------------------------
# 1. Geometry
# ---------------------------------------------------

class Point2D(StrictModel):
    x: float
    y: float


class BoundaryLoopInput(StrictModel):
    id: int
    is_hole: bool = False
    vertices: list[Point2D]


class CircularHoleInput(StrictModel):
    id: int
    center: Point2D
    radius: PositiveFloat
    segments: int = Field(default=32, ge=3)


class GeometryInput(StrictModel):
    boundary_loops: list[BoundaryLoopInput]
    circular_holes: list[CircularHoleInput] = Field(default_factory=list)


# ---------------------------------------------------
# 2. Material
# ---------------------------------------------------

class MaterialInput(StrictModel):
    young_modulus: PositiveFloat
    poisson_ratio: float = Field(gt=-1, lt=0.5)
    density: float = Field(default=0.0, ge=0)
    thickness: PositiveFloat = 1.0


# ---------------------------------------------------
# 3. Meshing
# ---------------------------------------------------

class MeshingInput(StrictModel):
    mesh_quality: float = Field(default=0.3, ge=0, le=1)

    enable_edge_flipping: bool = True

    smoothing_iterations: int = Field(default=3, ge=0)


# ---------------------------------------------------
# 4. Supports
# ---------------------------------------------------

class SupportInput(StrictModel):

    id: int

    type: Literal[
        "node_support",
        "line_support",
        "circle_support",
        "displacement_constraint"
    ]

    node_id: int | None = None

    start: Point2D | None = None
    end: Point2D | None = None

    center: Point2D | None = None
    radius: PositiveFloat | None = None

    support_type: Literal[
        "fixed",
        "pinned",
        "roller_x",
        "roller_y"
    ] | None = None

    dof: Literal["ux", "uy"] | None = None

    value: float = 0.0

    tolerance: float = Field(default=1e-6, ge=0)


# ---------------------------------------------------
# 5. Loads
# ---------------------------------------------------

class LoadInput(StrictModel):

    id: int

    type: Literal[
        "nodal_load",
        "point_load",
        "line_load"
    ]

    node_id: int | None = None

    location: Point2D | None = None

    start: Point2D | None = None
    end: Point2D | None = None

    fx: float = 0.0
    fy: float = 0.0

    qx: float = 0.0
    qy: float = 0.0

    maximum_snap_distance: float | None = Field(default=None, ge=0)


# ---------------------------------------------------
# 6. Body Acceleration
# ---------------------------------------------------

class BodyAccelerationInput(StrictModel):

    ax: float = 0.0
    ay: float = 0.0


# ---------------------------------------------------
# 7. Analysis Request
# ---------------------------------------------------

class AnalysisRequest(StrictModel):

    geometry: GeometryInput

    material: MaterialInput

    meshing: MeshingInput = Field(
        default_factory=MeshingInput
    )

    supports: list[SupportInput] = Field(
        default_factory=list
    )

    loads: list[LoadInput] = Field(
        default_factory=list
    )

    body_acceleration: BodyAccelerationInput = Field(
        default_factory=BodyAccelerationInput
    )

    visualization: dict = Field(
        default_factory=dict
    )


# ===================================================
# RESPONSE SCHEMAS
# ===================================================

# ---------------------------------------------------
# 8. Scalar Range
# ---------------------------------------------------

class ScalarRange(StrictModel):

    min: float
    max: float


# ---------------------------------------------------
# 9. Strain
# ---------------------------------------------------

class StrainOutput(StrictModel):

    exx: float
    eyy: float
    gxy: float


# ---------------------------------------------------
# 10. Stress
# ---------------------------------------------------

class ElementStressOutput(StrictModel):

    sxx: float
    syy: float
    txy: float

    von_mises: float

    principal_1: float
    principal_2: float


class NodalStressOutput(StrictModel):

    sxx: float
    syy: float
    txy: float

    von_mises: float


# ---------------------------------------------------
# 11. Reactions
# ---------------------------------------------------

class ReactionOutput(StrictModel):

    rx: float
    ry: float


# ---------------------------------------------------
# 12. Nodal Results
# ---------------------------------------------------

class NodalResult(StrictModel):

    id: int

    x: float
    y: float

    ux: float
    uy: float

    u_magnitude: float

    reaction: ReactionOutput

    strain: StrainOutput

    stress: NodalStressOutput


# ---------------------------------------------------
# 13. Element Results
# ---------------------------------------------------

class ElementResult(StrictModel):

    id: int

    nodes: list[int]

    strain: StrainOutput

    stress: ElementStressOutput


# ---------------------------------------------------
# 14. Solver Summary
# ---------------------------------------------------

class SolveSummary(StrictModel):

    max_displacement: float

    displacement_range: ScalarRange

    von_mises_range_elements: ScalarRange

    von_mises_range_nodes: ScalarRange

    sxx_range: ScalarRange

    syy_range: ScalarRange

    txy_range: ScalarRange


# ---------------------------------------------------
# 15. Solver Response
# ---------------------------------------------------

class SolveAnalysisResponse(StrictModel):

    success: bool

    analysis_status: Literal["solved"]

    summary: SolveSummary

    nodes: list[NodalResult]

    elements: list[ElementResult]

    used_edge_length: float | None = None