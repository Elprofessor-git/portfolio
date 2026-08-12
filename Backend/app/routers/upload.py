import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import AdminRequired
from app.middleware.rate_limiter import limiter
from app.models.project_image import ProjectImage
from app.services.storage_service import StorageError, storage

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/upload", tags=["upload"])


# ── Schemas ───────────────────────────────────────────────────────────────────


class PresignRequest(BaseModel):
    filename: str
    content_type: str
    folder: str = "projects"


class PresignedUploadResponse(BaseModel):
    url: str
    fields: dict
    key: str
    public_url: str


class ConfirmRequest(BaseModel):
    key: str
    project_id: uuid.UUID | None = None
    alt: str | None = None
    caption: str | None = None


class ConfirmResponse(BaseModel):
    url: str
    image_id: str | None = None


class ProjectImageListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    alt: str | None = None
    caption: str | None = None
    sort_order: int = 0


# ── Endpoints ─────────────────────────────────────────────────────────────────


# ⚠️ /list DOIT être déclaré avant /{key:path} (même logique que /tags vs /{slug})
@router.get("/list", response_model=list[ProjectImageListItem])
async def list_uploads(
    project_id: uuid.UUID = Query(...),
    _: AdminRequired = None,
    db: AsyncSession = Depends(get_db),
) -> list[ProjectImageListItem]:
    result = await db.execute(
        select(ProjectImage)
        .where(ProjectImage.project_id == project_id)
        .order_by(ProjectImage.sort_order)
    )
    return list(result.scalars().all())


@router.post("/presign", response_model=PresignedUploadResponse)
@limiter.limit("20/hour")
async def presign_upload(
    request: Request,
    body: PresignRequest,
    _: AdminRequired = None,
) -> PresignedUploadResponse:
    try:
        result = await storage.generate_presigned_upload(
            filename=body.filename,
            content_type=body.content_type,
            folder=body.folder,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except StorageError as exc:
        logger.error("Presign Supabase error: %s", exc)
        raise HTTPException(status_code=502, detail="Erreur stockage")
    return PresignedUploadResponse(
        url=result.url,
        fields=result.fields,
        key=result.key,
        public_url=result.public_url,
    )


@router.post("/confirm", response_model=ConfirmResponse)
async def confirm_upload(
    body: ConfirmRequest,
    _: AdminRequired = None,
    db: AsyncSession = Depends(get_db),
) -> ConfirmResponse:
    try:
        if not await storage.object_exists(body.key):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Fichier introuvable dans le stockage",
            )
    except StorageError as exc:
        logger.error("Supabase object_exists error for key=%s: %s", body.key, exc)
        raise HTTPException(status_code=502, detail="Erreur stockage")

    public_url = storage.get_public_url(body.key)
    image_id: str | None = None

    if body.project_id is not None:
        image = ProjectImage(
            project_id=body.project_id,
            url=public_url,
            alt=body.alt,
            caption=body.caption,
        )
        db.add(image)
        await db.commit()
        await db.refresh(image)
        image_id = str(image.id)

    return ConfirmResponse(url=public_url, image_id=image_id)


@router.delete("/{key:path}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_upload(
    key: str,
    _: AdminRequired = None,
    db: AsyncSession = Depends(get_db),
) -> None:
    await storage.delete_file(key)

    public_url = storage.get_public_url(storage.extract_key(key))
    result = await db.execute(
        select(ProjectImage).where(ProjectImage.url == public_url)
    )
    image = result.scalar_one_or_none()
    if image is not None:
        await db.delete(image)
        await db.commit()
