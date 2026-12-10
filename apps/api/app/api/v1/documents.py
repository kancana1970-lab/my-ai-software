import io
import fitz  # PyMuPDF
from docx import Document  # Word ဖတ်ဖို့
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from app.core.database import get_db
from app.core.config import settings  # API Key ယူဖို့
from app.models.document_chunk import DocumentChunk  # Database Model
from app.rag.pipeline import split_text

router = APIRouter()

class UploadResponse(BaseModel):
    message: str
    char_count: int

@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    collection_name: str = "upama_documents",
    db: AsyncSession = Depends(get_db) ):
    
    """Extract, chunk, embed, and store document text."""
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

        # Step 3: Generate embeddings (Gemini)
        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/gemini-embedding-001",
            google_api_key=settings.GOOGLE_API_KEY,
        )
        vectors = embeddings.embed_documents(chunks)

        # Step 4: Store in PostgreSQL
        for i, (chunk, vector) in enumerate(zip(chunks, vectors)):
            chunk_obj = DocumentChunk(
                content=chunk,
                embedding=vector,
                source=filename,
                chunk_index=i,
                char_count=len(chunk),
            )
            db.add(chunk_obj)
        await db.commit()

        return UploadResponse(message="Document processed and stored successfully", char_count=len(text))
        
    except Exception as e:
        # Error အမှန်ကို Browser ဆီ ပြန်ပို့မယ်
        raise HTTPException(status_code=500, detail=str(e))