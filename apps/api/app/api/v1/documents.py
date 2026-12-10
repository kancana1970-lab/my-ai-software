import io
import fitz
from docx import Document
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from app.core.config import settings
from app.rag.pipeline import split_text
from app.rag.vector_store import get_vector_store # ဒါကို အသစ်ထည့်ပါ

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
        text = ""
        if ext == "pdf":
            doc = fitz.open(stream=content, filetype="pdf")
            for page in doc:
                text += page.get_text()
            doc.close()
        elif ext == "docx":
            doc = Document(io.BytesIO(content))
            for para in doc.paragraphs:
                text += para.text + "\n"
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF or DOCX.")

        # Step 2: Chunk text
        chunks = split_text(text)

        # Step 3 & 4: LangChain Vector Store ကို တိုက်ရိုက်သုံးပြီး သိမ်းမယ်
        vector_store = get_vector_store(collection_name)
        
        # Metadata တွေ ထည့်မယ်
        metadatas = [{"source": filename, "chunk_index": i} for i in range(len(chunks))]
        
        # Database ထဲ ထည့်မယ် (ဒါက embedding လုပ်တာပါဝင်ပြီးသားပါ)
        vector_store.add_texts(texts=chunks, metadatas=metadatas)

        return UploadResponse(message="Document processed and stored successfully", char_count=len(text))
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))