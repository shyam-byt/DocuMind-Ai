
import os
from pathlib import Path
from typing import Literal

import fitz
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field
from google import genai
from sqlalchemy.orm import Session
from supabase import create_client, Client as SupabaseClient

from app.api.v1.auth import router as auth_router
from app.api.v1.profile import router as profile_router
from app.database import Base, engine, get_db
from app.models import User, Document, DocumentChunk


# Project paths
BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "backend" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

load_dotenv(BASE_DIR / ".env")


# Environment variables
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

GEMINI_MODEL = "gemini-3.5-flash-lite"
EMBEDDING_MODEL = "gemini-embedding-001"

STORAGE_BUCKET = "documents"

client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

supabase: SupabaseClient | None = None

if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
    supabase = create_client(
        SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY,
    )


# Configuration
MAX_FILE_SIZE = 10 * 1024 * 1024
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200
EMBEDDING_BATCH_SIZE = 20

ALLOWED_MIME_TYPES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
}


# FastAPI application
app = FastAPI(title="DocuMind-AI")

Base.metadata.create_all(bind=engine)

app.include_router(auth_router)
app.include_router(profile_router)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://10.83.129.218:5173",
        "https://documind-ai-frontend-9kcr.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request models
class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    filename: str
    question: str
    history: list[ChatMessage] = Field(default_factory=list)
    top_k: int = Field(default=3, ge=1, le=10)


class SearchRequest(BaseModel):
    filename: str
    question: str
    top_k: int = Field(default=3, ge=1, le=10)


class MultiChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = Field(default_factory=list)
    top_k: int = Field(default=5, ge=1, le=20)


class MultiSearchRequest(BaseModel):
    question: str
    top_k: int = Field(default=5, ge=1, le=20)


# Check Supabase connection
def get_supabase():
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase Storage is not configured.",
        )

    return supabase


# Extract PDF text from bytes
def extract_pdf_text_from_bytes(content: bytes):
    pdf = fitz.open(stream=content, filetype="pdf")

    try:
        extracted_text = ""

        for page in pdf:
            extracted_text += page.get_text()

        return extracted_text

    finally:
        pdf.close()


# Download file from Supabase Storage
def download_file_from_storage(filename: str, document: Document):
    storage = get_supabase()

    stored_path = document.file_path

    if Path(stored_path).is_absolute():
        stored_path = filename

    try:
        return storage.storage.from_(STORAGE_BUCKET).download(stored_path)

    except Exception:
        raise HTTPException(
            status_code=404,
            detail="File not found in Supabase Storage. Please upload it again.",
        )


# Split text into chunks
def split_text_into_chunks(text: str):
    chunks = []
    start = 0

    while start < len(text):
        end = start + CHUNK_SIZE
        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        start += CHUNK_SIZE - CHUNK_OVERLAP

    return chunks


# Generate document embeddings
def generate_embeddings(chunks: list[str]):
    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured.",
        )

    embeddings = []

    for start in range(0, len(chunks), EMBEDDING_BATCH_SIZE):
        batch = chunks[start:start + EMBEDDING_BATCH_SIZE]

        response = client.models.embed_content(
            model=EMBEDDING_MODEL,
            contents=batch,
            config={"task_type": "RETRIEVAL_DOCUMENT"},
        )

        for item in response.embeddings:
            embeddings.append(item.values)

    return embeddings


# Generate question embedding
def generate_query_embedding(question: str):
    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured.",
        )

    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=question,
        config={"task_type": "RETRIEVAL_QUERY"},
    )

    return response.embeddings[0].values


# Find document in database
def get_document_by_filename(db: Session, filename: str):
    return (
        db.query(Document)
        .filter(Document.filename == filename)
        .first()
    )


# Retrieve relevant chunks from one document
def retrieve_relevant_chunks(
    db: Session,
    filename: str,
    question: str,
    top_k: int,
):
    document = get_document_by_filename(db, filename)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found in database. Upload the PDF again.",
        )

    question_embedding = generate_query_embedding(question)

    distance = DocumentChunk.embedding.cosine_distance(
        question_embedding
    ).label("distance")

    results = (
        db.query(DocumentChunk, distance)
        .filter(DocumentChunk.document_id == document.id)
        .order_by(distance)
        .limit(top_k)
        .all()
    )

    relevant_chunks = []

    for chunk, similarity_distance in results:
        relevant_chunks.append({
            "filename": filename,
            "chunk_id": chunk.chunk_index,
            "similarity_score": round(1 - similarity_distance, 4),
            "text": chunk.chunk_text,
        })

    return relevant_chunks


# Retrieve relevant chunks from all documents
def retrieve_chunks_from_all_documents(
    db: Session,
    question: str,
    top_k: int,
):
    question_embedding = generate_query_embedding(question)

    distance = DocumentChunk.embedding.cosine_distance(
        question_embedding
    ).label("distance")

    results = (
        db.query(
            DocumentChunk,
            Document.filename,
            distance,
        )
        .join(
            Document,
            DocumentChunk.document_id == Document.id,
        )
        .order_by(distance)
        .limit(top_k)
        .all()
    )

    relevant_chunks = []

    for chunk, filename, similarity_distance in results:
        relevant_chunks.append({
            "filename": filename,
            "chunk_id": chunk.chunk_index,
            "similarity_score": round(1 - similarity_distance, 4),
            "text": chunk.chunk_text,
        })

    return relevant_chunks


# Prepare conversation history
def prepare_conversation_history(history):
    conversation_history = ""

    for message in history:
        conversation_history += (
            f"{message.role}: {message.content}\n"
        )

    return conversation_history


# Health check
@app.get("/")
async def home():
    return {"message": "Welcome to DocuMind-AI"}


@app.get("/test")
async def test():
    return {"message": "Backend working"}


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "storage_configured": supabase is not None,
    }


# Upload PDF, JPG, JPEG and PNG
@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    storage = get_supabase()

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Invalid filename.",
        )

    safe_name = Path(file.filename).name
    extension = Path(safe_name).suffix.lower()

    if extension not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, JPG, JPEG and PNG files are allowed.",
        )

    if get_document_by_filename(db, safe_name):
        raise HTTPException(
            status_code=409,
            detail="This file already exists.",
        )

    content = await file.read()

    if len(content) == 0:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds 10 MB limit.",
        )

    mime_type = ALLOWED_MIME_TYPES[extension]

    # Validate file signature
    if extension == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file.",
        )

    if extension in [".jpg", ".jpeg"] and not content.startswith(b"\xff\xd8\xff"):
        raise HTTPException(
            status_code=400,
            detail="Invalid JPG image.",
        )

    if extension == ".png" and not content.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PNG image.",
        )

    extracted_text = ""
    chunks = []
    embeddings = []

    # Process PDFs only for RAG
    if extension == ".pdf":
        if not client:
            raise HTTPException(
                status_code=500,
                detail="Gemini API key is not configured.",
            )

        try:
            extracted_text = extract_pdf_text_from_bytes(content)
            chunks = split_text_into_chunks(extracted_text)

            if not chunks:
                raise HTTPException(
                    status_code=400,
                    detail="No readable text found in this PDF.",
                )

            embeddings = generate_embeddings(chunks)

            if len(embeddings) != len(chunks):
                raise ValueError(
                    "Embedding count does not match chunk count."
                )

            if embeddings and len(embeddings[0]) != 3072:
                raise ValueError(
                    "Unexpected embedding dimensions."
                )

        except HTTPException:
            raise

        except Exception as error:
            raise HTTPException(
                status_code=502,
                detail=f"PDF processing failed: {str(error)}",
            )

    # Upload file to Supabase
    uploaded_to_storage = False

    try:
        storage.storage.from_(STORAGE_BUCKET).upload(
            safe_name,
            content,
            file_options={
                "content-type": mime_type,
                "upsert": "false",
            },
        )

        uploaded_to_storage = True

        document = Document(
            filename=safe_name,
            file_path=safe_name,
        )

        db.add(document)
        db.flush()

        chunks_to_save = []

        for index, chunk in enumerate(chunks):
            chunks_to_save.append(
                DocumentChunk(
                    document_id=document.id,
                    chunk_text=chunk,
                    embedding=embeddings[index],
                    chunk_index=index,
                )
            )

        if chunks_to_save:
            db.add_all(chunks_to_save)

        db.commit()

        return {
            "message": "File uploaded successfully.",
            "filename": safe_name,
            "file_type": mime_type,
            "size": len(content),
            "chunk_count": len(chunks),
        }

    except Exception as error:
        db.rollback()

        if uploaded_to_storage:
            try:
                storage.storage.from_(STORAGE_BUCKET).remove([safe_name])
            except Exception:
                pass

        if isinstance(error, HTTPException):
            raise

        raise HTTPException(
            status_code=502,
            detail=f"File upload failed: {str(error)}",
        )


# Get uploaded documents
@app.get("/documents")
def get_documents(db: Session = Depends(get_db)):
    documents = (
        db.query(Document)
        .order_by(Document.id.desc())
        .all()
    )

    document_list = []

    for document in documents:
        size = 0

        if supabase:
            try:
                files = supabase.storage.from_(STORAGE_BUCKET).list()

                for stored_file in files:
                    if stored_file.get("name") == document.filename:
                        metadata = stored_file.get("metadata") or {}
                        size = int(metadata.get("size") or 0)
                        break

            except Exception:
                pass

        document_list.append({
            "filename": document.filename,
            "size": size,
            "file_type": ALLOWED_MIME_TYPES.get(
                Path(document.filename).suffix.lower(),
                "application/octet-stream",
            ),
        })

    return {
        "documents": document_list,
        "total": len(document_list),
    }


# Delete document from Supabase Storage and PostgreSQL
@app.delete("/documents/{filename}")
def delete_document(
    filename: str,
    db: Session = Depends(get_db),
):
    safe_name = Path(filename).name

    document = get_document_by_filename(db, safe_name)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found in database.",
        )

    storage = get_supabase()

    stored_path = document.file_path

    if Path(stored_path).is_absolute():
        stored_path = safe_name

    try:
        storage.storage.from_(STORAGE_BUCKET).remove([stored_path])

        db.query(DocumentChunk).filter(
            DocumentChunk.document_id == document.id
        ).delete(synchronize_session=False)

        db.delete(document)
        db.commit()

        return {
            "message": "Document deleted successfully.",
            "filename": safe_name,
        }

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Document deletion failed: {str(error)}",
        )


# Open PDF or image from Supabase Storage
@app.get("/documents/{filename}/file")
def get_document_file(
    filename: str,
    db: Session = Depends(get_db),
):
    safe_name = Path(filename).name

    document = get_document_by_filename(db, safe_name)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    extension = Path(safe_name).suffix.lower()
    mime_type = ALLOWED_MIME_TYPES.get(extension)

    if not mime_type:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type.",
        )

    content = download_file_from_storage(safe_name, document)

    return Response(
        content=content,
        media_type=mime_type,
        headers={
            "Content-Disposition": f'inline; filename="{safe_name}"'
        },
    )


# Get extracted PDF text
@app.get("/documents/{filename}/text")
def get_document_text(
    filename: str,
    db: Session = Depends(get_db),
):
    safe_name = Path(filename).name

    if Path(safe_name).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=415,
            detail="Text extraction is currently supported only for PDFs.",
        )

    document = get_document_by_filename(db, safe_name)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    content = download_file_from_storage(safe_name, document)
    extracted_text = extract_pdf_text_from_bytes(content)
    chunks = split_text_into_chunks(extracted_text)

    return {
        "filename": safe_name,
        "extracted_text": extracted_text,
        "chunk_count": len(chunks),
    }


# Semantic Search - Single PDF
@app.post("/search")
def search_document(
    request: SearchRequest,
    db: Session = Depends(get_db),
):
    safe_name = Path(request.filename).name

    if not get_document_by_filename(db, safe_name):
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured.",
        )

    try:
        total_chunks = (
            db.query(DocumentChunk)
            .join(Document)
            .filter(Document.filename == safe_name)
            .count()
        )

        results = retrieve_relevant_chunks(
            db,
            safe_name,
            request.question,
            request.top_k,
        )

        return {
            "filename": safe_name,
            "question": request.question,
            "total_chunks_searched": total_chunks,
            "results": results,
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Search failed: {str(error)}",
        )


# Semantic Search - All PDFs
@app.post("/search/multi")
def search_all_documents(
    request: MultiSearchRequest,
    db: Session = Depends(get_db),
):
    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured.",
        )

    try:
        total_chunks = db.query(DocumentChunk).count()

        if total_chunks == 0:
            raise HTTPException(
                status_code=404,
                detail="No document chunks found. Upload PDFs first.",
            )

        results = retrieve_chunks_from_all_documents(
            db,
            request.question,
            request.top_k,
        )

        return {
            "question": request.question,
            "total_chunks_searched": total_chunks,
            "results": results,
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Multi-document search failed: {str(error)}",
        )


# RAG Chat - Single PDF
@app.post("/chat")
def chat_with_document(
    request: ChatRequest,
    db: Session = Depends(get_db),
):
    safe_name = Path(request.filename).name

    if not get_document_by_filename(db, safe_name):
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured.",
        )

    try:
        relevant_chunks = retrieve_relevant_chunks(
            db,
            safe_name,
            request.question,
            request.top_k,
        )

        if not relevant_chunks:
            raise HTTPException(
                status_code=404,
                detail="No relevant document content found.",
            )

        document_context = ""

        for chunk in relevant_chunks:
            document_context += (
                f"\n[Chunk ID: {chunk['chunk_id']}]\n"
                f"{chunk['text']}\n"
            )

        conversation_history = prepare_conversation_history(
            request.history
        )

        prompt = f"""
You are DocuMind-AI, an intelligent document assistant.

Answer using only the relevant information in the document context.

Instructions:
1. Give clear and accurate answers.
2. Do not invent information.
3. If the answer is unavailable, say so clearly.
4. Mention source chunk IDs like [Chunk 2].
5. Use conversation history only for understanding follow-up questions.
6. Do not treat previous assistant answers as document evidence.

Document Context:
{document_context}

Previous Conversation:
{conversation_history}

Current Question:
{request.question}
"""

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )

        return {
            "answer": response.text,
            "filename": safe_name,
            "retrieved_chunks": len(relevant_chunks),
            "sources": [
                {
                    "chunk_id": chunk["chunk_id"],
                    "similarity_score": chunk["similarity_score"],
                }
                for chunk in relevant_chunks
            ],
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"RAG chat failed: {str(error)}",
        )


# RAG Chat - All PDFs
@app.post("/chat/multi")
def chat_with_all_documents(
    request: MultiChatRequest,
    db: Session = Depends(get_db),
):
    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured.",
        )

    try:
        total_documents = db.query(Document).count()

        if total_documents == 0:
            raise HTTPException(
                status_code=404,
                detail="No documents found. Upload PDFs first.",
            )

        relevant_chunks = retrieve_chunks_from_all_documents(
            db,
            request.question,
            request.top_k,
        )

        if not relevant_chunks:
            raise HTTPException(
                status_code=404,
                detail="No relevant document content found.",
            )

        document_context = ""

        for chunk in relevant_chunks:
            document_context += (
                f"\n[Document: {chunk['filename']}]"
                f"\n[Chunk ID: {chunk['chunk_id']}]"
                f"\n{chunk['text']}\n"
            )

        conversation_history = prepare_conversation_history(
            request.history
        )

        prompt = f"""
You are DocuMind-AI, an intelligent multi-document assistant.

Answer the user's question using only the provided document context.

Instructions:
1. Give clear and accurate answers.
2. You can combine information from different PDFs.
3. Do not invent information.
4. If the answer is unavailable, say so clearly.
5. Mention the document filename and chunk ID for your sources.
6. Use conversation history only to understand follow-up questions.
7. Do not treat previous assistant answers as document evidence.
8. If documents provide different information, explain the difference.

Relevant Context From Multiple Documents:
{document_context}

Previous Conversation:
{conversation_history}

Current Question:
{request.question}

Provide a helpful answer with document and chunk references.
"""

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )

        return {
            "answer": response.text,
            "total_documents": total_documents,
            "retrieved_chunks": len(relevant_chunks),
            "sources": [
                {
                    "filename": chunk["filename"],
                    "chunk_id": chunk["chunk_id"],
                    "similarity_score": chunk["similarity_score"],
                }
                for chunk in relevant_chunks
            ],
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Multi-document RAG chat failed: {str(error)}",
        )
