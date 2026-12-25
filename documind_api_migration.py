from pathlib import Path
from datetime import datetime
import shutil, sys
root=Path.cwd(); backend=root/'RagBackend'; app=backend/'app'; api=app/'api'
if not backend.is_dir():
    print('Run this script from the DocuMind-AI project root (the folder containing RagBackend).'); sys.exit(1)
files=[app/'auth.py',api/'chat.py',api/'deps.py',api/'documents.py',api/'evaluations.py',api/'sessions.py',api/'router.py',app/'config.py',app/'db'/'models.py',backend/'main.py']
if any(not p.is_file() for p in files):
    print('Required backend files missing; no changes made.'); sys.exit(1)
backup=root/('_pre_api_migration_'+datetime.now().strftime('%Y%m%d_%H%M%S')); backup.mkdir()
for p in files:
    d=backup/p.relative_to(root); d.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(p,d)
def read(p): return p.read_text(encoding='utf-8')
def write(p,s): p.write_text(s,encoding='utf-8',newline='\n')
def once(s,a,b,label):
    n=s.count(a)
    if n!=1: raise RuntimeError(f'{label}: expected one match, found {n}')
    return s.replace(a,b,1)
try:
    write(app/'auth.py', '"""Local guest-mode auth; this build has no remote accounts."""\nfrom typing import Optional\ndef get_current_user_id() -> Optional[str]:\n    return None\n')

    p=api/'chat.py'; s=read(p)
    s=s.replace('from fastapi import APIRouter, HTTPException, Depends, Header','from fastapi import APIRouter, HTTPException, Depends')
    s=s.replace('logger = get_logger("askdoc.api.chat")','logger = get_logger("documind.api.chat")')
    s=once(s,'    x_gemini_api_key: Optional[str] = Header(None, alias="X-Gemini-API-Key"),\n    x_gemini_model: Optional[str] = Header(None, alias="X-Gemini-Model"),\n','', 'chat Gemini headers')
    s=once(s,'    # Resolve effective Gemini API Key and Model\n    effective_api_key = (request.api_key or x_gemini_api_key or "").strip()\n    effective_model = (request.model_name or x_gemini_model or "").strip()\n\n','', 'chat Gemini resolution')
    s=once(s,'    # Free tier limit check: if no custom Gemini API Key, allow max 2 assistant messages in this session\n    if not effective_api_key:\n        assistant_count = db.query(ChatMessage).filter(\n            ChatMessage.session_id == session_id,\n            ChatMessage.role == "assistant"\n        ).count()\n        if assistant_count >= 2:\n            raise HTTPException(\n                status_code=402,\n                detail="Free trial limit reached (2 messages). Please configure your own Gemini API Key in Settings to continue."\n            )\n\n','', 'chat message quota')
    s=s.replace("with model '{effective_model or 'default'}'",'with local model')
    s=once(s,'                user_id=user_id,\n                user_api_key=effective_api_key,\n                user_model_name=effective_model\n','                user_id=user_id\n','chat local model call')
    s=once(s,'    x_gemini_api_key: Optional[str] = Header(None, alias="X-Gemini-API-Key"),\n    x_gemini_model: Optional[str] = Header(None, alias="X-Gemini-Model"),\n','', 'regenerate Gemini headers')
    s=once(s,'    effective_api_key = ((request.api_key if request else None) or x_gemini_api_key or "").strip()\n    effective_model = ((request.model_name if request else None) or x_gemini_model or "").strip()\n\n','', 'regenerate Gemini key resolution')
    s=once(s,'        ChatRequest(question=last_user_msg.content, api_key=effective_api_key, model_name=effective_model), \n        x_gemini_api_key=x_gemini_api_key,\n        x_gemini_model=x_gemini_model,\n','        ChatRequest(question=last_user_msg.content),\n','regenerate local call')
    s=s.replace('# AskDoc Chat Export:','# DocuMind Chat Export:').replace('### 🤖 AskDoc Assistant','### 🤖 DocuMind Assistant')
    write(p,s)

    p=api/'deps.py'; s=read(p).replace('logger = get_logger("askdoc.api.deps")','logger = get_logger("documind.api.deps")')
    s=once(s,'    file_url = None\n    if s.file_path:\n        file_url = storage_manager.get_signed_url(s.file_path)\n','    file_url = f"/sessions/{s.id}/document/download" if s.file_path else None\n','local session file URL'); write(p,s)

    p=api/'documents.py'; s=read(p)
    s=s.replace('from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Header','from fastapi import APIRouter, HTTPException, Depends, UploadFile, File')
    s=s.replace('from sqlalchemy.orm import Session','from sqlalchemy.orm import Session\nfrom pathlib import Path\nfrom fastapi.responses import FileResponse')
    s=s.replace('logger = get_logger("askdoc.api.documents")','logger = get_logger("documind.api.documents")')
    s=once(s,'    signed_url = storage_manager.get_signed_url(session.file_path, expires_in=7200)\n','', 'signed document URL')
    s=s.replace('"download_url": signed_url,','"download_url": f"/sessions/{session_id}/document/download",')
    route='''@router.get("/sessions/{session_id}/document/download")
async def download_session_document(session_id: str, user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    query = db.query(ChatSession).filter(ChatSession.id == session_id)
    if user_id:
        query = query.filter(ChatSession.user_id == user_id)
    session = query.first()
    if not session or not session.file_path:
        raise HTTPException(status_code=404, detail="Document not found")
    local_path = Path(storage_manager.get_local_path(session.file_path))
    if not local_path.is_file():
        raise HTTPException(status_code=404, detail="Document file is missing from local storage")
    return FileResponse(path=str(local_path), filename=session.file_name or local_path.name, media_type=session.file_type or "application/octet-stream")


'''
    s=once(s,'@router.post("/sessions/{session_id}/ingest_text")',route+'@router.post("/sessions/{session_id}/ingest_text")','download route insert')
    s=once(s,'    x_gemini_api_key: Optional[str] = Header(None, alias="X-Gemini-API-Key"),\n','', 'ingest Gemini header')
    s=once(s,'    # Free tier limit: without custom Gemini API key, max 1 document allowed\n    if not (x_gemini_api_key or "").strip() and session.file_name:\n        raise HTTPException(\n            status_code=402,\n            detail="Free demo allows 1 document. Please configure your own Gemini API Key in Settings for unlimited documents."\n        )\n        \n','', 'ingest quota')
    s=once(s,'    x_gemini_api_key: Optional[str] = Header(None, alias="X-Gemini-API-Key"),\n','', 'upload Gemini header')
    s=once(s,'    # Free tier limit: without custom Gemini API key, max 1 document allowed\n    if not (x_gemini_api_key or "").strip() and session.file_name:\n        raise HTTPException(\n            status_code=402,\n            detail="Free demo allows 1 document. Please configure your own Gemini API Key in Settings to upload unlimited documents."\n        )\n\n','', 'upload quota')
    s=s.replace('Upload raw binary to Supabase Storage','Save raw file to local storage').replace('Persist document metadata in Postgres session record','Persist document metadata in SQLite')
    s=once(s,'        doc_url = storage_info.get("storage_url") or storage_manager.get_signed_url(session.file_path)\n','        doc_url = f"/sessions/{session_id}/document/download"\n','local file URL')
    s=s.replace('Stored in Supabase Storage and indexed','Stored locally and indexed')
    write(p,s)

    p=api/'evaluations.py'; s=read(p)
    s=s.replace('from fastapi import APIRouter, HTTPException, Depends, Header','from fastapi import APIRouter, HTTPException, Depends')
    s=s.replace('logger = get_logger("askdoc.api.evaluations")','logger = get_logger("documind.api.evaluations")')
    s=once(s,'    x_gemini_api_key: Optional[str] = Header(None, alias="X-Gemini-API-Key"),\n    x_gemini_model: Optional[str] = Header(None, alias="X-Gemini-Model"),\n','', 'evaluation Gemini headers')
    s=once(s,'            session_id, \n            user_id=user_id,\n            user_api_key=x_gemini_api_key,\n            user_model_name=x_gemini_model\n','            session_id,\n            user_id=user_id\n','local evaluation call'); write(p,s)

    p=api/'sessions.py'; s=read(p)
    s=s.replace('from fastapi import APIRouter, HTTPException, Depends, Header','from fastapi import APIRouter, HTTPException, Depends')
    s=s.replace('logger = get_logger("askdoc.api.sessions")','logger = get_logger("documind.api.sessions")')
    s=once(s,'    x_gemini_api_key: Optional[str] = Header(None, alias="X-Gemini-API-Key"), \n','', 'session Gemini header')
    s=once(s,'    # Free tier limit: without custom Gemini API key, max 1 session allowed\n    if not (x_gemini_api_key or "").strip() and user_id:\n        existing_count = db.query(ChatSession).filter(ChatSession.user_id == user_id).count()\n        if existing_count >= 1:\n            raise HTTPException(\n                status_code=402,\n                detail="Free demo allows 1 chat session. Please configure your own Gemini API Key in Settings for unlimited sessions."\n            )\n\n','', 'session quota')
    for a,b in [('Pinecone','local vector store'),('Supabase Storage','local document storage'),('PostgreSQL','SQLite')]: s=s.replace(a,b)
    write(p,s)

    write(api/'router.py','''"""FastAPI application factory for local DocuMind AI."""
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
def init_db():
    if engine is None: return
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "messages" in inspector.get_table_names():
        cols = {c["name"] for c in inspector.get_columns("messages")}
        if "metrics" not in cols:
            with engine.begin() as conn: conn.execute(text("ALTER TABLE messages ADD COLUMN metrics TEXT"))
def create_app():
    try: init_db()
    except Exception as exc: logger.exception("Database initialization warning: %s", exc)
    app = FastAPI(title="DocuMind AI API", version="1.0.0")
    @app.get("/")
    async def root(): return {"message": "DocuMind AI local API is running"}
    @app.get("/health")
    async def health_check(): return {"status": "ok", "mode": "local", "database": "sqlite"}
    app.include_router(sessions_router); app.include_router(chat_router)
    app.include_router(documents_router); app.include_router(evaluations_router)
    return CORSMiddleware(app, allow_origins=ALLOWED_ORIGINS, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
''')

    p=app/'config.py'; s=read(p)
    s=s.replace('''# Inert compatibility values; API cleanup follows in batch two.
GOOGLE_API_KEY = PINECONE_API_KEY = None
PINECONE_INDEX_NAME = "documind-local"
GEMINI_MODEL = OLLAMA_CHAT_MODEL
GEMINI_INPUT_COST_PER_1M = GEMINI_OUTPUT_COST_PER_1M = 0.0
SUPABASE_URL = SUPABASE_KEY = ""
SUPABASE_JWT_SECRET = None
STORAGE_BUCKET_NAME = "local-documents"
''','')
    write(p,s)
    p=app/'db'/'models.py'; s=read(p).replace('SQLAlchemy ORM models for the AskDoc application.','SQLAlchemy ORM models for the local DocuMind AI application.').replace('# Supabase Storage path:','# Local document storage path:'); write(p,s)
    write(backend/'main.py','''"""Uvicorn entry point for local DocuMind AI."""
from app.api.router import create_app
app = create_app()
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
''')
except Exception as exc:
    print(f'MIGRATION STOPPED: {exc}')
    print(f'Backup is available at: {backup}')
    print('Some files may already have been changed. Restore the backup before retrying.')
    sys.exit(1)
print('API migration completed.')
print(f'Backup: {backup}')
print('Next: cd .\\RagBackend; .\\venv\\Scripts\\Activate.ps1; python -m compileall app')
print('Then: python -c "from app.api.router import create_app; print(\'API imports OK\')"')
