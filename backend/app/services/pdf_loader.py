
from pathlib import Path

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter


def process_pdf(file_path: str):
    """
    Load a PDF and split its text into smaller chunks.
    """

    # Load PDF
    loader = PyPDFLoader(file_path)
    documents = loader.load()

    if not documents:
        raise ValueError("No readable pages found in PDF")

    # Split document into chunks
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n", "\n", " ", ""]
    )

    chunks = text_splitter.split_documents(documents)

    return {
        "documents": documents,
        "chunks": chunks,
        "total_pages": len(documents),
        "total_chunks": len(chunks)
    }
