
import fitz

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document


def process_pdf(file_path: str):

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150,
        separators=["\n\n", "\n", " ", ""]
    )

    chunks = []
    total_pages = 0

    # Process one page at a time
    with fitz.open(file_path) as pdf:

        total_pages = len(pdf)

        if total_pages == 0:
            raise ValueError("PDF contains no pages")

        for page_number, page in enumerate(pdf):

            text = page.get_text("text")

            if not text.strip():
                continue

            page_chunks = text_splitter.split_text(text)

            for chunk in page_chunks:
                chunks.append(
                    Document(
                        page_content=chunk,
                        metadata={
                            "source": file_path,
                            "page": page_number
                        }
                    )
                )

    if not chunks:
        raise ValueError("No readable text found in PDF")

    return {
        "chunks": chunks,
        "total_pages": total_pages,
        "total_chunks": len(chunks)
    }
