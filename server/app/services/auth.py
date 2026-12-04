import hashlib
import hmac
import re
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Cookie, Depends, Header, HTTPException, Request, Response
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import Session
from app.config import settings
from app.models import Confirmation, Notification, Report, User, UserSession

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


EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


async def authenticate(session: AsyncSession, email: str, password: str) -> User:
    key = email.strip().lower()
    throttle(key)
    user = await session.scalar(select(User).where(User.email == key))
    if user is None or not user.is_active or not user.password_hash or not verify_password(password, user.password_hash):
        record_fail(key)
        raise HTTPException(status_code=401, detail="Email немесе құпиясөз қате")
    _fails.pop(key, None)
    return user


async def start_session(session: AsyncSession, user: User, request: Request, response: Response) -> str:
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
    return token


async def end_session(session: AsyncSession, token: str | None, response: Response) -> None:
    if token:
        await session.execute(delete(UserSession).where(UserSession.token_hash == token_hash(token)))
        await session.commit()
    response.delete_cookie(COOKIE, path="/")


def bearer(authorization: str | None) -> str | None:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization[7:].strip() or None
    return None


async def optional_user(
    session: Session,
    snappo_session: Annotated[str | None, Cookie()] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> User | None:
    token = bearer(authorization) or snappo_session
    if not token:
        return None
    row = await session.scalar(select(UserSession).where(UserSession.token_hash == token_hash(token)))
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


async def require_citizen(user: CurrentUser) -> User:
    if user.role != "citizen":
        raise HTTPException(status_code=403, detail="Бұл тек тұрғын аккаунтына арналған")
    return user


async def unowned(session: AsyncSession, reporter_id: str | None) -> str | None:
    if not reporter_id:
        return None
    owner = await session.scalar(select(User.id).where(User.reporter_id == reporter_id))
    return None if owner is not None else reporter_id


async def merge_reporter(session: AsyncSession, source: str | None, target: str) -> int:
    source = await unowned(session, source)
    if source is None or source == target:
        return 0
    moved = await session.execute(update(Report).where(Report.reporter_id == source).values(reporter_id=target))
    taken = select(Confirmation.issue_id).where(Confirmation.reporter_id == target).scalar_subquery()
    await session.execute(
        update(Confirmation)
        .where(Confirmation.reporter_id == source, Confirmation.issue_id.not_in(taken))
        .values(reporter_id=target)
    )
    await session.execute(delete(Confirmation).where(Confirmation.reporter_id == source))
    await session.execute(update(Notification).where(Notification.reporter_id == source).values(reporter_id=target))
    return moved.rowcount or 0


async def register_citizen(
    session: AsyncSession, full_name: str, email: str, password: str, device_id: str | None
) -> User:
    key = email.strip().lower()
    if not EMAIL.match(key):
        raise HTTPException(status_code=422, detail="Email дұрыс емес")
    if await session.scalar(select(User.id).where(User.email == key)):
        raise HTTPException(status_code=409, detail="Бұл email тіркелген. Кіріңіз")
    user = User(
        email=key,
        password_hash=hash_password(password),
        full_name=full_name.strip(),
        role="citizen",
        reporter_id=await unowned(session, device_id) or str(uuid.uuid4()),
    )
    session.add(user)
    await session.flush()
    return user


async def citizen_login(session: AsyncSession, email: str, password: str) -> User:
    user = await authenticate(session, email, password)
    if user.role != "citizen":
        raise HTTPException(status_code=403, detail="Бұл қызметкер аккаунты. Қызметкерлер кіру бетін қолданыңыз")
    if not user.reporter_id:
        user.reporter_id = str(uuid.uuid4())
    return user
