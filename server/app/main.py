import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.v1 import router as v1_router
from app.audit import audit_middleware
from app.config import settings
from app.db import create_tables

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
from app.seed import seed
from app.services.admin import load_routes


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    await create_tables()
    await seed(with_demo_issues=settings.seed_on_start)
    await load_routes()
    yield


app = FastAPI(title="Snappo API", lifespan=lifespan)

app.middleware("http")(audit_middleware)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    headers = response.headers
    headers.setdefault("X-Content-Type-Options", "nosniff")
    headers.setdefault("X-Frame-Options", "DENY")
    headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    headers.setdefault("Permissions-Policy", "camera=(self), geolocation=(self), microphone=()")
    headers.setdefault("Content-Security-Policy", "frame-ancestors 'none'; object-src 'none'; base-uri 'self'")
    if request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https":
        headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(v1_router)

web_dist = Path(settings.web_dist) if settings.web_dist else None
if web_dist and web_dist.is_dir():
    app.mount("/assets", StaticFiles(directory=web_dist / "assets"), name="assets")

    no_cache = {"Cache-Control": "no-cache"}
    fresh = {"sw.js", "registerSW.js", "manifest.webmanifest"}

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        file = (web_dist / path).resolve()
        if path and file.is_relative_to(web_dist.resolve()) and file.is_file():
            if path == "manifest.webmanifest":
                return FileResponse(file, media_type="application/manifest+json", headers=no_cache)
            return FileResponse(file, headers=no_cache if path in fresh else None)
        return FileResponse(web_dist / "index.html", headers=no_cache)
