import os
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
