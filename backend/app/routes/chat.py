from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.rag_chain import ask_pdf

router = APIRouter(prefix="/api", tags=["PDF Chat"])


class ChatRequest(BaseModel):
    file_id: str
    question: str


@router.post("/chat")
async def chat_with_pdf(request: ChatRequest):

    if not request.question.strip():
        raise HTTPException(400, "Question cannot be empty")

    try:
        result = ask_pdf(
            file_id=request.file_id,
            question=request.question
        )

        return {
            "success": True,
            "question": request.question,
            "answer": result["answer"],
            "sources": result["sources"]
        }

    except FileNotFoundError:
        raise HTTPException(404, "PDF not found")

    except Exception as e:
        raise HTTPException(500, str(e))
