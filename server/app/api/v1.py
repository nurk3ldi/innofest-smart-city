from fastapi import APIRouter

from app.api import auth, issues, media, meta, moderation, notifications, organizations, stats

router = APIRouter(prefix="/api/v1")

for module in (auth, meta, issues, notifications, moderation, organizations, stats, media):
    router.include_router(module.router)
