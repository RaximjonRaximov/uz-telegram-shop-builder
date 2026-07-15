"""FastAPI backend for the Telegram shop builder."""
from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import api_router
from app.core.config import settings
from app.db import Base, engine
from app.seed import seed_all

Base.metadata.create_all(bind=engine)
seed_all()

app = FastAPI(
    title="Telegram Mini-Catalog Builder",
    version="0.1.0",
    description="Build Telegram mini-catalogs for small businesses in Uzbekistan",
    docs_url=None,
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    max_age=600,
)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=[h.strip() for h in settings.trusted_hosts.split(",") if h.strip()],
)

app.include_router(api_router)


@app.get("/health", include_in_schema=False)
def health():
    return {"status": "ok", "version": "0.1.0"}


static_dir = Path(__file__).resolve().parent / "static"
if static_dir.exists() and any(static_dir.iterdir()):
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
