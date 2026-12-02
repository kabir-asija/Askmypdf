import json
import os
from pathlib import Path

from langchain_community.vectorstores import FAISS
from app.services.embeddings import get_embeddings

# Set VECTOR_DIR to a persistent disk path on Render (e.g. /var/data/vectorstores).
# Defaults to the local folder, which is wiped on every deploy on free/starter plans.
VECTOR_DIR = Path(os.getenv("VECTOR_DIR", "vectorstores"))
VECTOR_DIR.mkdir(parents=True, exist_ok=True)


def create_vector_store(chunks, file_id: str):
    """
    Convert document chunks into embeddings
    and save them in a separate FAISS index.
    """

    if not chunks:
        raise ValueError("No document chunks provided")

    vector_store = FAISS.from_documents(
        documents=chunks,
        embedding=get_embeddings()
    )

    save_path = VECTOR_DIR / file_id
    save_path.mkdir(parents=True, exist_ok=True)

    vector_store.save_local(str(save_path))

    metadata = {
        "file_id": file_id,
        "total_chunks": len(chunks)
    }

    with open(save_path / "metadata.json", "w") as f:
        json.dump(metadata, f)

    return vector_store


def load_vector_store(file_id: str):
    """
    Load an existing FAISS index.
    Only load trusted indexes created by this application.
    """

    save_path = (VECTOR_DIR / file_id).resolve()

    # Prevent directory traversal
    if save_path.parent != VECTOR_DIR.resolve():
        raise ValueError("Invalid file ID")

    if not save_path.exists():
        raise FileNotFoundError("Vector store not found")

    if not (save_path / "index.faiss").is_file():
        raise FileNotFoundError("FAISS index file not found")

    if not (save_path / "index.pkl").is_file():
        raise FileNotFoundError("FAISS metadata file not found")

    return FAISS.load_local(
        str(save_path),
        get_embeddings(),
        allow_dangerous_deserialization=True
    )


def search_documents(file_id: str, query: str, k: int = 4):
    """
    Retrieve the most relevant document chunks.
    """

    vector_store = load_vector_store(file_id)

    results = vector_store.similarity_search(
        query,
        k=k
    )

    return results
