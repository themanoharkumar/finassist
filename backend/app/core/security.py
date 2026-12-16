"""Password hashing, signed JWT tokens, and in-process JTI revocation."""

from datetime import datetime, timedelta, timezone
import threading
from uuid import UUID, uuid4

import jwt
from fastapi import HTTPException, status
from pwdlib import PasswordHash

from app.config import settings

password_hash = PasswordHash.recommended()
# Precomputed once at module load to equalize login timing when a user is absent.
DUMMY_PASSWORD_HASH = password_hash.hash("timing-equalization-placeholder-secret")

TOKEN_ISSUER = "finassist-api"
TOKEN_AUDIENCE = "finassist-client"

# Note: For multi-worker deployments, store revoked JTIs / token_version in Redis or PostgreSQL.
_revocation_lock = threading.Lock()
_revoked_jtis: dict[str, float] = {}


def _secret() -> str:
    secret = settings.jwt_secret_key
    if not secret or len(secret) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="JWT authentication is not configured. Set JWT_SECRET_KEY to at least 32 characters.",
        )
    if settings.jwt_algorithm != "HS256":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="JWT_ALGORITHM must be HS256 for this application.",
        )
    return secret


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str | None) -> bool:
    if not hashed_password:
        return False
    try:
        return password_hash.verify(plain_password, hashed_password)
    except (ValueError, TypeError):
        return False


def create_access_token(employee_id: UUID | str) -> tuple[str, int]:
    now = datetime.now(timezone.utc)
    expires_in = settings.access_token_expire_minutes * 60
    token = jwt.encode(
        {
            "sub": str(employee_id),
            "jti": str(uuid4()),
            "type": "access",
            "iss": TOKEN_ISSUER,
            "aud": TOKEN_AUDIENCE,
            "iat": now,
            "exp": now + timedelta(seconds=expires_in),
        },
        _secret(),
        algorithm="HS256",
    )
    return token, expires_in


def _prune_revoked_locked(now_ts: float) -> None:
    expired = [jti for jti, exp_ts in _revoked_jtis.items() if exp_ts <= now_ts]
    for jti in expired:
        del _revoked_jtis[jti]


def revoke_token(token: str) -> None:
    """Revoke a valid token's JTI until its natural expiry."""
    try:
        payload = decode_access_token_payload(token)
    except (jwt.InvalidTokenError, ValueError, TypeError):
        return
    jti = payload.get("jti")
    exp = payload.get("exp")
    if not jti or not exp:
        return
    now_ts = datetime.now(timezone.utc).timestamp()
    with _revocation_lock:
        _prune_revoked_locked(now_ts)
        _revoked_jtis[str(jti)] = float(exp)


def is_token_revoked(jti: str | None) -> bool:
    if not jti:
        return False
    now_ts = datetime.now(timezone.utc).timestamp()
    with _revocation_lock:
        _prune_revoked_locked(now_ts)
        return str(jti) in _revoked_jtis


def clear_revoked_tokens() -> None:
    """Test helper to reset in-memory token revocations."""
    with _revocation_lock:
        _revoked_jtis.clear()


def decode_access_token_payload(token: str) -> dict:
    payload = jwt.decode(
        token,
        _secret(),
        algorithms=["HS256"],
        issuer=TOKEN_ISSUER,
        audience=TOKEN_AUDIENCE,
        options={"require": ["sub", "exp", "iat", "iss", "aud", "type"]},
    )
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("Wrong token type")
    if is_token_revoked(payload.get("jti")):
        raise jwt.InvalidTokenError("Token has been revoked")
    return payload


def decode_access_token(token: str) -> UUID:
    payload = decode_access_token_payload(token)
    return UUID(payload["sub"])
