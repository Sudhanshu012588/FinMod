from pydantic import BaseModel
from uuid import UUID
from typing import List,Optional


class createReq(BaseModel):
    userID: UUID
    ProjectName: str
    serviceID: int


class renameReq(BaseModel):
    userID: UUID
    projectID: UUID
    ProjectName: str






class Point(BaseModel):
    x: float
    y: float


class BoundaryLoop(BaseModel):
    id: int
    is_hole: bool
    vertices: List[Point]


class CircularHole(BaseModel):
    id: int
    center: Point
    radius: float
    segments: int


class Geometry(BaseModel):
    boundary_loops: List[BoundaryLoop]
    circular_holes: List[CircularHole]


class Material(BaseModel):
    young_modulus: float
    poisson_ratio: float
    density: float
    thickness: float


class Meshing(BaseModel):
    mesh_quality: float
    enable_edge_flipping: bool
    smoothing_iterations: int


class Support(BaseModel):
    id: int
    type: str
    start: Point
    end: Point
    support_type: str
    tolerance: float


class Load(BaseModel):
    id: int
    type: str
    node_id: Optional[int] = None
    location: Optional[Point] = None
    position: Optional[Point] = None
    start: Optional[Point] = None
    end: Optional[Point] = None
    fx: Optional[float] = 0.0
    fy: Optional[float] = 0.0
    qx: Optional[float] = 0.0
    qy: Optional[float] = 0.0
    maximum_snap_distance: Optional[float] = None


    
class BodyAcceleration(BaseModel):
    ax: float
    ay: float


class saveProjectReq(BaseModel):
    projectID: UUID
    userID: UUID
    geometry: Geometry
    material: Material
    meshing: Meshing
    supports: List[Support]
    loads: List[Load]
    body_acceleration: BodyAcceleration