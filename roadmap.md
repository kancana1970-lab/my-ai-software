# ဥပမာ (Upama) — Myanmar Language Q&A Chatbot with RAG

## 1. Project Overview

| Property | Value |
|---|---|
| **Name** | ဥပမာ (Upama) |
| **Purpose** | Myanmar-language question answering chatbot using Retrieval-Augmented Generation (RAG) |
| **Target Users** | Myanmar speakers seeking answers from domain-specific knowledge bases |
| **Primary Language** | Burmese (Myanmar script, Unicode) |
| **Secondary Language** | English (bilingual support) |
| **Status** | Planning (Task 1) |

---

## 2. Requirements Analysis

### Functional Requirements
1. **Chat Interface** — Users can ask questions in Burmese (and English) via a web UI.
2. **Document Ingestion** — Admin can upload PDFs, text files, or web URLs to build the knowledge base.
3. **RAG Pipeline** — Retrieve relevant document chunks → augment prompt → generate answer with citations.
4. **Source Attribution** — Show which document(s) and chunk(s) were used for each answer.
5. **Session Management** — Multi-turn conversation history per user session.
6. **Admin Dashboard** — View ingested documents, manage knowledge base, monitor usage.

### Non-Functional Requirements
1. **Myanmar Language Support** — Proper Unicode handling, tokenization, and embedding for Burmese script.
2. **Production-Ready** — Docker containerization, environment variables, health checks, structured logging.
3. **Security** — Input validation, no hardcoded secrets (.env), CORS, rate limiting.
4. **Scalability** — Stateless backend, vector DB for retrieval, horizontal scaling ready.
5. **Observability** — Request tracing, token usage tracking, error reporting.

---

## 3. Proposed Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend** | Next.js 14 (App Router), TypeScript, Tailwind CSS | React-based, SEO-friendly, type-safe, matches existing JS/Node hints in .gitignore |
| **Backend API** | FastAPI (Python 3.11+) | Python is the dominant language for AI/ML; FastAPI is fast, auto-docs (OpenAPI), easy validation |
| **RAG Framework** | LangChain or LlamaIndex | Industry-standard orchestration for retrieval-augmented generation |
| **Vector Database** | pgvector (PostgreSQL) or Milvus | pgvector keeps stack simple (one DB for metadata + vectors); Milvus for larger scale |
| **Embedding Model** | BGE-M3 or multilingual-e5-large | Strong multilingual retrieval performance including Burmese |
| **LLM** | Gemini 1.5 Flash (or Llama-3-8B for self-hosted) | Strong multilingual generation including Burmese |
| **Document Parsing** | PyMuPDF, python-docx, unstructured | PDF/DOCX/Text extraction for ingestion |
| **Myanmar NLP** | pymyanmartools / myanmar-nlp (if available) | Tokenization and text processing for Burmese script |
| **Task Queue** | Celery + Redis (or Dramatiq) | Async document ingestion and embedding jobs |
| **Cache** | Redis | Session cache, frequent query caching |
| **Containerization** | Docker + Docker Compose | Reproducible local dev and production deployment |
| **Environment** | .env (never committed) | Per 01-standards security rule |
| **Testing** | pytest (backend), Jest/Playwright (frontend) | Unit + integration + E2E |
| **CI/CD** | GitHub Actions | Lint, test, build, deploy |

---

## 4. Architecture (High-Level)

```
┌─────────────┐      ┌──────────────────┐      ┌─────────────────┐
│   Frontend  │─────▶│   Backend (FastAPI)│─────▶│   Vector DB     │
│  (Next.js)  │      │  (RAG orchestration)│     │  (pgvector)     │
└─────────────┘      └──────────────────┘      └─────────────────┘
       │                       │                        │
       │                       ▼                        ▼
       │              ┌──────────────────┐    ┌─────────────────┐
       │              │   LLM API        │    │   PostgreSQL    │
       │              │  (GPT-4o/Claude) │    │  (metadata)     │
       │              └──────────────────┘    └─────────────────┘
       │                       │
       ▼                       ▼
┌─────────────┐      ┌──────────────────┐
│   Redis     │      │   Celery Worker  │
│  (cache/q)  │      │  (ingestion jobs)│
└─────────────┘      └──────────────────┘
```

### Data Flow (RAG)
1. **Ingestion**: Document → text extraction → chunking → embedding → store in vector DB + metadata in PostgreSQL.
2. **Query**: User question → embed → vector similarity search → fetch top-k chunks → build context → LLM generates answer with citations → return to frontend.

---

## 5. Project Structure (Monorepo-ish, simple)

```
my-ai-software/
├── .clinerules/              # Coding standards
├── .github/
│   └── workflows/
├── apps/
│   ├── web/                  # Next.js frontend
│   │   ├── src/app/
│   │   ├── src/components/
│   │   ├── package.json
│   │   └── tailwind.config.ts
│   └── api/                  # FastAPI backend
│       ├── app/main.py
│       ├── app/api/
│       ├── app/core/
│       ├── app/rag/
│       ├── app/models/
│       ├── requirements.txt
│       └── Dockerfile
├── services/
│   └── worker/               # Celery ingestion worker
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
└── roadmap.md
```

---

## 6. Development Phases

### Phase 1 — Foundation (Week 1) — COMPLETED
- [x] Scaffold Next.js frontend with TypeScript + Tailwind
- [x] Scaffold FastAPI backend with basic health endpoint
- [x] Docker Compose setup (web, api, postgres+pgvector, redis)
- [x] .env.example with all required variables
- [x] Basic chat UI (send message, receive response)
- [x] **Refactor: Migrate from OpenAI to Google Gemini** (dependencies, embeddings, LLM, config, env vars)

### Phase 2 — RAG Core (Week 2)
- [ ] Document ingestion API (upload PDF/TXT)
- [ ] Text extraction + chunking pipeline
- [ ] Embedding generation (BGE-M3 / multilingual-e5)
- [ ] Vector storage (pgvector) + similarity search
- [ ] RAG query endpoint (retrieve → augment → generate)
- [ ] Source citation in chat responses

### Phase 3 — Myanmar Language Optimization (Week 3)
- [ ] Verify Burmese Unicode handling end-to-end
- [ ] Test embedding quality on Burmese queries
- [ ] Add Myanmar-specific text preprocessing (if needed)
- [ ] Evaluate LLM responses in Burmese

### Phase 4 — Production Hardening (Week 4)
- [ ] Input validation & sanitization
- [ ] Rate limiting
- [ ] Structured logging + health checks
- [ ] Session management (Redis)
- [ ] Admin dashboard (document list, delete)
- [ ] CI/CD pipeline (lint, test, build)
- [ ] E2E tests

---

## 7. Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Poor Burmese tokenization by general embeddings | Use multilingual models tested on Burmese (BGE-M3, e5); consider fine-tuning |
| Limited Burmese LLM fluency | Few-shot prompting with Burmese examples; fallback to English + translate |
| Large PDF ingestion blocking API | Async worker (Celery) with job status polling |
| Vector DB cost at scale | Start with pgvector (self-hosted); migrate to Milvus/Pinecone if needed |
| Copyrighted content in knowledge base | Document source tracking; allow admin removal |

---

## 8. Environment Variables (.env.example)

``` 
# Backend
GOOGLE_API_KEY=your-google-api-key
DATABASE_URL=postgresql+asyncpg://upama:upama@localhost:5432/upama
REDIS_URL=redis://localhost:6379/0

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000

# App
APP_ENV=development
LOG_LEVEL=info

# LLM
LLM_PROVIDER=google
LLM_MODEL=gemini-1.5-flash
LLM_TEMPERATURE=0.3
```

---

## 9. Definition of Done (MVP)

- [ ] User can ask a question in Burmese and receive a grounded answer
- [ ] Answer cites source document(s)
- [ ] Admin can upload a document and it is indexed
- [ ] All services run via `docker-compose up`
- [ ] No secrets committed to git
- [ ] Basic CI pipeline runs lint + tests

---

## 10. Next Steps (Complete)

The Gemini migration is complete. All dependencies have been resolved, the codebase has been refactored, and the foundation is solid.

**Status**: Ready for Phase 2 (RAG Core implementation).

Once Phase 2 is approved, I will:
1. Implement document ingestion API (upload PDF/TXT)
2. Implement text extraction + chunking pipeline
3. Implement embedding generation (Gemini `models/embedding-001`)
4. Implement vector storage (pgvector) + similarity search
5. Implement RAG query endpoint (retrieve → augment → generate)
6. Implement source citation in chat responses