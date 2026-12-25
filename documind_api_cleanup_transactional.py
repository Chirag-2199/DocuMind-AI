from __future__ import annotations

import ast
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path.cwd()
APP = ROOT / "RagBackend" / "app"
MAIN = ROOT / "RagBackend" / "main.py"

TARGETS = [
    APP / "api" / "sessions.py",
    APP / "api" / "router.py",
    APP / "db" / "models.py",
    MAIN,
]


def fail(message: str) -> None:
    raise RuntimeError(message)


def replace_create_session(source: str) -> str:
    pattern = re.compile(
        r'(?ms)^@router\.post\("/sessions", response_model=SessionResponse\)\n'
        r'async def create_session\(.*?^\s*return to_session_response\(db_session\)\n'
    )
    matches = list(pattern.finditer(source))
    if len(matches) != 1:
        fail(f"sessions.py: expected one create_session endpoint, found {len(matches)}")
    replacement = '''@router.post("/sessions", response_model=SessionResponse)
async def create_session(
    request: CreateSessionRequest,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Create a local chat session; local mode has no hosted free-tier quota."""
    session_id = str(uuid.uuid4())
    db_session = ChatSession(id=session_id, title=request.title, user_id=user_id)
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    logger.info(f"Created new session {db_session.id} ('{db_session.title}') for user {user_id or 'guest'}")
    return to_session_response(db_session)
'''
    source = source[:matches[0].start()] + replacement + source[matches[0].end():]
    source = source.replace("from fastapi import APIRouter, HTTPException, Depends, Header",
                            "from fastapi import APIRouter, HTTPException, Depends")
    source = source.replace('get_logger("askdoc.api.sessions")', 'get_logger("documind.api.sessions")')
    source = source.replace("# Tier 1: Delete all vectors from Pinecone", "# Remove vectors from the local Chroma collection")
    source = source.replace("# Tier 2: Delete all files from Supabase Storage bucket", "# Remove files from local document storage")
    source = source.replace("# Tier 3: Delete from PostgreSQL Database (cascade handles messages, document_chunks, evaluations)", "# Delete the session and its related database records")
    source = source.replace("# Tier 1: Delete all vectors from Pinecone across matching sessions", "# Remove vectors from the local Chroma collection")
    source = source.replace("# Tier 2: Bulk delete all files from Supabase Storage across matching sessions", "# Remove files from local document storage")
    source = source.replace("# Tier 3: Delete matching sessions from PostgreSQL Database", "# Delete matching sessions from SQLite")
    source = source.replace("across Pinecone, Supabase Storage, and PostgreSQL", "from local vector storage, document storage, and SQLite")
    source = source.replace("across Pinecone, Supabase Storage, and PostgreSQL", "from local vector storage, document storage, and SQLite")
    if "X-Gemini-API-Key" in source or "x_gemini_api_key" in source:
        fail("sessions.py: Gemini header reference remains after endpoint cleanup")
    return source


ROUTER = '''"""FastAPI application factory and route aggregator for DocuMind."""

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
        allow_origin_regex=r"^https?://(localhost(:\\d+)?|127\\.0\\.0\\.1(:\\d+)?)$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
'''


def main_cleanup(source: str) -> str:
    source = re.sub(r"(?m)^import app\.serverless_compat\s*\n", "", source)
    if "from app.api.router import create_app" not in source:
        fail("main.py: expected create_app import was not found")
    ast.parse(source)
    return source


def models_cleanup(source: str) -> str:
    source = source.replace("SQLAlchemy ORM models for the AskDoc application.",
                            "SQLAlchemy ORM models for the DocuMind application.")
    source = source.replace("# Supabase Storage path: {session_id}/{filename}",
                            "# Relative path in local document storage")
    source = source.replace("# Store original filename for SEO", "# Original uploaded filename")
    source = source.replace("# UUID for auth", "# Optional local user identifier")
    ast.parse(source)
    return source


def main() -> int:
    if not APP.is_dir() or not MAIN.is_file():
        print("Run this script from the DocuMind-AI project root.", file=sys.stderr)
        return 2

    missing = [str(path.relative_to(ROOT)) for path in TARGETS if not path.is_file()]
    if missing:
        print("Preflight failed; missing files:", *missing, sep="\n- ", file=sys.stderr)
        return 2

    originals = {path: path.read_text(encoding="utf-8") for path in TARGETS}
    try:
        proposed = {
            APP / "api" / "sessions.py": replace_create_session(originals[APP / "api" / "sessions.py"]),
            APP / "api" / "router.py": ROUTER,
            APP / "db" / "models.py": models_cleanup(originals[APP / "db" / "models.py"]),
            MAIN: main_cleanup(originals[MAIN]),
        }
        for path, content in proposed.items():
            ast.parse(content)
    except Exception as exc:
        print(f"PRECHECK FAILED — no files were changed: {exc}", file=sys.stderr)
        return 1

    backup = ROOT / f"_pre_api_cleanup_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    backup.mkdir()
    for path, content in originals.items():
        destination = backup / path.relative_to(ROOT)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(content, encoding="utf-8")

    temp_files: dict[Path, Path] = {}
    try:
        for path, content in proposed.items():
            temp = path.with_suffix(path.suffix + ".documind_tmp")
            temp.write_text(content, encoding="utf-8")
            temp_files[path] = temp
        for path, temp in temp_files.items():
            temp.replace(path)
    except Exception as exc:
        for path, content in originals.items():
            path.write_text(content, encoding="utf-8")
        for temp in temp_files.values():
            temp.unlink(missing_ok=True)
        print(f"APPLY FAILED — original files restored: {exc}", file=sys.stderr)
        return 1

    # Final syntax validation. If this fails, restore every original file.
    try:
        for path in proposed:
            ast.parse(path.read_text(encoding="utf-8"))
    except Exception as exc:
        for path, content in originals.items():
            path.write_text(content, encoding="utf-8")
        print(f"POSTCHECK FAILED — original files restored: {exc}", file=sys.stderr)
        return 1

    # Report obsolete config constants without deleting them until repo-wide usage is known.
    config = APP / "config.py"
    config_text = config.read_text(encoding="utf-8") if config.exists() else ""
    names = ["GOOGLE_API_KEY", "PINECONE_API_KEY", "PINECONE_INDEX_NAME", "GEMINI_MODEL",
             "GEMINI_INPUT_COST_PER_1M", "GEMINI_OUTPUT_COST_PER_1M", "SUPABASE_URL",
             "SUPABASE_KEY", "SUPABASE_JWT_SECRET", "STORAGE_BUCKET_NAME"]
    py_files = list(APP.rglob("*.py"))
    print("API cleanup applied successfully.")
    print(f"Backup: {backup}")
    print("Changed:")
    for path in proposed:
        print(f"  - {path.relative_to(ROOT)}")
    print("\nCompatibility constants retained pending full-project reference scan:")
    for name in names:
        count = sum(p.read_text(encoding="utf-8", errors="ignore").count(name) for p in py_files if p != config)
        print(f"  {name}: {count} reference(s) outside config.py")
    print("\nNext: activate RagBackend\\venv and run: python -m compileall app")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
