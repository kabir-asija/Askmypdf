from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

print("Importing routers...", flush=True)

from app.routes.chat import router as chat_router
from app.routes.upload import router as upload_router
from app.routes.document import router as documents_router
from app.routes.auth import router as auth_router

from app.database.connection import Base, engine

# Import models so SQLAlchemy registers them
from app.models.document import Document
from app.models.user import User


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting application...", flush=True)

    Base.metadata.create_all(bind=engine)

    yield

    print("Shutting down application...", flush=True)


app = FastAPI(
    title="Chat With PDF API",
    description="AI-powered PDF question answering using RAG",
    version="1.0.0",
    lifespan=lifespan,
)

FRONTEND_URL = os.getenv("FRONTEND_URL", "")

origins = ["http://localhost:3000"]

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


@app.get("/")
async def home():
    return {"message": "Chat With PDF API is running!"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
