
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.document import Document
from app.services.dependencies import get_current_user
from app.models.user import User

router = APIRouter(
    prefix="/api/documents",
    tags=["Documents"]
)


@router.get("/")
def get_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    documents = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )

    return {
        "success": True,
        "documents": [
            {
                "file_id": doc.file_id,
                "filename": doc.filename,
                "total_pages": doc.total_pages,
                "total_chunks": doc.total_chunks,
                "created_at": doc.created_at.isoformat()
                if doc.created_at else None
            }
            for doc in documents
        ]
    }
