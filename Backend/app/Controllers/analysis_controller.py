from fastapi import APIRouter, HTTPException
from pathlib import Path
import uuid

from app.services.analysis_schemas import (
    AnalysisRequest,
    SolveAnalysisResponse,
)

from app.services.geometry_service import build_geometry
from app.services.meshing_service import generate_mesh
from app.services.support_service import apply_supports
from app.services.loading_service import apply_loads
from app.services.visualization_service import create_visualization
from app.services.solver_service import solver_service
from app.utils.response_builder import build_analysis_response


router = APIRouter(
    prefix="/api/analysis",
    tags=["FEM Analysis"]
)


# ===================================================
# 1. SOLVE ANALYSIS
# ===================================================

@router.post(
    "/run/solve",
    response_model=SolveAnalysisResponse
)
def solve_analysis(request: AnalysisRequest):

    try:

        result = solver_service(request)

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ===================================================
# 2. GENERATE MESH
# ===================================================

@router.post("/run/mesh")
def run_analysis(request: AnalysisRequest):

    try:

        # --------------------------------
        # 1. Geometry
        # --------------------------------

        geometry_result = build_geometry(request)

        geometry = geometry_result["geometry"]

        region_id = geometry_result["region_id"]


        # --------------------------------
        # 2. Meshing
        # --------------------------------

        mesh_result = generate_mesh(
            geometry,
            region_id,
            request.meshing
        )

        elements = mesh_result["elements"]


        # --------------------------------
        # 3. Boundary Conditions
        # --------------------------------

        bc = apply_supports(
            geometry,
            elements,
            request.supports
        )


        # --------------------------------
        # 4. Loads
        # --------------------------------

        load_result = apply_loads(
            geometry,
            elements,
            request.loads,
            request.body_acceleration
        )

        node_to_index = load_result["node_to_index"]

        force_vector = load_result["force_vector"]


        # --------------------------------
        # 5. Visualization
        # --------------------------------

        output_dir = Path("outputs")

        output_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        filename = output_dir / f"{uuid.uuid4().hex}.svg"

        visualization = create_visualization(
            geometry,
            elements,
            node_to_index,
            bc,
            force_vector,
            str(filename)
        )


        # --------------------------------
        # 6. Response
        # --------------------------------

        response = build_analysis_response(
            geometry,
            elements,
            node_to_index,
            bc,
            force_vector,
            visualization["svg"]
        )

        response["mesh"]["used_edge_length"] = (
            mesh_result["used_edge_length"]
        )

        return response


    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )