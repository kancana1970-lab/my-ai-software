from app.api.v1 import chat, documents, health, auth # auth ကို ထည့်
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.database import Base, engine
from app.api.v1 import chat, documents, health

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Database Table တွေ အလိုအလျောက် ဆောက်ပေးမယ့် အပိုင်း
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

# App ကို တစ်ခါတည်း ဆောက်မယ် (lifespan ကိုပါ ထည့်သွင်းမယ်)
app = FastAPI(title="ဂုဏ် (Upama) API", version="0.1.0", lifespan=lifespan)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers များ ချိတ်ဆက်ခြင်း
app.include_router(health.router, prefix="/health", tags=["health"])
app.include_router(chat.router, prefix="/api/v1/chat", tags=["chat"])
app.include_router(documents.router, prefix="/api/v1/documents", tags=["documents"])
app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])

@app.get("/")
async def root():
    return {"message": "Welcome to ဂုဏ် (Upama) - Myanmar Language Q&A Chatbot API"}
