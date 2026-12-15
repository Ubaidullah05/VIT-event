"""Application entry point: uvicorn app.main:app"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import update
from sqlalchemy.orm.exc import StaleDataError

from . import database, models
from .api import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.Base.metadata.create_all(database.engine)
    # If the server stopped mid-extraction, let those records be retried.
    # (Assumes a single server process, which is right for this prototype.)
    with database.SessionLocal() as db:
        db.execute(update(models.Prescription)
                   .where(models.Prescription.status == "extracting")
                   .values(status="uploaded", row_version=models.Prescription.row_version + 1))
        db.commit()
    yield


app = FastAPI(
    title="PictaDose API",
    description="Hackathon prototype. Demo data and approvals are simulated; not for clinical use.",
    lifespan=lifespan,
)
app.add_middleware(CORSMiddleware, allow_origins=database.ALLOWED_ORIGINS,
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(router)


@app.exception_handler(StaleDataError)
def concurrent_change(request: Request, exc: StaleDataError):
    return JSONResponse(status_code=409,
                        content={"detail": "Someone else changed this record. Reload and retry."})
