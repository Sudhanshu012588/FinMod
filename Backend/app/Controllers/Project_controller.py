from fastapi import APIRouter, HTTPException
from app.Schemas.Project_Controllers_schemas import (
    createReq,
    renameReq
)
from app.DB.supabase import supabase
from uuid import UUID

Router = APIRouter(
    prefix="/api/project",
    tags=["Project Controllers"]
)


# CREATE PROJECT
@Router.post("/create", status_code=201)
def createProj(req: createReq):

    try:
        if not req.userID or not req.ProjectName or not req.serviceID:
            raise HTTPException(400, "All fields required")

        # Check Supabase Auth user
        user = supabase.auth.admin.get_user_by_id(str(req.userID))

        if not user.user:
            raise HTTPException(404, "User not found")

        # Check whether user exists in public.users
        db_user = (
            supabase.table("users")
            .select("user_id")
            .eq("user_id", str(req.userID))
            .maybe_single()
            .execute()
        )

        if not db_user or not db_user.data:
            raise HTTPException(404, "User profile not found")

        # Check active service subscription
        user_services = (
            supabase.table("userservices")
            .select("service_id")
            .eq("user_id", str(req.userID))
            .eq("service_id", req.serviceID)
            .eq("subscription_status", "active")
            .execute()
        )

        if not user_services.data:
            raise HTTPException(
                403,
                "You are not subscribed to this service"
            )

        # Create project
        created = (
            supabase.table("projects")
            .insert({
                "project_name": req.ProjectName,
                "creator_id": str(req.userID),
                "service_id": req.serviceID
            })
            .select()
            .execute()
        )

        if not created.data:
            raise HTTPException(500, "Couldn't create project")

        return {
            "message": "Project created successfully",
            "project": created.data[0]
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(500, detail=str(e))


@Router.put("/rename")
def renameProj(req: renameReq):

    try:
        if not req.userID or not req.projectID or not req.ProjectName.strip():
            raise HTTPException(400, "All fields required")

        # Update existing project name only
        response = (
            supabase.table("projects")
            .update({
                "project_name": req.ProjectName.strip()
            })
            .eq("project_id", str(req.projectID))
            .eq("creator_id", str(req.userID))
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Project not found or you don't have permission"
            )

        return {
            "message": "Project renamed successfully",
            "project": response.data[0]
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(500, detail=str(e))


# DELETE PROJECT
@Router.delete("/delete/{projectID}")
def deleteProj(projectID: UUID, userID: str):

    try:
        if not userID or not projectID:
            raise HTTPException(400, "All fields required")

        deleted = (
            supabase.table("projects")
            .delete()
            .eq("project_id", projectID)
            .eq("creator_id", userID)
            .select()
            .execute()
        )

        if not deleted.data:
            raise HTTPException(
                404,
                "Project not found or you don't have permission to delete it"
            )

        return {
            "message": "Project deleted successfully",
            "project": deleted.data[0]
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(500, detail=str(e))


# GET ALL PROJECTS OF A USER
@Router.get("/getAll/{userID}")
def getUserProjects(userID: UUID):

    try:
        projects = (
            supabase.table("projects")
            .select("*, services(service_name)")
            .eq("creator_id", userID)
            .order("created_at", desc=True)
            .execute()
        )

        return {
            "message": "Projects fetched successfully",
            "projects": projects
        }

    except Exception as e:
        raise HTTPException(500, detail=str(e))