import asyncio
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
