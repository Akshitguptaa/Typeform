"""FastAPI application entrypoint."""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (registers tables on Base.metadata)
from .db import Base, SessionLocal, engine
from .routers import forms, public, questions, responses, uploads
from .seed import seed_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(engine)
    if os.getenv("SEED_ON_START", "1") == "1":
        with SessionLocal() as db:
            seed_if_empty(db)
    yield


app = FastAPI(title="Typeform Builder API", version="1.0.0", lifespan=lifespan)

# Production: set CORS_ORIGINS to the comma-separated deployed frontend origin(s).
# Development: any localhost / 127.0.0.1 port is allowed so `next dev` can pick a free port.
origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(forms.router)
app.include_router(questions.router)
app.include_router(responses.router)
app.include_router(public.router)
app.include_router(uploads.router)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}
