from typing import List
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
