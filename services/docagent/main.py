"""Internal document service adapted from the teammate's DocAgent prototype."""

import asyncio
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask

from agents.chat_agent import chat_with_document
from agents.restructure_agent import restructure_document
from models.schemas import AnalysisRequest, ChatRequest, ChatResponse, CorrectionRequest, ExportRequest
from services.document_service import extract_text
from services.export_service import export_docx, export_pdf, export_txt
from services.llm_service import ProviderUnavailable
from workflows.document_workflow import correct_document, process_document

app = FastAPI(title="NOMAD DocAgent internal API", docs_url=None, redoc_url=None)
MAX_FILE = 10 * 1024 * 1024
MAX_TEXT = 100_000
AI_TIMEOUT = float(os.getenv("DOCAGENT_AI_TIMEOUT_SECONDS", "60"))


def checked_text(value: str) -> str:
    if not value.strip() or len(value) > MAX_TEXT:
        raise HTTPException(413, "Document text must contain 1 to 100000 characters")
    return value


async def ai_call(function, *args):
    if not os.getenv("GEMINI_API_KEY"):
        raise HTTPException(503, "AI provider unavailable: configure GEMINI_API_KEY on the server")
    try:
        return await asyncio.wait_for(asyncio.to_thread(function, *args), timeout=AI_TIMEOUT)
    except (asyncio.TimeoutError, ProviderUnavailable) as exc:
        raise HTTPException(503, "AI provider unavailable or timed out") from exc
    except Exception as exc:
        raise HTTPException(502, "AI provider request failed") from exc


@app.get("/health")
async def health():
    return {"status": "ok", "provider": "configured" if os.getenv("GEMINI_API_KEY") else "unavailable"}


@app.post("/documents/upload-raw")
async def upload_raw(request: Request):
    filename = request.headers.get("x-document-name", "document.txt")
    extension = Path(filename).suffix.lower()
    if extension not in {".txt", ".pdf", ".docx"}:
        raise HTTPException(400, "Supported formats: PDF, DOCX and TXT")
    if request.headers.get("content-length") and int(request.headers["content-length"]) > MAX_FILE:
        raise HTTPException(413, "Document limit is 10 MB")
    content = bytearray()
    async for chunk in request.stream():
        content.extend(chunk)
        if len(content) > MAX_FILE:
            raise HTTPException(413, "Document limit is 10 MB")
    if not content:
        raise HTTPException(400, "Document is empty")
    try:
        with TemporaryDirectory() as directory:
            path = Path(directory) / ("source" + extension)
            path.write_bytes(content)
            text = extract_text(str(path))
        checked_text(text)
    except (ValueError, UnicodeError, OSError) as exc:
        raise HTTPException(400, "Document could not be extracted") from exc
    return {"filename": Path(filename).name, "text": text, "message": "Text extracted. AI has not received this document."}


@app.post("/documents/restructure")
async def restructure(request: AnalysisRequest):
    return {"original_text": request.text, "proposed_text": await ai_call(restructure_document, checked_text(request.text))}


@app.post("/documents/analyze")
async def analyze(request: AnalysisRequest):
    return await ai_call(process_document, checked_text(request.text))


@app.post("/documents/correct")
async def correct(request: CorrectionRequest):
    checked_text(request.text)
    return await ai_call(correct_document, request.text, request.instruction)


@app.post("/documents/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    checked_text(request.text)
    history = [{"question": item.question, "answer": item.answer} for item in (request.history or [])[-5:]]
    answer = await ai_call(chat_with_document, request.text, request.question, history)
    return ChatResponse(answer=answer)


@app.post("/documents/export")
async def export(request: ExportRequest):
    checked_text(request.text)
    filename = f"document_{uuid4().hex}.{request.format}"
    try:
        if request.format == "txt":
            path, media = export_txt(request.text, filename), "text/plain; charset=utf-8"
        elif request.format == "docx":
            path, media = export_docx(request.text, filename), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        else:
            path, media = export_pdf(request.text, filename), "application/pdf"
        return FileResponse(path, filename=filename, media_type=media, background=BackgroundTask(Path(path).unlink, missing_ok=True))
    except Exception as exc:
        raise HTTPException(500, "Document export failed") from exc
