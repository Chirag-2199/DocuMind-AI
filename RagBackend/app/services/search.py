import json
from typing import List
from sqlalchemy import or_
from langchain_core.documents import Document
from app.config import get_logger
logger = get_logger("documind.services.search")
try:
    from app.db.database import SessionLocal
    from app.db.models import DocumentChunk
except Exception:
    SessionLocal = DocumentChunk = None

def reciprocal_rank_fusion(vector_docs: List[Document], keyword_docs: List[Document], k=60):
    scores, docs = {}, {}
    for group in (vector_docs, keyword_docs):
        for rank, doc in enumerate(group, 1):
            key = doc.page_content.strip()
            docs.setdefault(key, doc)
            scores[key] = scores.get(key, 0) + 1 / (k + rank)
    return [docs[key] for key in sorted(scores, key=scores.get, reverse=True)]

def keyword_search(search_query, session_id=None, user_id=None, top_k=10):
    if SessionLocal is None or not search_query.strip():
        return []
    db = SessionLocal()
    try:
        q = db.query(DocumentChunk)
        if session_id: q = q.filter(DocumentChunk.session_id == session_id)
        if user_id: q = q.filter(DocumentChunk.user_id == user_id)
        words = [w.strip(".,!?;:()[]{}").lower() for w in search_query.split()]
        words = [w for w in words if len(w) > 1][:12]
        if words:
            q = q.filter(or_(*[DocumentChunk.content.ilike(f"%{w}%") for w in words]))
        rows = q.limit(top_k * 4).all()
        rows.sort(key=lambda r: sum((r.content or "").lower().count(w) for w in words), reverse=True)
        out = []
        for r in rows[:top_k]:
            meta = {"source": r.title, "title": r.title, "session_id": r.session_id,
                    "user_id": r.user_id, "chunk_index": r.chunk_index, "total_chunks": r.total_chunks}
            try: meta.update(json.loads(r.metadata_json or "{}"))
            except Exception: pass
            out.append(Document(page_content=r.content, metadata=meta))
        return out
    except Exception:
        logger.exception("SQLite keyword search failed")
        return []
    finally:
        db.close()

def store_chunks_in_postgres(docs):
    # Legacy function name retained for existing callers; storage is SQLite.
    if SessionLocal is None or not docs: return
    db = SessionLocal()
    try:
        for doc in docs:
            m = doc.metadata or {}
            db.add(DocumentChunk(session_id=m.get("session_id"), user_id=m.get("user_id"),
                title=m.get("title") or m.get("source") or "Document", content=doc.page_content,
                chunk_index=int(m.get("chunk_index", 0)), total_chunks=int(m.get("total_chunks", 1)),
                metadata_json=json.dumps(m, default=str)))
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("SQLite chunk insert failed")
        raise
    finally: db.close()

def delete_chunks_from_postgres(session_id):
    # Legacy function name retained for existing callers; storage is SQLite.
    if SessionLocal is None: return
    db = SessionLocal()
    try:
        db.query(DocumentChunk).filter(DocumentChunk.session_id == session_id).delete(synchronize_session=False)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("SQLite chunk deletion failed")
        raise
    finally: db.close()
