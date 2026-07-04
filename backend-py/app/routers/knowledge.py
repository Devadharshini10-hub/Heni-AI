from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
import groq

from app.services import rag_service
from app.services.groq_service import get_client

router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])

ANSWER_MODEL = "llama-3.1-8b-instant"

NO_MATCH_MESSAGE = (
    "I couldn't find anything in this document relevant to that question. "
    "Try rephrasing, or confirm the question relates to the uploaded file."
)


class AskRequest(BaseModel):
    doc_id: str
    question: str


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """Accepts a PDF, extracts + chunks + embeds it, and indexes it in FAISS.

    Only PDF is supported in this phase — DOCX/PPTX/Excel/audio are listed in
    the product doc but not built here; add them as separate extractors in
    rag_service.py following extract_text_from_pdf's pattern.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported in this phase.")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        result = rag_service.index_document(file.filename, file_bytes)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to index document: {str(e)}")

    return result


@router.get("/documents")
async def get_documents():
    return {"documents": rag_service.list_documents()}


@router.delete("/documents/{doc_id}")
async def remove_document(doc_id: str):
    deleted = rag_service.delete_document(doc_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"deleted": True, "doc_id": doc_id}


@router.post("/ask")
async def ask_document(req: AskRequest):
    """Retrieves relevant chunks for the question, then asks Groq to answer
    using ONLY that retrieved context — this is the actual RAG step.
    """
    try:
        chunks = rag_service.retrieve_relevant_chunks(req.doc_id, req.question)
    except KeyError:
        raise HTTPException(status_code=404, detail="Document not found. Upload it first.")

    if not chunks:
        return {"answer": NO_MATCH_MESSAGE, "sources_used": 0}

    context = "\n\n---\n\n".join(chunks)
    system_prompt = (
        "You are a document Q&A assistant. Answer the user's question using "
        "ONLY the context below. If the context does not contain the answer, "
        "say so plainly instead of guessing.\n\nCONTEXT:\n" + context
    )

    try:
        client = get_client()
        response = client.chat.completions.create(
            model=ANSWER_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": req.question},
            ],
        )
        answer = response.choices[0].message.content
    except groq.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid Groq API key (401).")
    except groq.PermissionDeniedError:
        raise HTTPException(
            status_code=403,
            detail="Groq access denied (403) — likely a regional or account-level restriction.",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error calling Groq: {str(e)}")

    return {"answer": answer, "sources_used": len(chunks)}
