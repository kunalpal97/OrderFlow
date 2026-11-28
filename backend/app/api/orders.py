"""Order API routes."""
import math
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.db.database import get_db
from app.models.order import OrderStatus
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderListPage,
    OrderListResponse,
    OrderStatusUpdate,
    DashboardStats,
)
from app.services import order_service

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("/", response_model=OrderResponse, status_code=201)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    """Create a new order. Atomically checks and deducts stock."""
    order = order_service.create_order(db, payload)
    return OrderResponse.from_orm(order)


@router.get("/", response_model=OrderListPage)
def list_orders(
    search: Optional[str] = Query(None, description="Search by order reference"),
    status: Optional[OrderStatus] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List orders with optional search and status filter."""
    orders, total = order_service.list_orders(db, search, status, page, page_size)
    total_pages = math.ceil(total / page_size) if total else 1
    return OrderListPage(
        items=[
            OrderListResponse(
                id=o.id,
                reference=o.reference,
                status=o.status,
                total=o.total,
                item_count=len(o.items),
                created_at=o.created_at,
                updated_at=o.updated_at,
            )
            for o in orders
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/stats/dashboard", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)):
    """Aggregate stats for the dashboard overview."""
    return order_service.get_dashboard_stats(db)


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    """Get full order detail including items and status history."""
    order = order_service.get_order_by_id(db, order_id)
    return OrderResponse.from_orm(order)


@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
):
    """
    Transition order status. Server enforces the state machine:
      Placed → Packed → Shipped (terminal)
      Placed → Cancelled (terminal)
      Packed → Cancelled (terminal)
    Any other transition is rejected with 422.
    """
    order = order_service.update_order_status(db, order_id, payload)
    return OrderResponse.from_orm(order)
