import hashlib
import hmac
import secrets
import time
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import Session
from app.config import settings
from app.models import User, UserSession

COOKIE = "snappo_session"
ROLES = ("moderator", "organization", "akimat", "admin")
SCRYPT = {"n": 2**14, "r": 8, "p": 1, "dklen": 32}
MAX_FAILS = 5
FAIL_WINDOW = 300.0

_fails: dict[str, list[float]] = {}


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, **SCRYPT)
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt, digest = stored.split("$")
    except ValueError:
        return False
    if scheme != "scrypt":
        return False
    candidate = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), **SCRYPT)
    return hmac.compare_digest(candidate.hex(), digest)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def throttle(key: str) -> None:
    now = time.monotonic()
    recent = [moment for moment in _fails.get(key, []) if now - moment < FAIL_WINDOW]
    _fails[key] = recent
    if len(recent) >= MAX_FAILS:
        raise HTTPException(status_code=429, detail="Тым көп сәтсіз әрекет. 5 минуттан кейін қайталаңыз")


def record_fail(key: str) -> None:
    _fails.setdefault(key, []).append(time.monotonic())


async def authenticate(session: AsyncSession, email: str, password: str) -> User:
    key = email.strip().lower()
    throttle(key)
    user = await session.scalar(select(User).where(User.email == key))
    if user is None or not user.is_active or not user.password_hash or not verify_password(password, user.password_hash):
        record_fail(key)
        raise HTTPException(status_code=401, detail="Email немесе құпиясөз қате")
    _fails.pop(key, None)
    return user


async def start_session(session: AsyncSession, user: User, request: Request, response: Response) -> None:
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    await session.execute(delete(UserSession).where(UserSession.expires_at < now))
    session.add(
        UserSession(token_hash=token_hash(token), user_id=user.id, expires_at=now + timedelta(days=settings.session_days))
    )
    user.last_login_at = now
    await session.commit()
    secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(
        COOKIE,
        token,
        max_age=settings.session_days * 86400,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
    )


async def end_session(session: AsyncSession, token: str | None, response: Response) -> None:
    if token:
        await session.execute(delete(UserSession).where(UserSession.token_hash == token_hash(token)))
        await session.commit()
    response.delete_cookie(COOKIE, path="/")


async def optional_user(
    session: Session, snappo_session: Annotated[str | None, Cookie()] = None
) -> User | None:
    if not snappo_session:
        return None
    row = await session.scalar(select(UserSession).where(UserSession.token_hash == token_hash(snappo_session)))
    if row is None or row.expires_at < datetime.now(timezone.utc):
        return None
    user = await session.get(User, row.user_id)
    return user if user is not None and user.is_active else None


async def current_user(user: Annotated[User | None, Depends(optional_user)]) -> User:
    if user is None:
        raise HTTPException(status_code=401, detail="Жүйеге кіру қажет")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


async def require_moderator(user: CurrentUser) -> User:
    if user.role not in ("moderator", "admin"):
        raise HTTPException(status_code=403, detail="Бұл бет тек бақылаушыға арналған")
    return user


async def require_akimat(user: CurrentUser) -> User:
    if user.role not in ("akimat", "admin"):
        raise HTTPException(status_code=403, detail="Бұл бет тек әкімдікке арналған")
    return user


async def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Бұл бет тек әкімшіге арналған")
    return user


async def require_organization(slug: str, user: CurrentUser) -> User:
    if user.role == "admin":
        return user
    if user.role != "organization" or user.organization is None or user.organization.slug != slug:
        raise HTTPException(status_code=403, detail="Бұл мекеменің деректеріне рұқсат жоқ")
    return user
