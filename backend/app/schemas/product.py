"""Pydantic schemas for products."""
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class ProductBase(BaseModel):
    name: str
    sku: str
    description: str | None = None
    price: Decimal
    stock: int
    image_url: str | None = None
    category: str | None = None


class ProductCreate(ProductBase):
    pass


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    in_stock: bool
    low_stock: bool


class StockUpdateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sku: str
    stock: int
    in_stock: bool
    low_stock: bool
