"""Pydantic request/response schemas."""
from __future__ import annotations

import re
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.security import _clean_html, _sanitize


class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=50)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        v = _sanitize(v, 150) or ""
        if "@" not in v:
            raise ValueError("Email manzili noto'g'ri")
        return v.lower()

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        cleaned = re.sub(r"\s", "", v)
        if not re.fullmatch(r"\+?\d{7,15}", cleaned):
            raise ValueError("Telefon raqami noto'g'ri")
        return cleaned


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str]
    telegram_id: Optional[str]
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class ShopBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    slug: str = Field(..., min_length=2, max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    logo_url: Optional[str] = Field(None, max_length=500)
    currency: str = Field(default="UZS", max_length=10)
    theme: str = Field(default="indigo", max_length=30)
    contact_phone: Optional[str] = Field(None, max_length=50)
    contact_telegram: Optional[str] = Field(None, max_length=100)

    @field_validator("slug", mode="before")
    @classmethod
    def slugify(cls, v: str) -> str:
        v = _sanitize(v, 150) or ""
        return re.sub(r"[^a-z0-9-]", "-", v.lower()).strip("-")

    @field_validator("description", mode="before")
    @classmethod
    def clean_desc(cls, v: Optional[str]) -> Optional[str]:
        return _clean_html(_sanitize(v, 2000))


class ShopCreate(ShopBase):
    pass


class ShopResponse(ShopBase):
    id: int
    owner_id: int
    is_active: int
    created_at: datetime
    updated_at: Optional[datetime]
    model_config = ConfigDict(from_attributes=True)


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    sort_order: int = Field(default=0, ge=0)


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    id: int
    shop_id: int
    model_config = ConfigDict(from_attributes=True)


class ProductBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    price: float = Field(..., gt=0, le=1_000_000_000_000)
    currency: str = Field(default="UZS", max_length=10)
    image_url: Optional[str] = Field(None, max_length=500)
    stock: int = Field(default=0, ge=0)
    category_id: Optional[int] = None

    @field_validator("description", mode="before")
    @classmethod
    def clean_desc(cls, v: Optional[str]) -> Optional[str]:
        return _clean_html(_sanitize(v, 2000))


class ProductCreate(ProductBase):
    pass


class ProductResponse(ProductBase):
    id: int
    shop_id: int
    is_active: int
    category: Optional[CategoryResponse] = None
    created_at: datetime
    updated_at: Optional[datetime]
    model_config = ConfigDict(from_attributes=True)


class ProductFilter(BaseModel):
    q: Optional[str] = None
    category_id: Optional[int] = None
    skip: int = 0
    limit: int = 50


class OrderItemCreate(BaseModel):
    product_id: int = Field(..., ge=1)
    quantity: int = Field(..., ge=1, le=999)


class OrderCreate(BaseModel):
    shop_id: int = Field(..., ge=1)
    items: List[OrderItemCreate] = Field(..., min_length=1)
    customer_name: Optional[str] = Field(None, max_length=150)
    customer_phone: Optional[str] = Field(None, max_length=50)
    customer_telegram_id: Optional[str] = Field(None, max_length=50)
    delivery_address: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

    @field_validator("customer_phone", mode="before")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        cleaned = re.sub(r"\s", "", v)
        if not re.fullmatch(r"\+?\d{7,15}", cleaned):
            raise ValueError("Telefon raqami noto'g'ri")
        return cleaned

    @field_validator("notes", "delivery_address", mode="before")
    @classmethod
    def clean_text(cls, v: Optional[str]) -> Optional[str]:
        return _clean_html(_sanitize(v, 1000))


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: float
    product: Optional[ProductResponse] = None
    model_config = ConfigDict(from_attributes=True)


class OrderResponse(BaseModel):
    id: int
    shop_id: int
    customer_name: Optional[str]
    customer_phone: Optional[str]
    customer_telegram_id: Optional[str]
    status: str
    total: float
    delivery_address: Optional[str]
    notes: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    items: List[OrderItemResponse] = []
    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: str = Field(..., pattern=r"^(pending|confirmed|shipped|cancelled)$")


class PublicShopResponse(ShopResponse):
    categories: List[CategoryResponse] = []
    products: List[ProductResponse] = []
