
from pydantic import BaseModel, Field
from typing import List, Optional


class AnalysisRequest(BaseModel):
    text: str = Field(min_length=1)


class CorrectionRequest(BaseModel):
    text: str = Field(min_length=1)
    instruction: str = Field(min_length=1)


class ExportRequest(BaseModel):
    text: str = Field(min_length=1)
    format: str = Field(pattern="^(txt|docx|pdf)$")


class AnalysisResult(BaseModel):
    analysis: str
    quality: str
    consistency: str


class CorrectionResult(BaseModel):
    original_text: str
    corrected_text: str
    explanation: str


class ChatMessage(BaseModel):
    question: str
    answer: str


class ChatRequest(BaseModel):
    text: str = Field(min_length=1)
    question: str = Field(min_length=1)
    history: Optional[List[ChatMessage]] = None


class ChatResponse(BaseModel):
    answer: str
