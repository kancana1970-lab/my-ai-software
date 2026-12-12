
from fastapi.concurrency import run_in_threadpool


import io
import fitz
from docx import Document
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from app.core.database import get_db
from app.core.config import settings
from app.rag.pipeline import split_text
from app.rag.vector_store import get_vector_store

router = APIRouter()

class UploadResponse(BaseModel):
    message: str
    char_count: int

@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    collection_name: str = "upama_documents"
):


    content = await file.read()
    filename = file.filename or "document"
    ext = filename.split(".")[-1].lower() if "." in filename else ""

    try:
        text_content = ""
        if ext == "pdf":
            doc = fitz.open(stream=content, filetype="pdf")
            for page in doc:
                text_content += page.get_text()
            doc.close()
        elif ext == "docx":
            doc = Document(io.BytesIO(content))
            for para in doc.paragraphs:
                text_content += para.text + "\n"
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF or DOCX.")

        chunks = split_text(text_content)
        vector_store = get_vector_store(collection_name)
        
        metadatas = [{"source": filename, "chunk_index": i} for i in range(len(chunks))]
        vector_store.add_texts(texts=chunks, metadatas=metadatas)

        return UploadResponse(message="Document processed and stored successfully", char_count=len(text_content))
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ဖိုင်ဖျက်တဲ့ API အသစ်
@router.delete("/{filename}")
async def delete_document(filename: str, db: AsyncSession = Depends(get_db)):
    try:
        # LangChain PGVector ရဲ့ Table ထဲကနေ ဖျက်မယ်
        query = text("DELETE FROM langchain_pg_embedding WHERE cmetadata->>'source' = :filename")
        await db.execute(query, {"filename": filename})
        await db.commit()
        return {"message": f"Document {filename} deleted successfully."}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


import requests
from bs4 import BeautifulSoup

class URLRequest(BaseModel):
    url: str

# URL တင်တဲ့ API (အသစ်ပြင်ထားတယ်)
@router.post("/upload-url")
async def upload_url(request: URLRequest, collection_name: str = "upama_documents"):
    try:
        # 1. Website ကို သွားဖတ်မယ် (Threadpool ထဲမှာ လုပ်မယ်)
        def fetch_url():
            headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'} # Bot မဟုတ်ကြောင်း ပြဖို့
            return requests.get(request.url, headers=headers, timeout=15)
            
        response = await run_in_threadpool(fetch_url)
        response.raise_for_status()
        
        # 2. HTML ထဲကနေ စာသားတွေပဲ ဆွဲထုတ်မယ်
        soup = BeautifulSoup(response.text, 'html.parser')
        for script in soup(["script", "style"]):
            script.decompose()
        text_content = soup.get_text(separator=' ', strip=True)

        if not text_content or len(text_content) < 50:
            raise HTTPException(status_code=400, detail="ဒီလင့်ခ်မှာ ဖတ်လို့ရတဲ့ စာသား မလုံလောက်ပါဘူး။")

        # 3. Chunk ခွဲပြီး Database ထဲ ထည့်မယ် (Threadpool ထဲမှာ လုပ်မယ်)
        def process_and_save():
            chunks = split_text(text_content)
            vector_store = get_vector_store(collection_name)
            metadatas = [{"source": request.url, "chunk_index": i} for i in range(len(chunks))]
            vector_store.add_texts(texts=chunks, metadatas=metadatas)
            return len(text_content)

        char_count = await run_in_threadpool(process_and_save)
        return {"message": f"URL processed successfully", "char_count": char_count}
        
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=400, detail=f"Website ကို ချိတ်ဆက်၍ မရပါ: {str(e)}")
    except Exception as e:
        traceback.print_exc() # Error အမှန်ကို Terminal မှာ ပြမယ်
        raise HTTPException(status_code=500, detail=str(e))

import base64
from langchain_core.messages import HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI

class ImageRequest(BaseModel):
    image_base64: str
    collection_name: str = "upama_documents"

@router.post("/upload-image")
async def upload_image(request: ImageRequest):
    try:
        # Gemini Vision ကို သုံးပြီး ပုံထဲက စာသားတွေ ဒါမှမဟုတ် ပုံရဲ့ အကြောင်းအရာကို ဖတ်ခိုင်းမယ်
        llm = ChatGoogleGenerativeAI(
            model="gemini-3.5-flash",
            google_api_key=settings.GOOGLE_API_KEY,
        )
        
        # Base64 String ကို သန့်စင်မယ်
        base64_str = request.image_base64.split(",")[1] if "," in request.image_base64 else request.image_base64
        
        message = HumanMessage(
            content=[
                {"type": "text", "text": "Extract all text from this image in Burmese or English. If there is no text, describe the image in detail in Burmese."},
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64_str}"}}
            ]
        )
        
        response = await llm.ainvoke([message])
        text_content = response.content

        if not text_content:
            raise HTTPException(status_code=400, detail="ပုံထဲကနေ စာသား ဒါမှမဟုတ် အကြောင်းအရာ ရှာမတွေ့ပါ။")

        # ရလာတဲ့ စာသားတွေကို Database ထဲ သိမ်းမယ်
        chunks = split_text(text_content)
        vector_store = get_vector_store(request.collection_name)
        metadatas = [{"source": "Uploaded Image", "chunk_index": i} for i in range(len(chunks))]
        vector_store.add_texts(texts=chunks, metadatas=metadatas)

        return {"message": "Image processed successfully", "extracted_text": text_content[:100] + "..."}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
