# Backend Notes — How Everything Works

This guide explains every part of the `backend/` codebase in simple words: what each file does, what problems were solved, and why it was designed this way.

---

## 1. Folder Structure

```
backend/
├── app/
│   ├── main.py                  # App startup, CORS, static files, routes
│   ├── db/
│   │   ├── database.py          # DB engine, session factory, get_db dependency
│   │   └── seed.py              # Initial 8-product catalogue + image sync
│   ├── models/
│   │   ├── product.py           # Product table + in_stock / low_stock helpers
│   │   └── order.py             # Order, OrderItem, OrderStatusLog + transition rules
│   ├── schemas/
│   │   ├── product.py           # Request/response shapes for products
│   │   └── order.py             # Request/response shapes + validation for orders
│   ├── services/
│   │   └── order_service.py     # All business logic (stock, state machine, stats)
│   └── api/
│       ├── products.py          # /api/v1/products endpoints
│       └── orders.py            # /api/v1/orders endpoints
├── static/products/             # Local product images served at /static/products/
├── tests/
│   ├── conftest.py              # In-memory SQLite setup for fast isolated tests
│   └── test_orders.py           # 22 automated tests
├── Dockerfile                   # Multi-stage production container (non-root)
└── requirements.txt             # Production Python dependencies
```

---

## 2. Core Problems Solved (In Simple Words)

### Problem 1: Partial Orders / Overselling Stock
**What could go wrong:** Suppose a customer orders 2× Product A (stock 5) and 1× Product B (stock 0). If you deduct Product A first and fail on Product B later, Product A loses stock even though the order failed. Also, if two staff members order the last 1 unit at the exact same time, stock could go negative.

**How we solved it (`app/services/order_service.py` → `create_order`):**
1. **Validate all items first:** We check every product's availability before changing anything. If any item is short, we immediately return `422 Unprocessable Entity` listing all problems, and touch nothing.
2. **Atomic conditional SQL `UPDATE`:** When deducting stock, we run:
   ```sql
   UPDATE products SET stock = stock - qty WHERE id = :id AND stock >= :qty
   ```
   If `rowcount != 1` (meaning someone else bought the last unit milliseconds earlier), we call `db.rollback()` and return `409 Conflict`. Either **all** items succeed together, or **none** change.

---

### Problem 2: Skipped or Invalid Order Status Changes
**What could go wrong:** A buggy UI or direct API call could jump straight from `Placed` to `Shipped` (skipping `Packed`), move backwards (`Shipped → Placed`), or cancel an already-shipped order.

**How we solved it (`app/models/order.py` + `app/services/order_service.py`):**
- We defined a strict transition map on the server:
  ```python
  VALID_TRANSITIONS = {
      OrderStatus.PLACED: {OrderStatus.PACKED, OrderStatus.CANCELLED},
      OrderStatus.PACKED: {OrderStatus.SHIPPED, OrderStatus.CANCELLED},
      OrderStatus.SHIPPED: set(),    # terminal
      OrderStatus.CANCELLED: set(),  # terminal
  }
  ```
- Every `PATCH /api/v1/orders/{id}/status` request checks this map on the server. Invalid transitions are rejected with `422 Unprocessable Entity` regardless of what the UI sends.

---

### Problem 3: Double-Restoring Stock on Repeated Cancellation
**What could go wrong:** If someone clicks "Cancel" twice (or a network retry sends the cancel request again), stock could be added back twice (e.g., 5 → 3 → 5 → 7).

**How we solved it (`update_order_status`):**
- Before restoring stock, we check `if current == new_status: return order`.
- Because `CANCELLED → CANCELLED` returns early without running the stock restoration loop, stock is restored **exactly once**.

---

### Problem 4: Tracking History & Persisting Data Across Restarts
**How we solved it:**
- Every order creation and status change writes a row to `order_status_logs` (`from_status`, `to_status`, `note`, `changed_at`), giving staff a full audit timeline.
- Using SQLite (`fynd_orders.db`) by default (and PostgreSQL via `DATABASE_URL` when configured), all orders, items, logs, and stock levels survive server restarts.

---

### Problem 5: Serving Local Product Images Cleanly
**How we solved it (`app/main.py` + `app/db/seed.py`):**
- `app.mount("/static", StaticFiles(...))` serves files from `backend/static/`.
- `seed_products()` populates the 8 products on startup and automatically syncs `image_url` (e.g., `/static/products/headphone.png`) for existing SKUs without wiping existing orders.

---

## 3. API Endpoints Quick Reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Container & uptime health check |
| `GET` | `/api/v1/products/` | List active products with `in_stock` & `low_stock` flags |
| `GET` | `/api/v1/products/{id}` | Get single product details |
| `POST` | `/api/v1/orders/` | Create order (atomic stock deduction) |
| `GET` | `/api/v1/orders/` | List orders (supports `search`, `status`, `page`, `page_size`) |
| `GET` | `/api/v1/orders/{id}` | Full order detail with line items & status timeline |
| `PATCH` | `/api/v1/orders/{id}/status` | Transition status (`packed`, `shipped`, `cancelled`) |
| `GET` | `/api/v1/orders/stats/dashboard` | Order counts by status, total/today revenue, low-stock count |
