from langchain_community.vectorstores import PGVector
from app.core.config import settings
from app.rag.embeddings import get_embeddings


def get_vector_store(collection_name: str = "upama_documents"):
    connection_string = settings.DATABASE_URL
    embeddings = get_embeddings()
    return PGVector(
        collection_name=collection_name,
        connection_string=connection_string,
        embedding_function=embeddings,
    )