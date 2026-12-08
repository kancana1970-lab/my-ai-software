from celery import Celery
from app.core.config import settings
from app.rag.pipeline import split_text
from app.rag.vector_store import get_vector_store

celery_app = Celery(
    "worker",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)


@celery_app.task(name="ingest_document")
def ingest_document(text: str, collection_name: str = "upama_documents"):
    """Async task to ingest a document into the vector store."""
    chunks = split_text(text)
    vector_store = get_vector_store(collection_name)
    vector_store.add_texts(chunks)
    return {"chunks_indexed": len(chunks)}