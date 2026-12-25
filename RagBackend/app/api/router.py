"""FastAPI application factory and route aggregator for DocuMind."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.config import ALLOWED_ORIGINS, get_logger
from app.db.database import engine, Base
from app.api.sessions import router as sessions_router
from app.api.chat import router as chat_router
from app.api.documents import router as documents_router
from app.api.evaluations import router as evaluations_router

logger = get_logger("documind.api")


def init_db() -> None:
    """Create tables and add the metrics column to older SQLite databases."""
    if engine is None:
        return

    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "messages" not in inspector.get_table_names():
        return

    columns = {column["name"] for column in inspector.get_columns("messages")}
    if "metrics" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE messages ADD COLUMN metrics TEXT"))


def create_app():
    try:
        init_db()
    except Exception as exc:
        logger.exception("Database initialization failed")
        raise RuntimeError(f"DocuMind database initialization failed: {exc}") from exc

    app = FastAPI(title="DocuMind API")

    @app.get("/")
    async def root():
        return {"message": "DocuMind local API is running"}

    @app.get("/health")
    async def health_check():
        return {"status": "ok", "version": "local"}

    app.include_router(sessions_router)
    app.include_router(chat_router)
    app.include_router(documents_router)
    app.include_router(evaluations_router)

    return CORSMiddleware(
        app,
        allow_origins=ALLOWED_ORIGINS,
        allow_origin_regex=r"^https?://(localhost(:\d+)?|127\.0\.0\.1(:\d+)?)$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
