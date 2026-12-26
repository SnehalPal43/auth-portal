from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator

MAX_PASSWORD_BYTES = 72


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        trimmed = value.strip()
        if len(trimmed) < 2:
            raise ValueError("Name must be at least 2 characters long.")
        if len(trimmed) > 100:
            raise ValueError("Name must be 100 characters or fewer.")
        return trimmed

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        if len(value.encode("utf-8")) > MAX_PASSWORD_BYTES:
            raise ValueError("Password must be 72 bytes or fewer.")
        return value


class UserLogin(BaseModel):
    email: EmailStr
    password: str

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("password")
    @classmethod
    def validate_password_required(cls, value: str) -> str:
        if not value:
            raise ValueError("Password is required.")
        return value


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    profile_image: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardSummary(BaseModel):
    account_status: str
    auth_method: str
    profile_image_status: str


class DashboardResponse(BaseModel):
    message: str
    user: UserResponse
    summary: DashboardSummary


class UserMediaResponse(BaseModel):
    id: int
    user_id: int
    url: str
    media_type: str
    original_filename: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
