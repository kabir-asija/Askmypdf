from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os

print("importing routers...", flush=True)
from app.routes.chat import router as chat_router
print("chat router loaded", flush=True)
from app.database.connection import Base, engine
print("db module loaded", flush=True)

from app.routes.upload import router as upload_router
from app.routes.document import router as documents_router
from app.models.document import Document
from app.models.user import User
from app.routes.auth import router as auth_router

app = FastAPI(
    title="Chat With PDF API",
    description="AI-powered PDF question answering using RAG",
    version="1.0.0"
)

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title="Chat With PDF API",
    description="AI-powered PDF question answering using RAG",
    version="1.0.0",
    lifespan=lifespan,
)

FRONTEND_URL = os.getenv("FRONTEND_URL", "")

origins = [
    "http://localhost:3000",
]

if FRONTEND_URL:
    origins.append(FRONTEND_URL)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router)
app.include_router(chat_router)
app.include_router(documents_router)
app.include_router(auth_router)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))
    uvicorn.run(app, host="0.0.0.0", port=port)


@app.get("/")
async def home():
    return {
        "message": "Chat With PDF API is running!"
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy"
    }
