import asyncio
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.rag.pipeline import get_rag_chain
from fastapi.concurrency import run_in_threadpool
import json
import traceback

from langchain_community.tools import DuckDuckGoSearchRun
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from app.core.config import settings

router = APIRouter()

class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"
    collection_name: str = "upama_documents"
    use_think: bool = False
    use_search: bool = False

@router.post("/")
async def chat(request: ChatRequest):
    try:
        # ၁။ Search (Web ရှာခြင်း) လုပ်မယ့်အပိုင်း
        if request.use_search:
            search = DuckDuckGoSearchRun()
            try:
               search_results = await asyncio.wait_for(
    run_in_threadpool(search.run, request.message),
    timeout=8.0
)

            except Exception as e:
                print("Search Error:", e)
                search_results = "Search failed. Please answer based on general knowledge."
            
            llm = ChatGoogleGenerativeAI(
                model="gemini-3.5-flash-lite",
                google_api_key=settings.GOOGLE_API_KEY,
                temperature=0.3,
            )
            
            prompt = ChatPromptTemplate.from_messages([
                ("system", "You are a helpful assistant. Use the following web search results to answer the question. Answer in Burmese.\n\nWeb Results:\n{context}"),
                ("human", "{input}"),
            ])
            
            chain = prompt | llm
            
            async def search_generator():
                try:
                    async for chunk in chain.astream({"context": search_results, "input": request.message}):
                        if chunk.content:
                            content = chunk.content
                            # Gemini က Data တွေကို List အနေနဲ့ ပို့တတ်လို့ စစ်ထုတ်မယ်
                            if isinstance(content, list):
                                text_content = ""
                                for part in content:
                                    if isinstance(part, dict) and "text" in part:
                                        text_content += part["text"]
                                    elif isinstance(part, str):
                                        text_content += part
                                content = text_content
                            
                            if content:
                                yield f"data: {json.dumps({'text': str(content)})}\n\n"
                    yield "data: [DONE]\n\n"
                except Exception as e:
                    print("Search Stream Error:", e)
                    yield f"data: {json.dumps({'text': f'Error: {str(e)}'})}\n\n"

            return StreamingResponse(search_generator(), media_type="text/event-stream")

        # ၂။ ပုံမှန် RAG (Database ထဲက ရှာခြင်း) အပိုင်း
        rag_chain = await run_in_threadpool(get_rag_chain, request.collection_name, request.use_think)

        async def event_generator():
            try:
                async for chunk in rag_chain.astream({"input": request.message}):
                    if "answer" in chunk and chunk["answer"]:
                        # စာသားအဖြစ် သေချာအောင် ပြောင်းပြီး ပို့မယ်
                        yield f"data: {json.dumps({'text': str(chunk['answer'])})}\n\n"
                yield "data: [DONE]\n\n"
            except Exception as e:
                print("RAG Stream Error:", e)
                yield f"data: {json.dumps({'text': f'Error: {str(e)}'})}\n\n"

        return StreamingResponse(event_generator(), media_type="text/event-stream")

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
