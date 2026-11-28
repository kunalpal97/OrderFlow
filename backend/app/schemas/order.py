"""Pydantic schemas for orders."""
from __future__ import annotations
from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel, ConfigDict, field_validator
from app.models.order import OrderStatus


class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int

    @field_validator("quantity")
    @classmethod
    def quantity_must_be_positive(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("Quantity must be at least 1")
        return v


class OrderCreate(BaseModel):
    items: list[OrderItemCreate]
    notes: str | None = None

    @field_validator("items")
    @classmethod
    def items_must_not_be_empty(cls, v: list) -> list:
        if not v:
            raise ValueError("Order must contain at least one item")
        return v


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str = ""
    product_sku: str = ""
    quantity: int
    unit_price: Decimal
    subtotal: Decimal

    @classmethod
    def from_orm_item(cls, item) -> "OrderItemResponse":
        return cls(
            id=item.id,
            product_id=item.product_id,
            product_name=item.product.name if item.product else "",
            product_sku=item.product.sku if item.product else "",
            quantity=item.quantity,
            unit_price=item.unit_price,
            subtotal=item.subtotal,
        )


class StatusLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    from_status: OrderStatus | None
    to_status: OrderStatus
    note: str | None
    changed_at: datetime


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    status: OrderStatus
    total: Decimal
    notes: str | None
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemResponse] = []
    status_logs: list[StatusLogResponse] = []

    @classmethod
    def from_orm(cls, order) -> "OrderResponse":
        return cls(
            id=order.id,
            reference=order.reference,
            status=order.status,
            total=order.total,
            notes=order.notes,
            created_at=order.created_at,
            updated_at=order.updated_at,
            items=[OrderItemResponse.from_orm_item(i) for i in order.items],
            status_logs=[
                StatusLogResponse(
                    from_status=log.from_status,
                    to_status=log.to_status,
                    note=log.note,
                    changed_at=log.changed_at,
                )
                for log in order.status_logs
            ],
        )


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    status: OrderStatus
    total: Decimal
    item_count: int
    created_at: datetime
    updated_at: datetime


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
    note: str | None = None


class OrderListPage(BaseModel):
    items: list[OrderListResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DashboardStats(BaseModel):
    total_orders: int
    placed: int
    packed: int
    shipped: int
    cancelled: int
    total_revenue: Decimal
    today_revenue: Decimal
    today_orders: int
    low_stock_products: int
