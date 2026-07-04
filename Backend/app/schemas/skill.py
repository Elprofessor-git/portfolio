import uuid
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SkillCategoryEnum(str, Enum):
    frontend = "frontend"
    backend = "backend"
    database = "database"
    devops = "devops"
    other = "other"


class SkillCreate(BaseModel):
    name: str
    category: Optional[SkillCategoryEnum] = None
    level: Optional[int] = Field(default=None, ge=1, le=5)
    icon: Optional[str] = None
    sort_order: int = 0


class SkillResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    category: Optional[SkillCategoryEnum] = None
    level: Optional[int] = None
    icon: Optional[str] = None
    sort_order: int
