
from pathlib import Path
import shutil
from datetime import datetime

root = Path.cwd()
backend = root / "RagBackend"
if not (backend / "app").is_dir():
    raise SystemExit("Run from the DocuMind-AI root folder (the folder containing RagBackend).")

stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = backend / f"_pre_local_migration_{stamp}"
targets = ["requirements.txt", "app/config.py", "app/db/database.py",
           "app/services/embeddings.py", "app/services/search.py",
           "app/core/graph_nodes.py", "app/core/rag_engine.py"]
for rel in targets:
    src = backend / rel
    if src.exists():
        dst = backup / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

files = {
"requirements.txt": r'''fastapi
uvicorn[standard]
python-multipart
python-dotenv
sqlalchemy
langchain-core
langchain-ollama
langchain-chroma
langchain-text-splitters
langgraph
chromadb
tenacity
httpx
requests
pypdf
pdfplumber
python-docx
docx2txt
python-pptx
openpyxl
''',
"app/config.py": r'''import logging
import os
from pathlib import Path
from dotenv import load_dotenv
load_dotenv()

LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(level=getattr(logging, LOG_LEVEL, logging.INFO),
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
def get_logger(name):
    return logging.getLogger(name)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
OLLAMA_CHAT_MODEL = os.getenv("OLLAMA_CHAT_MODEL", "qwen2.5:1.5b")
OLLAMA_EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")
CHROMA_PERSIST_DIRECTORY = os.getenv("CHROMA_PERSIST_DIRECTORY", "./local_data/chroma")
DOCUMENT_STORAGE_PATH = os.getenv("DOCUMENT_STORAGE_PATH", "./local_data/documents")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./documind.db")
if DATABASE_URL.startswith("sqlite:///"):
    p = DATABASE_URL.replace("sqlite:///", "", 1)
    if p and p != ":memory:":
        Path(p).parent.mkdir(parents=True, exist_ok=True)
ALLOWED_ORIGINS = [x.strip() for x in os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",") if x.strip()]
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
RATE_LIMIT_RPM = int(os.getenv("RATE_LIMIT_RPM", "45"))

# Inert compatibility values; API cleanup follows in batch two.
GOOGLE_API_KEY = PINECONE_API_KEY = None
PINECONE_INDEX_NAME = "documind-local"
GEMINI_MODEL = OLLAMA_CHAT_MODEL
GEMINI_INPUT_COST_PER_1M = GEMINI_OUTPUT_COST_PER_1M = 0.0
SUPABASE_URL = SUPABASE_KEY = ""
SUPABASE_JWT_SECRET = None
STORAGE_BUCKET_NAME = "local-documents"
''',
"app/db/database.py": r'''from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import DATABASE_URL

if not DATABASE_URL.startswith("sqlite:///"):
    raise ValueError("Local DocuMind requires SQLite: DATABASE_URL=sqlite:///./documind.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
''',
"app/services/embeddings.py": r'''from typing import List
from langchain_core.embeddings import Embeddings
from langchain_ollama import OllamaEmbeddings
from app.config import OLLAMA_BASE_URL, OLLAMA_EMBED_MODEL, get_logger

logger = get_logger("documind.services.embeddings")

class LocalEmbeddings(Embeddings):
    def __init__(self, model=OLLAMA_EMBED_MODEL, base_url=OLLAMA_BASE_URL):
        self.model = model
        self.client = OllamaEmbeddings(model=model, base_url=base_url)
        logger.info("Using Ollama embedding model: %s", model)

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return self.client.embed_documents(texts)

    def embed_query(self, text: str) -> List[float]:
        return self.client.embed_query(text)
''',
"app/services/search.py": r'''import json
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
''',
"app/core/graph_nodes.py": r'''import os
import time
from langchain_core.documents import Document
from langchain_core.messages import HumanMessage, AIMessage
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from app.config import get_logger
from app.services.search import reciprocal_rank_fusion, keyword_search
logger = get_logger("documind.core.graph_nodes")

def _txt(value):
    if isinstance(value, list):
        return "".join(str(x.get("text", "")) if isinstance(x, dict) else str(x) for x in value)
    return str(value or "")

def create_node_classify_intent(engine):
    def node(s):
        q = s["question"].strip().lower()
        greetings = {"hi", "hello", "hey", "thanks", "thank you", "bye", "good morning", "good evening", "who are you", "what can you do"}
        return {"intent": "chitchat" if q in greetings else "needs_retrieval"}
    return node

def create_node_generate_direct_answer(engine):
    def node(s):
        p = ChatPromptTemplate.from_messages([("system", "You are DocuMind, a helpful local AI assistant. Reply warmly and concisely to greetings."), MessagesPlaceholder("chat_history"), ("user", "{question}")])
        messages = p.invoke({"question": s["question"], "chat_history": s.get("chat_history", [])})
        start = time.time()
        answer = "".join(_txt(c.content) for c in engine._llm_stream(messages))
        history = list(s.get("chat_history", [])) + [HumanMessage(content=s["question"]), AIMessage(content=answer)]
        return {"answer": answer, "sources": [], "metrics": {"time": round(time.time()-start, 2), "cost": 0}, "chat_history": history}
    return node

def create_node_rephrase_query(engine):
    def node(s):
        history = s.get("chat_history", [])
        if not history: return {"search_query": s["question"]}
        history_text = "\\n".join(f"{m.type}: {m.content}" for m in history[-6:])
        return {"search_query": engine._rephrase_query(history_text, s["question"])}
    return node

def create_node_retrieve(engine):
    def node(s):
        query = s.get("search_query") or s["question"]
        filters = {k: s[k] for k in ("session_id", "user_id") if s.get(k)}
        try: vectors = engine._similarity_search(query, filters)
        except Exception:
            logger.exception("Chroma retrieval failed")
            vectors = []
        keywords = keyword_search(query, s.get("session_id"), s.get("user_id"))
        return {"retrieved_docs": reciprocal_rank_fusion(vectors, keywords)[:12]}
    return node

def create_node_rerank(engine):
    def node(s):
        docs = s.get("retrieved_docs", [])[:8]
        context, sources = [], []
        for i, doc in enumerate(docs, 1):
            context.append(f"Source [{i}]:\\n{doc.page_content}")
            meta = dict(doc.metadata or {})
            sources.append({"id": i, "title": os.path.basename(str(meta.get("title") or meta.get("source") or "Document")), "content": doc.page_content, "metadata": meta})
        return {"reranked_docs": docs, "context_text": "\\n\\n".join(context), "sources": sources}
    return node

def create_node_grade_retrieval(engine):
    def node(s):
        found = bool(s.get("context_text", "").strip())
        return {"relevance_verdict": "relevant" if found else "not_relevant",
                "rewritten_query": (s.get("search_query") or s["question"]) + " key details summary"}
    return node

def create_node_rewrite_query(engine):
    def node(s):
        return {"retry_count": s.get("retry_count", 0)+1, "search_query": s.get("rewritten_query") or s["question"]}
    return node

def create_node_check_ambiguity(engine):
    def node(s):
        q = s["question"].lower()
        phrases = ("that one", "this one", "the other one", "what about that", "which one", "explain that part")
        flag = len(q.split()) <= 5 and any(p in q for p in phrases) and not s.get("chat_history")
        return {"is_ambiguous": flag, "needs_clarification": flag}
    return node

def create_node_generate_clarifying_question(engine):
    def node(s):
        p = ChatPromptTemplate.from_messages([("system", "You are DocuMind. Ask one concise clarifying question about the user's document request."), MessagesPlaceholder("chat_history"), ("user", "{question}")])
        messages = p.invoke({"question": s["question"], "chat_history": s.get("chat_history", [])})
        start = time.time()
        answer = _txt(engine._llm_generate(messages).content)
        history = list(s.get("chat_history", [])) + [HumanMessage(content=s["question"]), AIMessage(content=answer)]
        return {"answer": answer, "sources": [], "metrics": {"time": round(time.time()-start, 2), "cost": 0}, "needs_clarification": True, "chat_history": history}
    return node

def create_node_generate_answer(engine):
    def node(s):
        messages = engine.prompt.invoke({"question": s["question"], "context": s.get("context_text", ""), "chat_history": s.get("chat_history", [])})
        start = time.time()
        answer = "".join(_txt(c.content) for c in engine._llm_stream(messages))
        history = list(s.get("chat_history", [])) + [HumanMessage(content=s["question"]), AIMessage(content=answer)]
        return {"answer": answer, "sources": s.get("sources", []), "context_text": s.get("context_text", ""),
                "metrics": {"time": round(time.time()-start, 2), "cost": 0, "low_confidence": not bool(s.get("context_text"))}, "chat_history": history}
    return node

def route_intent(s): return "generate_direct_answer" if s.get("intent") == "chitchat" else "rephrase_query"
def route_retrieval_quality(s): return "rewrite_query" if s.get("relevance_verdict") == "not_relevant" and s.get("retry_count", 0) < 1 else "check_ambiguity"
def route_ambiguity(s): return "generate_clarifying_question" if s.get("is_ambiguous") else "generate_answer"
''',
"app/core/rag_engine.py": r'''import asyncio
import json
import os
import time
from typing import List, Optional
from langchain_chroma import Chroma
from langchain_ollama import ChatOllama
from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langgraph.checkpoint.memory import MemorySaver
from app.config import OLLAMA_BASE_URL, OLLAMA_CHAT_MODEL, CHROMA_PERSIST_DIRECTORY, get_logger
from app.services.embeddings import LocalEmbeddings
from app.services.search import store_chunks_in_postgres, delete_chunks_from_postgres
from app.core.query_cache import QueryCache
from app.core.graph import build_rag_graph
from app.document_processors import (extract_pdf_pages_with_tables, extract_docx_with_structure,
    extract_pptx_slides, extract_xlsx_sheets, extract_csv_data)
from app.db.database import SessionLocal
from app.db.models import DocumentChunk
logger = get_logger("documind.rag_engine")

class RAGEngine:
    def __init__(self):
        os.makedirs(CHROMA_PERSIST_DIRECTORY, exist_ok=True)
        self.embeddings = LocalEmbeddings()
        self.vectorstore = Chroma(collection_name="documind_documents", embedding_function=self.embeddings, persist_directory=CHROMA_PERSIST_DIRECTORY)
        self.llm = ChatOllama(model=OLLAMA_CHAT_MODEL, base_url=OLLAMA_BASE_URL, temperature=0.1)
        self.current_llm = None
        self.ranker = None
        self.query_cache = QueryCache()
        self.checkpointer = MemorySaver()
        self.rephrase_prompt = ChatPromptTemplate.from_messages([("system", "Rewrite this follow-up as a standalone document search query. Return only the query. History: {chat_history}"), ("user", "{question}")])
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are DocuMind, a careful document assistant. Answer using only the supplied document context. Never invent facts. If the answer is absent, say the uploaded document does not contain it. Cite passages as [1], [2] matching source numbers.\\n\\nContext:\\n{context}"),
            MessagesPlaceholder("chat_history"), ("user", "{question}")])
        self.graph = build_rag_graph(self).compile(checkpointer=self.checkpointer)
        logger.info("Local RAG initialized: Ollama + ChromaDB + SQLite")

    def get_llm(self, api_key=None, model_name=None): return self.llm
    def get_active_llm(self): return self.current_llm or self.llm
    def _rephrase_query(self, history_str, question):
        try: return str((self.rephrase_prompt | self.get_active_llm()).invoke({"chat_history": history_str, "question": question}).content).strip()
        except Exception:
            logger.exception("Query rewrite failed")
            return question
    def _similarity_search(self, query, filters):
        clauses = [{k: {"$eq": v}} for k, v in filters.items() if v is not None]
        where = clauses[0] if len(clauses) == 1 else ({"$and": clauses} if clauses else None)
        return self.vectorstore.similarity_search(query, k=15, filter=where)
    def _llm_generate(self, messages, llm=None): return (llm or self.get_active_llm()).invoke(messages)
    def _llm_stream(self, messages, llm=None): return (llm or self.get_active_llm()).stream(messages)
    def _add_documents(self, docs):
        cleaned = []
        for d in docs:
            meta = {}
            for k, v in (d.metadata or {}).items():
                if v is None: continue
                meta[k] = v if isinstance(v, (str, int, float, bool)) else json.dumps(v, default=str)
            cleaned.append(Document(page_content=d.page_content, metadata=meta))
        if cleaned: self.vectorstore.add_documents(cleaned)
    def _delete_index_vectors(self, session_id):
        self.vectorstore.delete(where={"session_id": {"$eq": session_id}})
    def delete_vectors(self, session_id):
        try:
            self._delete_index_vectors(session_id)
            delete_chunks_from_postgres(session_id)
            self.query_cache.invalidate_session(session_id)
            return True
        except Exception:
            logger.exception("Session vector cleanup failed")
            return False
    def delete_file_chunks(self, session_id, filename, user_id=None):
        if not session_id or not filename: return
        db = SessionLocal()
        try:
            q = db.query(DocumentChunk).filter(DocumentChunk.session_id == session_id, DocumentChunk.title == filename)
            if user_id: q = q.filter(DocumentChunk.user_id == user_id)
            q.delete(synchronize_session=False); db.commit()
        except Exception:
            db.rollback(); raise
        finally: db.close()
        clauses = [{"session_id": {"$eq": session_id}}, {"title": {"$eq": filename}}]
        if user_id: clauses.append({"user_id": {"$eq": user_id}})
        try: self.vectorstore.delete(where={"$and": clauses})
        except Exception: logger.exception("Chroma file cleanup failed")
        self.query_cache.invalidate_session(session_id)
    def _state(self, question, session_id=None, user_id=None, history=None):
        return {"question": question, "search_query": question, "session_id": session_id, "user_id": user_id,
            "chat_history": history or [], "intent": "needs_retrieval", "retrieved_docs": [], "reranked_docs": [],
            "context_text": "", "sources": [], "answer": "", "metrics": {}, "retry_count": 0,
            "relevance_verdict": "relevant", "rewritten_query": None, "low_confidence": False,
            "is_ambiguous": False, "needs_clarification": False}
    def chat(self, question, session_id=None, user_id=None, chat_history=None):
        cfg = {"configurable": {"thread_id": session_id or "default_thread"}}
        result = self.graph.invoke(self._state(question, session_id, user_id, chat_history), config=cfg)
        return {"answer": result.get("answer", ""), "sources": result.get("sources", []), "metrics": result.get("metrics", {})}
    async def chat_stream_graph(self, question, session_id=None, user_id=None, chat_history=None, user_api_key=None, user_model_name=None):
        cached = self.query_cache.get(session_id, user_id, question)
        if cached:
            answer = cached.get("answer", "")
            for i in range(0, len(answer), 32):
                yield {"type": "token", "content": answer[i:i+32]}
                await asyncio.sleep(0)
            yield {"type": "done", "answer": answer, "sources": cached.get("sources", []), "metrics": {**cached.get("metrics", {}), "cached": True}, "needs_clarification": cached.get("needs_clarification", False)}
            return
        cfg = {"configurable": {"thread_id": session_id or "default_thread"}}
        history = chat_history or []
        if not chat_history:
            try:
                old = self.graph.get_state(cfg)
                history = old.values.get("chat_history", []) if old and old.values else []
            except Exception: pass
        state = self._state(question, session_id, user_id, history)
        labels = {"classify_intent":"Analyzing query intent...", "rephrase_query":"Preparing document search...",
            "retrieve":"Searching local knowledge base...", "rerank":"Selecting relevant passages...",
            "generate_answer":"Generating answer with local model...", "generate_direct_answer":"Generating response...",
            "generate_clarifying_question":"Clarifying the request..."}
        answer, sources, metrics, clarify = "", [], {}, False
        started = time.time()
        async for event in self.graph.astream_events(state, config=cfg, version="v2"):
            kind, name = event.get("event"), event.get("name", "")
            if kind == "on_chain_start" and name in labels:
                yield {"type":"status", "step":name, "label":labels[name]}
            elif kind == "on_chat_model_stream":
                node = event.get("metadata", {}).get("langgraph_node")
                if node not in {"generate_answer", "generate_direct_answer", "generate_clarifying_question"}: continue
                chunk = event.get("data", {}).get("chunk")
                content = getattr(chunk, "content", "")
                if isinstance(content, list): content = "".join(str(x.get("text","")) if isinstance(x,dict) else str(x) for x in content)
                if content:
                    answer += str(content)
                    yield {"type":"token", "content":str(content)}
            elif kind == "on_chain_end":
                out = event.get("data", {}).get("output")
                if isinstance(out, dict):
                    if out.get("sources"): sources = out["sources"]
                    if out.get("metrics"): metrics = out["metrics"]
                    if "needs_clarification" in out: clarify = out["needs_clarification"]
                    if name == "LangGraph": answer = out.get("answer", answer) or answer
        metrics = dict(metrics or {})
        metrics.setdefault("time", round(time.time()-started, 2))
        metrics.setdefault("cost", 0)
        metrics.setdefault("prompt_tokens", max(1, len(question)//4))
        metrics.setdefault("completion_tokens", max(1, len(answer)//4))
        metrics.setdefault("total_tokens", metrics["prompt_tokens"] + metrics["completion_tokens"])
        payload = {"type":"done", "answer":answer, "sources":sources, "metrics":metrics, "needs_clarification":clarify}
        if answer and not clarify: self.query_cache.set(session_id, user_id, question, payload)
        yield payload
    def chat_stream(self, question, session_id=None, chat_history=None):
        raise NotImplementedError("Use chat_stream_graph.")
    def _index(self, docs, title, session_id=None, user_id=None):
        splitter = RecursiveCharacterTextSplitter(chunk_size=1800, chunk_overlap=300,
            separators=["\\n# ","\\n## ","\\n### ","\\n\\n","\\n",". ","? ","! "," ",""])
        chunks = splitter.split_documents(docs)
        for i, d in enumerate(chunks):
            d.metadata.update({"title":title, "source":title, "chunk_index":i, "total_chunks":len(chunks)})
            if session_id: d.metadata["session_id"] = session_id
            if user_id: d.metadata["user_id"] = user_id
        if chunks:
            self._add_documents(chunks)
            store_chunks_in_postgres(chunks)
        return len(chunks)
    def ingest_text(self, text, title, session_id=None, user_id=None):
        if not text or not text.strip(): return 0
        return self._index([Document(page_content=text, metadata={"source":title,"title":title})], title, session_id, user_id)
    def process_file(self, file_content, filename, session_id=None, user_id=None):
        name = filename.lower()
        if name.endswith(".pdf"): docs = extract_pdf_pages_with_tables(file_content, filename)
        elif name.endswith(".docx"): docs = extract_docx_with_structure(file_content, filename)
        elif name.endswith(".pptx"): docs = extract_pptx_slides(file_content, filename)
        elif name.endswith(".xlsx"): docs = extract_xlsx_sheets(file_content, filename)
        elif name.endswith(".csv"): docs = extract_csv_data(file_content, filename)
        elif name.endswith(".txt"): docs = [Document(page_content=file_content.decode("utf-8",errors="replace"), metadata={"source":filename,"title":filename})]
        else: raise ValueError(f"Unsupported file type: {filename}")
        if session_id: self.delete_file_chunks(session_id, filename, user_id)
        return self._index(docs, filename, session_id, user_id)
    def evaluate_session(self, session_id, custom_questions=None, user_id=None, user_api_key=None, user_model_name=None):
        questions = custom_questions or ["What are the main topics and key insights?", "What features, components, or metrics are discussed?", "Summarize the main conclusions."]
        judge = ChatPromptTemplate.from_messages([("system", "Score relevance, accuracy, completeness and overall from 0-100. Return JSON only with keys relevance_score, accuracy_score, completeness_score, overall_score, feedback."),
            ("user", "Question: {question}\\nAnswer: {answer}\\nContext: {context}")])
        results = []
        for q in questions:
            out = self.chat(q, session_id=session_id, user_id=user_id)
            ctx = "\\n".join(x.get("content","") for x in out.get("sources",[]))
            raw = self._llm_generate(judge.invoke({"question":q,"answer":out.get("answer",""),"context":ctx or "No context"})).content
            try: data = json.loads(str(raw).replace("```json","").replace("```","").strip())
            except Exception: data = {"relevance_score":0,"accuracy_score":0,"completeness_score":0,"overall_score":0,"feedback":"Invalid evaluator response."}
            results.append({"question":q,"rag_answer":out.get("answer",""),"relevance_score":float(data.get("relevance_score",0)),
                "accuracy_score":float(data.get("accuracy_score",0)),"completeness_score":float(data.get("completeness_score",0)),
                "overall_score":float(data.get("overall_score",0)),"feedback":str(data.get("feedback","")),"metrics":out.get("metrics",{})})
        return results
''',
}

for rel, content in files.items():
    target = backend / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8", newline="\n")

print("Core local migration files installed.")
print(f"Original files backed up to: {backup}")
print("API cleanup is a separate second batch; do not start the backend yet.")
