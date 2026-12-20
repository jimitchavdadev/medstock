from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import redis
from sqlalchemy import text
from app.api.auth import router as auth_router
from app.api.inventory import router as inventory_router
from app.api.procurement import router as procurement_router
from app.core.config import settings
from app.core.database import Base, engine


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="MedStock Intelligence API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    db_ok = False
    redis_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            db_ok = True
    except Exception:
        db_ok = False
    try:
        r = redis.Redis.from_url(settings.celery_broker_url, socket_connect_timeout=1)
        redis_ok = bool(r.ping())
    except Exception:
        redis_ok = False

    if not db_ok:
        raise HTTPException(status_code=503, detail={"status": "degraded", "postgres": "down", "redis": "up" if redis_ok else "down"})
    return {"status": "ok" if redis_ok else "degraded", "postgres": "up", "redis": "up" if redis_ok else "down"}


app.include_router(auth_router, prefix="/api")
app.include_router(inventory_router, prefix="/api")
app.include_router(procurement_router, prefix="/api")
