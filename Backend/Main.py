from fastapi import FastAPI
import multiprocessing
import uuid
from fastapi.middleware.cors import CORSMiddleware
from app.Controllers.analysis_controller import router


app = FastAPI(
    title="FinMod FEM Backend",
    description="Finite Element Modelling and Analysis API",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(router)


@app.get("/")
def home():

    return {
        "success": True,
        "message": "FinMod FEM Backend is running."
    }


@app.get("/health")
def health():

    return {
        "status": "healthy"
    }