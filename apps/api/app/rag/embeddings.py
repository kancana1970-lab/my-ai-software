from langchain_google_genai import GoogleGenerativeAIEmbeddings
from app.core.config import settings


def get_embeddings():
    return GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001",
        google_api_key=settings.GOOGLE_API_KEY,
        max_retries=3,
        timeout=30
    )