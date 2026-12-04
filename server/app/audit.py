import logging
import re
from datetime import datetime, timezone

from fastapi import Request, Response
from sqlalchemy import select

from app.db import SessionLocal
from app.models import AuditLog, User, UserSession
from app.services.auth import COOKIE, token_hash

logger = logging.getLogger(__name__)

SKIP = (
    re.compile(r"^/api/v1/auth/notifications/read$"),
    re.compile(r"^/api/v1/notifications/read$"),
    re.compile(r"^/api/v1/auth/(login|demo)$"),
)

ISSUE = r"(?P<issue>\d+)"
RULES: list[tuple[str, re.Pattern[str], str]] = [
    ("POST", re.compile(r"^/api/v1/auth/logout$"), "Жүйеден шықты"),
    ("PUT", re.compile(r"^/api/v1/auth/avatar$"), "Аватарды жаңартты"),
    ("DELETE", re.compile(r"^/api/v1/auth/avatar$"), "Аватарды өшірді"),
    ("POST", re.compile(r"^/api/v1/issues$"), "Шағым жіберді"),
    ("POST", re.compile(rf"^/api/v1/issues/{ISSUE}/confirm$"), "«Мен де көрдім» басты"),
    ("DELETE", re.compile(rf"^/api/v1/issues/{ISSUE}/confirm$"), "«Мен де көрдім» алып тастады"),
    ("POST", re.compile(rf"^/api/v1/issues/{ISSUE}/feedback$"), "Жұмыс нәтижесін бағалады"),
    ("POST", re.compile(rf"^/api/v1/moderation/issues/{ISSUE}/assign$"), "Мекемеге жіберді"),
    ("POST", re.compile(rf"^/api/v1/moderation/issues/{ISSUE}/reject$"), "Шағымды қабылдамады"),
    ("POST", re.compile(r"^/api/v1/moderation/remarks/\d+/answer$"), "Әкімдік ескертуіне жауап берді"),
    ("POST", re.compile(rf"^/api/v1/organizations/[^/]+/issues/{ISSUE}/start$"), "Жұмысқа алды"),
    ("POST", re.compile(rf"^/api/v1/organizations/[^/]+/issues/{ISSUE}/resolve$"), "Шешілді деп белгіледі"),
    ("POST", re.compile(rf"^/api/v1/organizations/[^/]+/issues/{ISSUE}/report/prepare$"), "Жөндеу есебін жасады"),
    ("POST", re.compile(rf"^/api/v1/organizations/[^/]+/issues/{ISSUE}/report/submit$"), "Есепті растап, шағымды жапты"),
    ("PUT", re.compile(rf"^/api/v1/organizations/[^/]+/issues/{ISSUE}/report$"), "Жөндеу есебін өзгертті"),
    ("POST", re.compile(rf"^/api/v1/organizations/[^/]+/issues/{ISSUE}/report/sign$"), "Жөндеу есебіне қол қойды"),
    ("PUT", re.compile(r"^/api/v1/organizations/[^/]+/profile$"), "Деректемелерді өзгертті"),
    ("POST", re.compile(r"^/api/v1/organizations/[^/]+/remarks/\d+/answer$"), "Әкімдік ескертуіне жауап берді"),
    ("POST", re.compile(rf"^/api/v1/akimat/issues/{ISSUE}/remarks$"), "Ескерту жазды"),
    ("POST", re.compile(r"^/api/v1/akimat/remarks/\d+/close$"), "Ескертуді жапты"),
    ("POST", re.compile(r"^/api/v1/admin/users$"), "Қызметкер қосты"),
    ("PATCH", re.compile(r"^/api/v1/admin/users/\d+$"), "Қызметкерді өзгертті"),
    ("POST", re.compile(r"^/api/v1/admin/users/\d+/password$"), "Құпиясөзді ауыстырды"),
    ("POST", re.compile(r"^/api/v1/admin/organizations$"), "Мекеме қосты"),
    ("PATCH", re.compile(r"^/api/v1/admin/organizations/[^/]+$"), "Мекемені өзгертті"),
    ("PUT", re.compile(r"^/api/v1/admin/categories/[^/]+$"), "Санат бағытын өзгертті"),
    ("POST", re.compile(r"^/api/v1/admin/demo/reset$"), "Демо деректерді қалпына келтірді"),
]


def describe(method: str, path: str) -> tuple[str, int | None]:
    for rule_method, pattern, label in RULES:
        if rule_method == method:
            match = pattern.match(path)
            if match:
                issue = match.groupdict().get("issue")
                return label, int(issue) if issue else None
    return f"{method} {path.removeprefix('/api/v1')}", None


async def record(
    user: User | None, action: str, issue_id: int | None = None, detail: str = "", role: str | None = None
) -> None:
    try:
        async with SessionLocal() as session:
            session.add(
                AuditLog(
                    created_at=datetime.now(timezone.utc),
                    user_id=user.id if user else None,
                    actor_name=(user.full_name or user.email) if user else ("Тұрғын" if role == "citizen" else "Белгісіз"),
                    actor_role=user.role if user else (role or "guest"),
                    action=action,
                    issue_id=issue_id,
                    detail=detail[:500],
                )
            )
            await session.commit()
    except Exception:
        logger.exception("audit write failed")


async def session_user(token: str | None) -> User | None:
    if not token:
        return None
    async with SessionLocal() as session:
        row = await session.scalar(select(UserSession).where(UserSession.token_hash == token_hash(token)))
        if row is None or row.expires_at < datetime.now(timezone.utc):
            return None
        user = await session.get(User, row.user_id)
        if user is not None:
            session.expunge(user)
        return user


async def audit_middleware(request: Request, call_next) -> Response:
    path = request.url.path
    method = request.method
    if method not in ("POST", "PUT", "PATCH", "DELETE") or not path.startswith("/api/v1/") or any(
        pattern.match(path) for pattern in SKIP
    ):
        return await call_next(request)
    try:
        user = await session_user(request.cookies.get(COOKIE))
    except Exception:
        logger.exception("audit user lookup failed")
        user = None
    response = await call_next(request)
    if response.status_code < 400:
        action, issue_id = describe(method, path)
        detail = getattr(request.state, "audit_detail", "")
        await record(user, action, issue_id, detail, role=None if user else "citizen")
    return response
