from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
import uuid


class LineBase(BaseModel):
    name: str = Field(..., max_length=255, description="Line name")
    code: str = Field(..., max_length=50, description="Line code")
    line_type: Optional[str] = Field(None, max_length=100, description="Line type")
    notes: Optional[str] = Field(None, description="Line notes")


class LineCreate(LineBase):
    site_id: uuid.UUID = Field(..., description="Site ID")
    area_id: Optional[uuid.UUID] = Field(None, description="Area ID")


class LineUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    code: Optional[str] = Field(None, max_length=50)
    line_type: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = None
    site_id: Optional[uuid.UUID] = None
    area_id: Optional[uuid.UUID] = None


class LineRead(LineBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    site_id: uuid.UUID
    area_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class LineList(BaseModel):
    id: uuid.UUID
    name: str
    code: str
    line_type: Optional[str] = None
    site_id: uuid.UUID
    site_name: Optional[str] = None
    area_id: Optional[uuid.UUID] = None
    area_name: Optional[str] = None
    asset_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
