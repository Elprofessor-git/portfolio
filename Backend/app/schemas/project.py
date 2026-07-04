import uuid
from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator

from app.utils.sanitize import sanitize_url


class TechCategory(str, Enum):
    frontend = "frontend"
    backend = "backend"
    database = "database"
    devops = "devops"
    other = "other"


class ProjectStatusEnum(str, Enum):
    live = "live"
    wip = "wip"
    archived = "archived"


class TechStack(BaseModel):
    name: str
    category: TechCategory
    icon: Optional[str] = None


class ProjectImageSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    url: str
    alt: Optional[str] = None
    caption: Optional[str] = None
    sort_order: int = 0


class ProjectBase(BaseModel):
    title: str
    tagline: Optional[str] = None
    description: Optional[str] = None
    status: ProjectStatusEnum = ProjectStatusEnum.wip
    cover_url: Optional[str] = None
    github_url: Optional[str] = None
    demo_url: Optional[str] = None
    tags: list[str] = []
    stack: list[TechStack] = []

    @field_validator("github_url", mode="before")
    @classmethod
    def validate_github_url(cls, v: str | None) -> str | None:
        result = sanitize_url(v, github_only=True)
        if v and result is None:
            raise ValueError("github_url doit être une URL https:// vers github.com ou gitlab.com")
        return result

    @field_validator("demo_url", mode="before")
    @classmethod
    def validate_demo_url(cls, v: str | None) -> str | None:
        result = sanitize_url(v)
        if v and result is None:
            raise ValueError("demo_url doit être une URL https:// valide")
        return result


class ProjectCreate(ProjectBase):
    slug: Optional[str] = None  # generated from title by the service if omitted
    content: Optional[str] = None


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    tagline: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    status: Optional[ProjectStatusEnum] = None
    cover_url: Optional[str] = None
    github_url: Optional[str] = None
    demo_url: Optional[str] = None
    tags: Optional[list[str]] = None
    stack: Optional[list[TechStack]] = None

    @field_validator("github_url", mode="before")
    @classmethod
    def validate_github_url(cls, v: str | None) -> str | None:
        result = sanitize_url(v, github_only=True)
        if v and result is None:
            raise ValueError("github_url doit être une URL https:// vers github.com ou gitlab.com")
        return result

    @field_validator("demo_url", mode="before")
    @classmethod
    def validate_demo_url(cls, v: str | None) -> str | None:
        result = sanitize_url(v)
        if v and result is None:
            raise ValueError("demo_url doit être une URL https:// valide")
        return result


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    content: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    images: list[ProjectImageSchema] = []


class ProjectListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    title: str
    tagline: Optional[str] = None
    cover_url: Optional[str] = None
    tags: list[str] = []
    stack: list[TechStack] = []
    status: ProjectStatusEnum
    created_at: datetime
    updated_at: Optional[datetime] = None
