import os
from fastapi import FastAPI
import multiprocessing
import uuid
from fastapi.middleware.cors import CORSMiddleware
from app.Controllers.analysis_controller import router
from supabase import create_client, Client
from dotenv import load_dotenv
from app.Controllers.Project_controller import Router as ProjectRouter
load_dotenv()
app = FastAPI(
    title="FinMod FEM Backend",
    description="Finite Element Modelling and Analysis API",
    version="1.0.0"
)

frontend_url = os.getenv("FRONTEND_URL")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        frontend_url
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase: Client = create_client(
    SUPABASE_URL,
    SUPABASE_KEY
)

app.include_router(router)

app.include_router(ProjectRouter)

@app.get("/")
def home():

    return {
        "success": True,
        "message": "FinMod FEM Backend is running."
    }

# @app.post("/api/example")
# def example(req:dict):
#     print("req->",req)
#     response = supabase.table("users").insert({"username":req["username"],
#                                                "email":req["email"]}).execute()
#     return response

@app.get("/health")
def health():

    return {
        "status": "healthy"
    }