import uuid
from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field, model_validator


class MessageRole(str, Enum):
    user = "user"
    assistant = "assistant"


class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    session_id: str
    history: list[dict] = Field(default_factory=list, max_length=10)


class ChatMessage(BaseModel):
    role: MessageRole
    content: str


# ─── Chat log ─────────────────────────────────────────────────────────────────

class ChatLogCreate(BaseModel):
    session_id: str = Field(..., max_length=100)
    query: str = Field(..., min_length=1, max_length=500)
    response: str
    chunks_used: list[Any] = Field(default_factory=list)
    response_time_ms: int | None = Field(default=None, ge=0)


class ChatLogResponse(BaseModel):
    id: uuid.UUID
    query: str
    response: str | None = None
    created_at: datetime
    sources: list[Any] = Field(default_factory=list)


# ─── RAG debug search ─────────────────────────────────────────────────────────

class SearchStrategy(str, Enum):
    basic   = "basic"
    hybrid  = "hybrid"
    project = "project"


class SearchRequest(BaseModel):
    query:        str            = Field(..., min_length=1, max_length=500)
    top_k:        int            = Field(default=5, ge=1, le=20)
    threshold:    float          = Field(default=0.35, ge=0.0, le=1.0)
    strategy:     SearchStrategy = Field(default=SearchStrategy.basic)
    project_slug: str | None     = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def slug_required_for_project(self) -> "SearchRequest":
        if self.strategy == SearchStrategy.project and not self.project_slug:
            raise ValueError("project_slug est requis quand strategy='project'")
        return self


class SearchChunkResult(BaseModel):
    rank:          int
    score:         float
    project_title: str
    project_slug:  str
    section:       str | None
    text_preview:  str
    char_count:    int


class SearchDebugResponse(BaseModel):
    query:          str
    strategy:       str
    embedding_dim:  int
    chunks_found:   int
    embed_time_ms:  float
    search_time_ms: float
    total_time_ms:  float
    chunks:         list[SearchChunkResult]
