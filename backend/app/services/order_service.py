"""
Order service — all business logic lives here.
Enforces:
  - Atomic stock deduction (whole order or nothing)
  - Exactly-once stock restoration on cancellation
  - Server-side state machine validation

NOTE: SQLite-compatible (no SELECT FOR UPDATE). When migrating to PostgreSQL,
add .with_for_update() to stock/order selects for row-level locking.
"""
from decimal import Decimal
from sqlalchemy.orm import Session
from sqlalchemy import select, func, update
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status
import datetime

from app.models.order import Order, OrderItem, OrderStatusLog, OrderStatus, VALID_TRANSITIONS
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderStatusUpdate, DashboardStats


def create_order(db: Session, payload: OrderCreate) -> Order:
    """
    Atomically:
      1. Verify unique product IDs.
      2. Fetch all required products.
      3. If ANY item is unavailable → raise 422, touch nothing.
      4. Deduct stock, create Order + OrderItems + initial StatusLog.
    """
    product_ids = [i.product_id for i in payload.items]
    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Duplicate product IDs in order. Combine quantities instead.",
        )

    # Fetch all products (sorted for consistent ordering)
    products: dict[int, Product] = {}
    for pid in sorted(product_ids):
        product = db.execute(
            select(Product).where(Product.id == pid, Product.is_active == True)
        ).scalars().first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with id={pid} not found or inactive.",
            )
        products[pid] = product

    # Validate ALL items BEFORE touching anything
    errors = []
    for item_in in payload.items:
        p = products[item_in.product_id]
        if p.stock < item_in.quantity:
            errors.append(
                f"'{p.name}' (SKU: {p.sku}) has {p.stock} units available, "
                f"but {item_in.quantity} requested."
            )

    if errors:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"message": "Insufficient stock — order rejected, no changes made.", "errors": errors},
        )

    # All good — atomically deduct stock (conditional UPDATE prevents overselling under concurrency)
    total = Decimal("0")
    order_items = []
    for item_in in payload.items:
        p = products[item_in.product_id]
        result = db.execute(
            update(Product)
            .where(Product.id == p.id, Product.stock >= item_in.quantity)
            .values(stock=Product.stock - item_in.quantity)
        )
        if result.rowcount != 1:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Stock changed concurrently for '{p.name}'. Please retry.",
            )
        db.expire(p)
        unit_price = Decimal(str(p.price))
        subtotal = unit_price * item_in.quantity
        total += subtotal
        order_items.append(
            OrderItem(
                product_id=p.id,
                quantity=item_in.quantity,
                unit_price=unit_price,
                subtotal=subtotal,
            )
        )

    clean_notes = payload.notes.strip() if payload.notes and payload.notes.strip() else None
    order = Order(
        status=OrderStatus.PLACED,
        total=total,
        notes=clean_notes,
        items=order_items,
    )
    db.add(order)
    db.flush()  # get order.id before adding logs

    log = OrderStatusLog(
        order_id=order.id,
        from_status=None,
        to_status=OrderStatus.PLACED,
        note="Order created",
    )
    db.add(log)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Database integrity error: {exc.orig}",
        )

    db.refresh(order)
    return order


def update_order_status(db: Session, order_id: int, payload: OrderStatusUpdate) -> Order:
    """
    Server-enforced state machine.
    Cancellation also restores stock (exactly once — idempotent guard included).
    """
    order = db.execute(
        select(Order).where(Order.id == order_id)
    ).scalars().first()

    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    current = order.status
    new_status = payload.status

    if current == new_status:
        # Already in the requested state — idempotent, return as-is
        return order

    allowed = VALID_TRANSITIONS.get(current, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "message": f"Transition '{current}' → '{new_status}' is not allowed.",
                "current_status": current,
                "allowed_transitions": [s.value for s in allowed],
            },
        )

    # Restore stock exactly once on cancellation
    if new_status == OrderStatus.CANCELLED:
        for item in order.items:
            product = db.execute(
                select(Product).where(Product.id == item.product_id)
            ).scalars().first()
            if product:
                product.stock += item.quantity

    old_status = order.status
    order.status = new_status

    clean_note = payload.note.strip() if payload.note and payload.note.strip() else None
    log = OrderStatusLog(
        order_id=order.id,
        from_status=old_status,
        to_status=new_status,
        note=clean_note,
    )
    db.add(log)
    db.commit()
    db.refresh(order)
    return order


def get_order_by_id(db: Session, order_id: int) -> Order:
    order = db.execute(
        select(Order).where(Order.id == order_id)
    ).scalars().first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return order


def list_orders(
    db: Session,
    search: str | None,
    status_filter: OrderStatus | None,
    page: int,
    page_size: int,
) -> tuple[list[Order], int]:
    query = select(Order)

    clean_search = search.strip() if search else ""
    if clean_search:
        query = query.where(Order.reference.ilike(f"%{clean_search}%"))
    if status_filter:
        query = query.where(Order.status == status_filter)

    total = db.execute(select(func.count()).select_from(query.subquery())).scalar_one()

    query = (
        query
        .order_by(Order.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    orders = db.execute(query).scalars().all()
    return list(orders), total


def get_dashboard_stats(db: Session) -> DashboardStats:
    today = datetime.datetime.now(datetime.timezone.utc).date()
    start_of_day = datetime.datetime.combine(today, datetime.time.min, tzinfo=datetime.timezone.utc)
    end_of_day = start_of_day + datetime.timedelta(days=1)

    counts = db.execute(
        select(Order.status, func.count(Order.id))
        .group_by(Order.status)
    ).all()
    count_map = {row[0]: row[1] for row in counts}

    total_revenue = db.execute(
        select(func.coalesce(func.sum(Order.total), 0))
        .where(Order.status != OrderStatus.CANCELLED)
    ).scalar_one()

    # Portable range filter (works identically on SQLite and PostgreSQL)
    today_revenue = db.execute(
        select(func.coalesce(func.sum(Order.total), 0))
        .where(
            Order.status != OrderStatus.CANCELLED,
            Order.created_at >= start_of_day,
            Order.created_at < end_of_day,
        )
    ).scalar_one()

    today_orders = db.execute(
        select(func.count(Order.id))
        .where(
            Order.created_at >= start_of_day,
            Order.created_at < end_of_day,
        )
    ).scalar_one()

    low_stock = db.execute(
        select(func.count(Product.id))
        .where(Product.stock > 0, Product.stock <= 2, Product.is_active == True)
    ).scalar_one()

    total_orders = sum(count_map.values())

    return DashboardStats(
        total_orders=total_orders,
        placed=count_map.get(OrderStatus.PLACED, 0),
        packed=count_map.get(OrderStatus.PACKED, 0),
        shipped=count_map.get(OrderStatus.SHIPPED, 0),
        cancelled=count_map.get(OrderStatus.CANCELLED, 0),
        total_revenue=Decimal(str(total_revenue)),
        today_revenue=Decimal(str(today_revenue)),
        today_orders=today_orders,
        low_stock_products=low_stock,
    )
