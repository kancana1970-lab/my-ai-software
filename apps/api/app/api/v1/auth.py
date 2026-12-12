from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = "super-secret-key" # နောက်ပိုင်း .env မှာ ထည့်ပါ
ALGORITHM = "HS256"

class AuthRequest(BaseModel):
    username: str
    password: str

# Demo အတွက် In-memory User Database (နောက်ပိုင်း Postgres ကို ပြောင်းပါမယ်)
fake_users_db = {}

@router.post("/register")
async def register(request: AuthRequest):
    if request.username in fake_users_db:
        raise HTTPException(status_code=400, detail="Username already exists")
    hashed_password = pwd_context.hash(request.password)
    fake_users_db[request.username] = hashed_password
    return {"message": "User registered successfully"}

@router.post("/login")
async def login(request: AuthRequest):
    if request.username not in fake_users_db:
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    hashed_password = fake_users_db[request.username]
    if not pwd_context.verify(request.password, hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    token = jwt.encode({"sub": request.username, "exp": datetime.utcnow() + timedelta(hours=24)}, SECRET_KEY, algorithm=ALGORITHM)
    return {"message": "Login successful", "username": request.username, "token": token}
