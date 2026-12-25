# DocuMind AI — Local AI-Powered Document Intelligence

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi)
![LangGraph](https://img.shields.io/badge/LangGraph-Agentic_RAG-1C3C3C?style=for-the-badge&logo=langchain)
![Ollama](https://img.shields.io/badge/Ollama-Local_AI-000000?style=for-the-badge)
![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_Storage-5A4FCF?style=for-the-badge)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite)

**Your documents. Your AI. Your machine.**

An AI-powered document intelligence platform that lets you upload documents, ask questions in natural language, and receive context-aware answers backed by document sources — using locally running AI models without depending on paid cloud AI APIs.

[GitHub Repository](https://github.com/Chirag-2199/DocuMind-AI)

</div>

---

## Overview

**DocuMind AI** is a full-stack Retrieval-Augmented Generation (RAG) application designed to make information inside documents searchable and conversational.

Instead of manually searching through lengthy PDFs, Word documents, spreadsheets, or other files, users can upload their documents and interact with their content through an AI-powered chat interface.

The platform uses locally hosted language and embedding models through Ollama, with ChromaDB for vector storage and SQLite for application persistence.

The goal is simple: build a practical document intelligence system that runs locally, keeps infrastructure costs at zero, and gives users control over their data.

## Key Features

- **Document Intelligence:** Process supported document formats and extract content for retrieval.
- **Retrieval-Augmented Generation:** Generate answers using relevant document context rather than relying exclusively on model knowledge.
- **Local AI Inference:** Run language generation and embeddings through Ollama.
- **Semantic Search:** Store document embeddings in a persistent ChromaDB vector database.
- **Context-Aware Conversations:** Use LangGraph to orchestrate query processing and conversation workflows.
- **Source-Grounded Answers:** Connect generated responses with retrieved document context.
- **Persistent Storage:** Use SQLite for application data and local storage for document files.
- **Streaming Responses:** Deliver chat responses through Server-Sent Events (SSE).
- **Full-Stack Interface:** Interact with documents through a modern Next.js application.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| AI Orchestration | LangChain, LangGraph |
| Language Model | Ollama — Qwen 2.5 1.5B |
| Embedding Model | Ollama — nomic-embed-text |
| Vector Database | ChromaDB |
| Application Database | SQLite |
| ORM | SQLAlchemy |
| Communication | REST API, Server-Sent Events |

### Local AI Models

DocuMind AI uses two locally hosted models:

| Model | Purpose |
|---|---|
| `qwen2.5:1.5b` | Natural language understanding and answer generation |
| `nomic-embed-text` | Document and query embeddings |

No Gemini API key, Pinecone account, or paid AI inference service is required.

---

## System Architecture

### High-Level Architecture

```mermaid
flowchart TD
    User[User] --> Frontend[Next.js Frontend]
    Frontend -->|REST / SSE| API[FastAPI Backend]

    API --> Graph[LangGraph RAG Workflow]

    Graph --> Query[Query Processing]
    Query --> Embeddings[Ollama Embeddings]

    Embeddings --> Chroma[(ChromaDB)]

    Chroma --> Retrieval[Relevant Context Retrieval]
    Retrieval --> Context[Context Construction]

    Context --> LLM[Ollama Chat Model]
    LLM --> Answer[Generated Answer]

    API --> SQLite[(SQLite Database)]
    API --> Files[Local Document Storage]

    Answer --> Frontend
    Frontend --> User
```

### RAG Workflow

```mermaid
flowchart TD
    A([User Question]) --> B[Classify Intent]
    B --> C{Document Question?}

    C -->|No| D[Generate Direct Response]
    C -->|Yes| E[Rephrase Query]

    E --> F[Generate Query Embedding]
    F --> G[Retrieve Relevant Chunks]
    G --> H[Rank and Prepare Context]

    H --> I[Generate Answer Using Ollama]
    D --> J[Stream Response]
    I --> J

    J --> K([Return Answer to User])
```

---

## Project Structure

```text
DocuMind-AI/
│
├── RagBackend/
│   ├── app/
│   │   ├── api/                    # FastAPI routes and endpoints
│   │   ├── core/                   # RAG engine and LangGraph workflow
│   │   ├── db/                     # Database configuration and models
│   │   ├── document_processors/    # Document parsing and extraction
│   │   ├── services/               # Embeddings, retrieval and storage
│   │   ├── auth.py                 # Authentication utilities
│   │   ├── config.py               # Application configuration
│   │   ├── middleware.py           # Request middleware
│   │   └── resilience.py           # Error handling and retries
│   │
│   ├── tests/                      # Backend tests
│   ├── main.py                     # FastAPI entry point
│   ├── requirements.txt            # Python dependencies
│   └── README.md
│
├── RagFrontend/
│   ├── app/                        # Next.js App Router
│   ├── components/                 # Reusable React components
│   ├── lib/                        # API clients and utilities
│   ├── public/                     # Static assets
│   ├── package.json
│   └── README.md
│
└── README.md
```

---

## Getting Started

### Prerequisites

Install the following before running the application:

- Python 3.13+
- Node.js 20+
- npm
- Ollama

### 1. Install Ollama and Models

Download Ollama:

https://ollama.com/download

Pull the required models:

```powershell
ollama pull qwen2.5:1.5b
ollama pull nomic-embed-text
```

Start Ollama and verify that it is accessible:

```powershell
ollama list
```

Ollama normally exposes its local API at:

```text
http://127.0.0.1:11434
```

### 2. Backend Setup

Open a terminal in the project directory:

```powershell
cd RagBackend
```

Create a Python virtual environment:

```powershell
python -m venv venv
```

Activate it:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

Configure the backend environment using the provided environment example, if present:

```powershell
Copy-Item .env.example .env
```

Review the configuration and ensure the Ollama URL points to:

```text
http://127.0.0.1:11434
```

Start the backend:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```powershell
cd RagFrontend
```

Install dependencies:

```powershell
npm install
```

Configure frontend environment variables using the provided example, if present. Set the backend API URL to:

```text
http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Open the application:

```text
http://localhost:3000
```

---

## API Overview

The backend exposes REST endpoints for application operations and streaming chat interactions.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend health check |
| POST | `/sessions` | Create a chat session |
| GET | `/sessions` | Retrieve chat sessions |
| POST | `/sessions/{id}/chat` | Send a message and stream the response |
| GET | `/sessions/{id}/messages` | Retrieve conversation history |
| PATCH | `/sessions/{id}` | Update session information |
| DELETE | `/sessions/{id}` | Delete a session |

For the complete endpoint schema, run the backend and visit `/docs`.

---

## Engineering Highlights

### 1. Retrieval-Augmented Generation

DocuMind AI uses a RAG architecture to ground generated responses in information retrieved from uploaded documents.

The workflow separates document ingestion, embedding generation, vector retrieval, context construction, and answer generation.

### 2. Local Embedding Generation

The `nomic-embed-text` model generates vector representations of document chunks and user queries.

Embeddings are generated locally through Ollama rather than an external embedding API.

### 3. Persistent Vector Storage

ChromaDB stores document embeddings locally, allowing semantic retrieval without requiring a hosted vector database.

### 4. Agentic Workflow Orchestration

LangGraph coordinates the backend workflow, including intent classification, query rephrasing, retrieval, and response generation.

### 5. Local Data Persistence

SQLite and local filesystem storage eliminate the need for a separately hosted relational database or cloud document-storage service.

### 6. Streaming AI Responses

The FastAPI backend supports SSE-based communication, allowing the frontend to receive response updates as generation progresses.

---

## Testing

### Backend

```powershell
cd RagBackend
.\venv\Scripts\Activate.ps1

python -m compileall app
python -m py_compile main.py
```

Run the available automated tests:

```powershell
python -m unittest discover -s tests
```

### Frontend

```powershell
cd RagFrontend

npm run build
```

---

## Design Goals

DocuMind AI is built around a few important principles:

- **Local First:** AI inference and application data remain on the local machine.
- **Zero API Costs:** No paid third-party AI inference or hosted vector database is required.
- **Modular Architecture:** Keep document processing, retrieval, orchestration, and presentation separate.
- **Maintainability:** Use clear backend services and reusable frontend components.
- **Privacy:** Avoid sending document contents to external AI providers as part of the local inference workflow.

---

## Project Status

DocuMind AI is under active development.

The local backend, Ollama model integration, SQLite initialization, ChromaDB integration, and frontend/backend chat flow have been brought up successfully.

Document ingestion, indexing, retrieval quality, and end-to-end citation behavior are still being validated.

---

## Author

**Chirag Kumar**

- GitHub: [@Chirag-2199](https://github.com/Chirag-2199)
- Project: [DocuMind AI](https://github.com/Chirag-2199/DocuMind-AI)

---

<div align="center">

**Built with Python, TypeScript, and local AI.**

*DocuMind AI — Making your documents conversational.*

</div>
