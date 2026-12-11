from typing import Literal
from pydantic import BaseModel, Field, ConfigDict # type: ignore


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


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
    radius: float = Field(gt=0)
    segments: int = Field(default=32, ge=3)


class GeometryInput(StrictModel):
    boundary_loops: list[BoundaryLoopInput]
    circular_holes: list[CircularHoleInput] = []


class MaterialInput(StrictModel):
    young_modulus: float = Field(gt=0)
    poisson_ratio: float = Field(gt=-1, lt=0.5)
    density: float = Field(ge=0)
    thickness: float = Field(gt=0)


class MeshingInput(StrictModel):
    mesh_quality: float = Field(default=0.3, ge=0, le=1)
    enable_edge_flipping: bool = True
    smoothing_iterations: int = Field(default=3, ge=0)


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
    radius: float | None = None

    support_type: Literal[
        "fixed",
        "pinned",
        "roller_x",
        "roller_y"
    ] | None = None

    dof: Literal["ux", "uy"] | None = None
    value: float = 0.0

    tolerance: float = Field(default=1e-6, ge=0)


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


class BodyAccelerationInput(StrictModel):
    ax: float = 0.0
    ay: float = 0.0


class AnalysisRequest(StrictModel):
    geometry: GeometryInput
    material: MaterialInput

    meshing: MeshingInput = MeshingInput()

    supports: list[SupportInput] = []
    loads: list[LoadInput] = []

    body_acceleration: BodyAccelerationInput = BodyAccelerationInput()

    visualization: dict = {}