from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from app.rag.pipeline import split_text, get_vector_store

router = APIRouter()


class DocumentIngestResponse(BaseModel):
    message: str
    chunks_indexed: int


@router.post("/ingest", response_model=DocumentIngestResponse)
async def ingest_document(file: UploadFile = File(...), collection_name: str = "upama_documents"):
    try:
        content = await file.read()
        text = content.decode("utf-8", errors="ignore")
        chunks = split_text(text)
        vector_store = get_vector_store(collection_name)
        vector_store.add_texts(chunks)
        return DocumentIngestResponse(
            message="Document ingested successfully",
            chunks_indexed=len(chunks),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class DocumentListResponse(BaseModel):
    documents: list[str]


@router.get("", response_model=DocumentListResponse)
async def list_documents(collection_name: str = "upama_documents"):
    # Placeholder - would query vector store for distinct sources
    return DocumentListResponse(documents=[])