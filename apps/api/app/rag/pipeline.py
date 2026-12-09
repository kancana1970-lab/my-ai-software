from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.chains import RetrievalQA
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.prompts import PromptTemplate
from app.core.config import settings
from app.rag.vector_store import get_vector_store


BURMESE_RAG_PROMPT = PromptTemplate(
    input_variables=["context", "question"],
    template=(
        "You are a helpful assistant that answers questions in Burmese (Myanmar language). "
        "Use the following context to answer the question. If the answer is not in the context, "
        "say 'တ médita အ� ausgetragen က မမှပါ' (I don't know based on the provided context). "
        "Always cite the source document when possible.\n\n"
        "Context: {context}\n\n"
        "Question: {question}\n\n"
        "Answer in Burmese:"
    ),
)


def get_rag_chain(collection_name: str = "upama_documents"):
    vector_store = get_vector_store(collection_name)
    retriever = vector_store.as_retriever(search_kwargs={"k": 5})
    llm = ChatGoogleGenerativeAI(
        model="gemini-1.5-flash",
        google_api_key=settings.GOOGLE_API_KEY,
        temperature=settings.LLM_TEMPERATURE,
    )
    return RetrievalQA.from_chain_type(
        llm=llm,
        chain_type="stuff",
        retriever=retriever,
        chain_type_kwargs={"prompt": BURMESE_RAG_PROMPT},
        return_source_documents=True,
    )


def split_text(text: str, chunk_size: int = 1000, chunk_overlap: int = 200):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", " ", ""],
    )
    return splitter.split_text(text)