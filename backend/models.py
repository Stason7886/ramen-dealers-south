from datetime import datetime, timezone
from typing import Annotated, Literal
from uuid import UUID
import re
from bson import ObjectId
from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field, field_validator

PyObjectId = Annotated[str, BeforeValidator(str)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: PyObjectId = Field(default_factory=lambda: str(ObjectId()), alias="_id")

    def to_mongo(self):
        doc = self.model_dump(by_alias=True)
        doc["_id"] = ObjectId(self.id)
        return doc

    @classmethod
    def from_mongo(cls, doc):
        return cls.model_validate(doc)


class LeadIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    request_id: UUID
    name: str = Field(min_length=2, max_length=100)
    company: str = Field(min_length=2, max_length=160)
    phone: str = Field(min_length=7, max_length=30)
    email: EmailStr
    business_type: Literal["restaurant", "cafe", "shop", "distributor", "other"]
    comment: str = Field(default="", max_length=2000)
    product: Literal["ramen", "udon", "soba", "egg"] | None = None
    consent: Literal[True]
    website: str = Field(default="", max_length=200)

    @field_validator("phone")
    @classmethod
    def valid_phone(cls, value):
        if not re.fullmatch(r"[+\d()\s-]+", value) or not 7 <= len(re.sub(r"\D", "", value)) <= 15:
            raise ValueError("Укажите корректный номер телефона")
        return value


class Lead(BaseDocument):
    request_id: str
    name: str
    company: str
    phone: str
    email: str
    business_type: str
    comment: str = ""
    product: str | None = None
    consent: bool
    status: Literal["new", "in_progress", "closed"] = "new"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    notification_status: Literal["pending", "accepted", "failed"] = "pending"
    notification_id: str | None = None


class Member(BaseDocument):
    user_id: str
    email: str = ""
    name: str = ""
    role: str = "member"
    env: str


class StatusIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["new", "in_progress", "closed"]


class RateBucket(BaseDocument):
    key: str
    count: int = 0
    expires_at: datetime
