
import uuid
import logging
from pathlib import Path

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    HTTPException,
    Depends
)
from sqlalchemy.orm import Session

from app.services.dependencies import get_current_user
from app.models.user import User
from app.services.pdf_loader import process_pdf
from app.services.vector_store import create_vector_store
from app.database.connection import get_db
from app.models.document import Document

router = APIRouter(prefix="/api", tags=["PDF Upload"])

logger = logging.getLogger(__name__)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 20 * 1024 * 1024
CHUNK_SIZE = 256 * 1024


@router.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(400, "Only PDF files are allowed")

    file_id = str(uuid.uuid4())
    file_path = UPLOAD_DIR / f"{file_id}.pdf"

    success = False

    try:
        size = 0

        with open(file_path, "wb") as output:

            while True:
                chunk = await file.read(CHUNK_SIZE)

                if not chunk:
                    break

                size += len(chunk)

                if size > MAX_FILE_SIZE:
                    raise HTTPException(
                        413,
                        "PDF exceeds 20 MB"
                    )

                output.write(chunk)

        if size == 0:
            raise HTTPException(400, "Empty PDF")

        logger.info("Processing PDF: %s", file_id)

        result = process_pdf(str(file_path))

        create_vector_store(
            chunks=result["chunks"],
            file_id=file_id
        )

        new_document = Document(
            file_id=file_id,
            user_id=current_user.id,
            filename=file.filename,
            total_pages=result["total_pages"],
            total_chunks=result["total_chunks"]
        )

        db.add(new_document)
        db.commit()
        db.refresh(new_document)

        success = True

        return {
            "success": True,
            "file_id": file_id,
            "filename": file.filename,
            "total_pages": result["total_pages"],
            "total_chunks": result["total_chunks"],
            "message": "PDF uploaded and saved successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        logger.exception("PDF processing failed: %s", file_id)

        raise HTTPException(
            500,
            "PDF processing failed. Please try again."
        )

    finally:
        await file.close()

        if not success:
            file_path.unlink(missing_ok=True)
