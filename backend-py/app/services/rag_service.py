"""
Knowledge Hub RAG service.

Mirrors the pattern from internal-knowledge-agent: local sentence-transformers
embeddings (no API cost), FAISS for vector search, distance-threshold fallback
so the bot says "not found" instead of hallucinating when nothing relevant
matches.

This keeps one FAISS index PER DOCUMENT in memory, keyed by document id.
That's fine for a portfolio/dev scaffold. For production you'd persist
indices to disk or a vector DB instead of holding them in a process dict.
"""

import io
import logging
import uuid
from dataclasses import dataclass, field

import faiss
import numpy as np
import pytesseract
from PIL import Image
import fitz  # PyMuPDF
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)

EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
CHUNK_SIZE = 500       # characters per chunk
CHUNK_OVERLAP = 50     # characters of overlap between chunks
DISTANCE_THRESHOLD = 1.0  # L2 distance cutoff — beyond this, treat as "no good match"

# A page with fewer real characters than this after native extraction is treated
# as scanned/image-only and gets OCR'd instead. Catches near-empty pages (e.g.
# a stray header) without OCR'ing every page unnecessarily.
OCR_FALLBACK_CHAR_THRESHOLD = 20

# Render scale for OCR — 2x roughly matches 144 DPI, a good accuracy/speed tradeoff
# for Tesseract on typical scanned documents.
OCR_RENDER_ZOOM = 2.0

_model = None


def get_embedding_model() -> SentenceTransformer:
    """Lazily load the embedding model once per process."""
    global _model
    if _model is None:
        _model = SentenceTransformer(EMBEDDING_MODEL_NAME)
    return _model


@dataclass
class DocumentIndex:
    doc_id: str
    filename: str
    chunks: list[str] = field(default_factory=list)
    index: faiss.IndexFlatL2 = None


# In-memory store: doc_id -> DocumentIndex. Resets on container restart.
_document_store: dict[str, DocumentIndex] = {}


def _ocr_page(page: "fitz.Page") -> str:
    """Renders a page to an image and runs Tesseract OCR on it.

    Used only as a fallback when native text extraction comes back empty or
    near-empty (i.e. the page is a scanned image, not real text).
    """
    pix = page.get_pixmap(matrix=fitz.Matrix(OCR_RENDER_ZOOM, OCR_RENDER_ZOOM))
    img = Image.open(io.BytesIO(pix.tobytes("png")))
    try:
        return pytesseract.image_to_string(img)
    except pytesseract.TesseractNotFoundError:
        logger.error(
            "Tesseract binary not found — OCR fallback unavailable. "
            "Falling back to empty text for this page; install tesseract-ocr in the image."
        )
        return ""


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extracts text page-by-page using PyMuPDF's native text layer, falling
    back to Tesseract OCR only for pages that come back empty/near-empty
    (i.e. scanned/image-only pages). Mixed documents — some real-text pages,
    some scanned — are handled correctly since each page decides independently.
    """
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages_text: list[str] = []

    try:
        for page_num, page in enumerate(doc):
            native_text = page.get_text().strip()

            if len(native_text) >= OCR_FALLBACK_CHAR_THRESHOLD:
                pages_text.append(native_text)
            else:
                logger.info(f"Page {page_num + 1}: native text too sparse, running OCR fallback")
                ocr_text = _ocr_page(page).strip()
                pages_text.append(ocr_text)
    finally:
        doc.close()

    return "\n".join(pages_text)


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """Simple fixed-size character chunking with overlap.

    Good enough for a portfolio RAG demo. A production system would chunk on
    sentence/paragraph boundaries instead of raw character counts.
    """
    text = text.strip()
    if not text:
        return []

    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        start += chunk_size - overlap

    return chunks


def index_document(filename: str, file_bytes: bytes) -> dict:
    """Extracts text, chunks it, embeds it, and stores a FAISS index in memory.

    Returns metadata about the indexed document (id, chunk count) so the
    caller can confirm what got indexed.
    """
    text = extract_text_from_pdf(file_bytes)
    chunks = chunk_text(text)

    if not chunks:
        raise ValueError(
            "No extractable text found in this PDF, even after OCR. "
            "The file may be corrupted or contain no readable content."
        )

    model = get_embedding_model()
    embeddings = model.encode(chunks, convert_to_numpy=True)

    dimension = embeddings.shape[1]
    index = faiss.IndexFlatL2(dimension)
    index.add(embeddings.astype(np.float32))

    doc_id = str(uuid.uuid4())
    _document_store[doc_id] = DocumentIndex(
        doc_id=doc_id, filename=filename, chunks=chunks, index=index
    )

    return {"doc_id": doc_id, "filename": filename, "chunk_count": len(chunks)}


def retrieve_relevant_chunks(doc_id: str, query: str, top_k: int = 4) -> list[str]:
    """Returns the most relevant chunks for a query, or [] if nothing clears
    the distance threshold — this is the fallback that prevents the model
    from confidently answering off irrelevant context.
    """
    doc = _document_store.get(doc_id)
    if doc is None:
        raise KeyError(f"No indexed document found for doc_id={doc_id}")

    model = get_embedding_model()
    query_vec = model.encode([query], convert_to_numpy=True).astype(np.float32)

    distances, indices = doc.index.search(query_vec, min(top_k, len(doc.chunks)))

    relevant = []
    for dist, idx in zip(distances[0], indices[0]):
        if dist <= DISTANCE_THRESHOLD and idx != -1:
            relevant.append(doc.chunks[idx])

    return relevant


def list_documents() -> list[dict]:
    return [
        {"doc_id": d.doc_id, "filename": d.filename, "chunk_count": len(d.chunks)}
        for d in _document_store.values()
    ]


def delete_document(doc_id: str) -> bool:
    return _document_store.pop(doc_id, None) is not None
