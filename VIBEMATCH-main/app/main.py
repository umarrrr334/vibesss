from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import Base, engine, ensure_user_profile_columns
from app.routes import artists, auth, matching, swipe, users

PROJECT_ROOT = Path(__file__).resolve().parents[1]
STATIC_DIR = PROJECT_ROOT / "app" / "static"
MOBILE_ASSETS_DIR = PROJECT_ROOT / "mobile" / "assets"

Base.metadata.create_all(bind=engine)
ensure_user_profile_columns()

app = FastAPI(title="VIBEMatch API", version="0.3.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(artists.router)
app.include_router(matching.router)
app.include_router(swipe.router)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/mobile-assets", StaticFiles(directory=MOBILE_ASSETS_DIR), name="mobile-assets")


@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/health")
def health():
    return {"status": "ok"}
