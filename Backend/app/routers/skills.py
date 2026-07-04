import uuid
from collections import defaultdict
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import JSONResponse
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import AdminRequired
from app.models.skill import Skill
from app.schemas.skill import SkillCreate, SkillResponse

router = APIRouter(prefix="/skills", tags=["Skills"])


@router.get("", response_model=Dict[str, List[SkillResponse]])
async def list_skills(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Skill).order_by(Skill.sort_order.asc())
    )
    skills = result.scalars().all()

    grouped: Dict[str, List[SkillResponse]] = defaultdict(list)
    for skill in skills:
        key = skill.category or "other"
        grouped[key].append(SkillResponse.model_validate(skill))

    return JSONResponse(
        content={k: [s.model_dump(mode="json") for s in v] for k, v in grouped.items()},
        headers={"Cache-Control": "public, max-age=86400"},
    )


@router.post("", response_model=SkillResponse, status_code=201)
async def create_skill(
    body: SkillCreate,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    async with db.begin():
        skill = Skill(
            name=body.name,
            category=body.category.value if body.category else None,
            level=body.level,
            icon=body.icon,
            sort_order=body.sort_order,
        )
        db.add(skill)
        await db.flush()
        response = SkillResponse.model_validate(skill)

    return response


@router.put("/{skill_id}", response_model=SkillResponse)
async def update_skill(
    skill_id: uuid.UUID,
    body: SkillCreate,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    async with db.begin():
        result = await db.execute(select(Skill).where(Skill.id == skill_id))
        skill = result.scalar_one_or_none()
        if skill is None:
            raise HTTPException(status_code=404, detail="Compétence non trouvée")

        skill.name = body.name
        skill.category = body.category.value if body.category else None
        skill.level = body.level
        skill.icon = body.icon
        skill.sort_order = body.sort_order

        await db.flush()
        response = SkillResponse.model_validate(skill)

    return response


@router.delete("/{skill_id}", status_code=204)
async def delete_skill(
    skill_id: uuid.UUID,
    _: AdminRequired,
    db: AsyncSession = Depends(get_db),
):
    async with db.begin():
        result = await db.execute(
            select(Skill.id).where(Skill.id == skill_id)
        )
        if result.scalar_one_or_none() is None:
            raise HTTPException(status_code=404, detail="Compétence non trouvée")

        await db.execute(delete(Skill).where(Skill.id == skill_id))

    return Response(status_code=204)
