from pathlib import Path

from FinModEngine.Supports.Supports import BoundaryConditions
from FinModEngine.Loading.Loads import LoadConditions
from Assemble import export_fem_model_svg
# Keep your existing export_fem_model_svg function above this function.


def create_visualization(
    geometry,
    elements,
    node_to_index,
    bc,
    force_vector,
    filename="fem_assembly.svg"
):

    success = export_fem_model_svg(
        geometry,
        elements,
        node_to_index,
        bc,
        force_vector,
        filename=filename,
        show_node_ids=True
    )

    if not success:
        raise RuntimeError("Failed to generate FEM visualization.")

    path = Path(filename)

    return {
        "filename": path.name,
        "svg": path.read_text(encoding="utf-8")
    }