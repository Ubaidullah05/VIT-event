"""Settings and database connection."""
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")  # must run before any setting is read

# Vercel Serverless Functions have a read-only filesystem except /tmp.
_DEFAULT_DATA_DIR = Path("/tmp") if os.getenv("VERCEL") else BACKEND_DIR

DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{_DEFAULT_DATA_DIR / 'pictadose.db'}"
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR") or _DEFAULT_DATA_DIR / "uploads")
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB") or 10) * 1024 * 1024
ALLOWED_ORIGINS = [
    o.strip()
    for o in (
        os.getenv("ALLOWED_ORIGINS")
        or "http://localhost:3000,http://localhost:5173,https://frontend-xi-seven-39.vercel.app"
    ).split(",")
    if o.strip()
]

# check_same_thread is only needed (and only valid) for SQLite.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency: one database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
