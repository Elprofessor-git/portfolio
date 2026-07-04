from typing import Annotated, Generic, List, TypeVar

from fastapi import Depends, Header, Query
from pydantic import BaseModel

from app.config import settings
from app.exceptions import AdminUnauthorized
from app.schemas.project import ProjectStatusEnum

T = TypeVar("T")


class PaginationParams:
    def __init__(
        self,
        limit: int = Query(default=12, ge=1, le=100),
        offset: int = Query(default=0, ge=0),
    ) -> None:
        self.limit = limit
        self.offset = offset


Pagination = Annotated[PaginationParams, Depends(PaginationParams)]


class ProjectFilters:
    def __init__(
        self,
        status: ProjectStatusEnum | None = Query(default=None),
        tags: list[str] | None = Query(default=None),
        search: str | None = Query(default=None, max_length=100),
    ) -> None:
        self.status = status
        self.tags = tags
        self.search = search


Filters = Annotated[ProjectFilters, Depends(ProjectFilters)]


async def require_admin(
    x_api_key: str = Header(alias="X-API-Key"),
) -> None:
    if x_api_key != settings.ADMIN_API_KEY:
        raise AdminUnauthorized()


AdminRequired = Annotated[None, Depends(require_admin)]


async def require_rag_key(
    x_api_key: str = Header(alias="X-API-Key"),
) -> None:
    if not settings.RAG_API_KEY or x_api_key != settings.RAG_API_KEY:
        raise AdminUnauthorized()


RagKeyRequired = Annotated[None, Depends(require_rag_key)]


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    limit: int
    offset: int
    has_more: bool

    @classmethod
    def build(
        cls,
        items: List[T],
        total: int,
        pagination: PaginationParams,
    ) -> "PaginatedResponse[T]":
        return cls(
            items=items,
            total=total,
            limit=pagination.limit,
            offset=pagination.offset,
            has_more=pagination.offset + len(items) < total,
        )
