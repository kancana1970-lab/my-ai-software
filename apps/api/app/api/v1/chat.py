from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.rag.pipeline import get_rag_chain

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"
    collection_name: str = "upama_documents"


class ChatResponse(BaseModel):
    answer: str
    sources: list[str] = []


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        rag_chain = get_rag_chain(request.collection_name)
        result = rag_chain.invoke({"query": request.message})
        answer = result.get("result", "")
        source_docs = result.get("source_documents", [])
        sources = [doc.metadata.get("source", "unknown") for doc in source_docs]
        return ChatResponse(answer=answer, sources=list(set(sources)))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))