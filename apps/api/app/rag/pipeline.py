from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
# ဒီလို ပြင်ရပါမယ်
from langchain_classic.chains import create_retrieval_chain
from langchain_classic.chains.combine_documents import create_stuff_documents_chain
from app.core.config import settings
from app.rag.vector_store import get_vector_store

def get_rag_chain(collection_name: str = "upama_documents"):
    vector_store = get_vector_store(collection_name)
    retriever = vector_store.as_retriever(search_kwargs={"k": 5})
    
    llm = ChatGoogleGenerativeAI(
        model="gemini-3.5-flash",
        google_api_key=settings.GOOGLE_API_KEY,
        temperature=getattr(settings, 'LLM_TEMPERATURE', 0.3),
    )
    
    # မြန်မာလို ဖြေဖို့ Prompt သတ်မှတ်ခြင်း
    system_prompt = (
        "You are a helpful assistant that answers questions in Burmese (Myanmar language). "
        "Use the following context to answer the question. If the answer is not in the context, "
        "say 'ဒီမေးခွန်းအတွက် အချက်အလက် မရှိပါဘူး'. "
        "Always cite the source document when possible.\n\n"
        "Context:\n{context}"
    )
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        ("human", "{input}"),
    ])
    
    question_answer_chain = create_stuff_documents_chain(llm, prompt)
    rag_chain = create_retrieval_chain(retriever, question_answer_chain)
    
    return rag_chain

def split_text(text: str, chunk_size: int = 1000, chunk_overlap: int = 200):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", " ", ""],
    )
    return splitter.split_text(text)