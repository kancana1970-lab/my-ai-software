from fastapi.concurrency import run_in_threadpool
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
        # 1. RAG Chain ကို ယူမယ်
        rag_chain = await run_in_threadpool(get_rag_chain, request.collection_name)
        
        # 2. မေးခွန်းမေးမယ် (LangChain အသစ်မှာ "input" ကို သုံးပါတယ်)
        result = await run_in_threadpool(rag_chain.invoke, {"input": request.message})
        
        # 3. အဖြေနဲ့ Source ကို ယူမယ်
        answer = result.get("answer", "အဖြေ မတွေ့ပါဘူး")
        
        source_docs = result.get("context", [])
        sources = [doc.metadata.get("source", "unknown") for doc in source_docs]
        
        return ChatResponse(answer=answer, sources=list(set(sources)))
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))