# backend/schemas/location.py

from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional
from datetime import datetime
import uuid
from .site import Site


class LocationFloorplanBase(BaseModel):
    id: uuid.UUID
    location_id: uuid.UUID
    file_path: str


class LocationFloorplanCreate(LocationFloorplanBase):
    tenant_id: uuid.UUID


class LocationFloorplanRead(LocationFloorplanBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PositionUpdate(BaseModel):
    map_x: float
    map_y: float


def _blank_to_none(value):
    """A blank text means "no value": the code must be unique, so many blank codes would clash."""
    if isinstance(value, str) and not value.strip():
        return None
    return value


class LocationCreate(BaseModel):
    site_id: uuid.UUID
    area_id: Optional[uuid.UUID] = None
    name: str = Field(..., max_length=255, description="Location name")
    code: Optional[str] = Field(None, max_length=50, description="Location code")
    # optional, like the column and the Create form
    description: Optional[str] = Field(None, max_length=10000, description="Location description")
    notes: Optional[str] = Field(None, max_length=10000, description="Notes")

    _clean_code = field_validator("code", "description", "notes", mode="before")(_blank_to_none)


class LocationUpdate(BaseModel):
    site_id: Optional[uuid.UUID] = None
    area_id: Optional[uuid.UUID] = None
    name: Optional[str] = Field(None, max_length=255, description="Location name")
    code: Optional[str] = Field(None, max_length=50, description="Location code")
    description: Optional[str] = Field(None, max_length=10000, description="Location description")
    notes: Optional[str] = Field(None, max_length=10000, description="Notes")

    _clean_code = field_validator("code", "description", "notes", mode="before")(_blank_to_none)


class Location(LocationCreate):
    description: Optional[str] = Field(None, max_length=10000, description="Location description")
    id: uuid.UUID
    tenant_id: uuid.UUID
    updated_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class LocationRead(LocationCreate):
    # The DB column is nullable (imports and the API update schema leave it empty),
    # so reading must not fail when it is missing.
    description: Optional[str] = Field(None, max_length=10000, description="Location description")
    id: uuid.UUID
    tenant_id: uuid.UUID
    updated_at: Optional[datetime] = None
    created_at: datetime
    floorplan: Optional[LocationFloorplanRead] = None
    site: Optional[Site] = None
    area_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
