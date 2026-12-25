import logging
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
