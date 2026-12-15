"""Accounts, roles and permissions.

Hackathon prototype: passwords are hashed with PBKDF2 (stdlib only) and sessions
use a signed, expiring token in the Authorization header. Set AUTH_SECRET in
.env to sign tokens with your own key; a development default is used otherwise.
"""
import base64
import hashlib
import hmac
import os
import secrets
import time

from fastapi import Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import database, models

TOKEN_TTL_SECONDS = 12 * 60 * 60
PBKDF2_ITERATIONS = 120_000

Role = str

# --- The RBAC matrix --------------------------------------------------------
# A caregiver can capture a prescription and tablet details, but only a
# pharmacist can give the clinical sign-off that makes it visible to patients.
ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    "pharmacist": frozenset({
        "prescriptions:create",   # upload / extract
        "prescriptions:read",     # view records, plans, labels
        "prescriptions:review",   # correct extracted fields
        "prescriptions:verify",   # confirm the review
        "prescriptions:approve",  # final clinical approval
    }),
    "caregiver": frozenset({
        "prescriptions:create",
        "prescriptions:read",
        "prescriptions:review",
    }),
}

ROLES = tuple(ROLE_PERMISSIONS)


def permissions_for(role: str) -> frozenset[str]:
    return ROLE_PERMISSIONS.get(role, frozenset())


def normalize_phone(raw: str | None) -> str:
    """Keep digits only, so '+91 98765-43210' and '9876543210' are one patient."""
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    return digits


def valid_phone(phone: str) -> bool:
    return 10 <= len(phone) <= 15


# --- Password hashing -------------------------------------------------------
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), PBKDF2_ITERATIONS)
    return f"pbkdf2${PBKDF2_ITERATIONS}${salt}${digest.hex()}"


def verify_password(password: str, stored: str | None) -> bool:
    if not stored:
        return False
    try:
        _scheme, iterations, salt, expected = stored.split("$")
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt), int(iterations)
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(digest.hex(), expected)


# --- Session tokens ---------------------------------------------------------
def _secret() -> bytes:
    return (os.getenv("AUTH_SECRET") or "pictadose-prototype-development-secret").encode()


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _unb64(raw: str) -> bytes:
    return base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4))


def create_token(user: models.User) -> str:
    payload = f"{user.id}|{user.role}|{int(time.time()) + TOKEN_TTL_SECONDS}"
    encoded = _b64(payload.encode())
    signature = hmac.new(_secret(), encoded.encode(), hashlib.sha256).hexdigest()
    return f"{encoded}.{signature}"


def decode_token(token: str) -> dict | None:
    try:
        encoded, signature = token.split(".")
        expected = hmac.new(_secret(), encoded.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        user_id, role, expires_at = _unb64(encoded).decode().split("|")
    except (ValueError, TypeError, UnicodeDecodeError):
        return None
    if int(expires_at) < int(time.time()):
        return None
    return {"user_id": user_id, "role": role}


# --- Dependencies -----------------------------------------------------------
def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(database.get_db),
) -> models.User:
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Sign in to continue.")
    claims = decode_token(token)
    if claims is None:
        raise HTTPException(401, "Your session has expired. Sign in again.")
    user = db.scalar(select(models.User).where(models.User.id == claims["user_id"]))
    if user is None or user.role != claims["role"]:
        raise HTTPException(401, "This account no longer exists. Sign in again.")
    return user


def require_permission(permission: str):
    """Route dependency: the signed-in user's role must grant `permission`."""

    def dependency(user: models.User = Depends(get_current_user)) -> models.User:
        if permission not in permissions_for(user.role):
            raise HTTPException(
                403,
                f"Your role ({user.role}) cannot do this. Ask a pharmacist to continue.",
            )
        return user

    return dependency
