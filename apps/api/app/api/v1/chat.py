from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.rag.pipeline import get_rag_chain
from fastapi.concurrency import run_in_threadpool
import json

router = APIRouter()

class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"
    collection_name: str = "upama_documents"

@router.post("")
async def chat(request: ChatRequest):
    try:
        rag_chain = await run_in_threadpool(get_rag_chain, request.collection_name)

        async def event_generator():
            try:
                # LangChain ရဲ့ astream ကို သုံးပြီး တစ်လုံးချင်း ပို့မယ်
                async for chunk in rag_chain.astream({"input": request.message}):
                    if "answer" in chunk and chunk["answer"]:
                        text = chunk["answer"]
                        # SSE Format (Server-Sent Events)
                        yield f"data: {json.dumps({'text': text})}\n\n"
                yield "data: [DONE]\n\n"
            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

        return StreamingResponse(event_generator(), media_type="text/event-stream")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
