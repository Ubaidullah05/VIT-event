"""Application entry point: uvicorn app.main:app"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, select, text, update
from sqlalchemy.orm.exc import StaleDataError

from . import database, models, security
from .api import router


def _add_missing_columns() -> None:
    """SQLite prototype: add columns introduced after an older database was made.

    There are no migrations in this project, so without this an existing
    pictadose.db would fail on the new patient/staff columns until deleted.
    """
    if not database.DATABASE_URL.startswith("sqlite"):
        return
    with database.engine.begin() as connection:
        if "prescriptions" not in inspect(connection).get_table_names():
            return
        existing = {column["name"] for column in inspect(connection).get_columns("prescriptions")}
        for name in ("patient_id", "uploaded_by"):
            if name not in existing:
                connection.execute(text(f"ALTER TABLE prescriptions ADD COLUMN {name} VARCHAR(32)"))


def _seed_demo_staff() -> None:
    """Ensure clearly labelled demo Pharmacist and Caregiver accounts exist."""
    demo_accounts = (
        ("Dr. Meera (Demo Pharmacist)", "9111111111", "pharmacist", "pharmacist123"),
        ("Riya (Demo Caregiver)", "9222222222", "caregiver", "caregiver123"),
    )
    with database.SessionLocal() as db:
        changed = False
        for name, phone, role, password in demo_accounts:
            if db.scalar(select(models.User).where(models.User.phone == phone)) is None:
                db.add(
                    models.User(
                        name=name,
                        phone=phone,
                        role=role,
                        password_hash=security.hash_password(password),
                    )
                )
                changed = True
        if changed:
            db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.Base.metadata.create_all(database.engine)
    _add_missing_columns()
    _seed_demo_staff()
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
