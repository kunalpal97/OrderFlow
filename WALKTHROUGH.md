# Application Walkthrough — OrderFlow Console

This walkthrough covers the end-to-end staff workflow, from browsing the catalogue and creating orders to fulfilment and cancellation.

---

## 1. Dashboard Overview (`/`)

- Displays live operational metrics auto-refreshing every 15 seconds:
  - **Total Orders** (with today's count)
  - **Total Revenue** (with today's revenue, excluding cancelled orders)
  - **Awaiting Fulfilment** (`Placed` + `Packed` count)
  - **Low Stock Products** (items with `1–2` units remaining)
- Includes a 4-card breakdown by status (`Placed`, `Packed`, `Shipped`, `Cancelled`) and quick navigation buttons to **New Order** and **All Orders**.

---

## 2. Browse Catalogue & Inspect Product Details (`/create`)

- Staff see all active products with live stock badges:
  - **Green:** Normal stock
  - **Orange (`Only X left`):** Low stock (`≤ 2` units)
  - **Red (`Out of Stock`):** `0` units (cannot be added to the bag)
- Use the search bar (name or SKU) and category pills (`All`, `Electronics`, `Furniture`, `Home & Kitchen`, `Sports`) to filter quickly.
- **Product Detail Modal:** Clicking any product card opens a centered modal showing the full-bleed product image, category/SKU breadcrumb, tax-inclusive price, stock badge, description, specifications table, and a quantity selector + **Add to Bag** button.

---

## 3. Multi-Item Order Bag & Atomic Stock Validation

- Adding items updates the sticky **Order Bag** on the right with product thumbnails, unit prices, quantity steppers (capped at available stock), line subtotals, and optional staff notes.
- **Successful Placement:** Clicking **Place Order** atomically deducts stock for all items in one transaction, generates a unique reference (e.g., `ORD-A1B2C3`), and redirects to the Order Detail page.
- **Insufficient Stock Rejection (Atomic Rollback):**
  - If any item in a multi-item order lacks sufficient stock (e.g., `2 × Product A` where stock is `5`, plus `1 × Product B` where stock is `0`), the backend rejects the **entire** order with `422 Unprocessable Entity`, leaves Product A's stock untouched at `5`, and displays the exact item error inside the Order Bag.

---

## 4. Find & Filter Orders (`/orders`)

- Lists all orders sorted newest-first with reference ID, status badge, item count, relative timestamp, and total.
- **Search by Reference:** Debounced search (`350ms`) matches partial or whitespace-padded references (e.g., `ORD-A1B2C3`).
- **Status Filter:** Filter by `All`, `Placed`, `Packed`, `Shipped`, or `Cancelled`, with server-side pagination (`15` per page).

---

## 5. Fulfilment State Machine & Cancellation (`/orders/:id`)

- Displays the full line-item breakdown, order notes, and a timestamped **Status Timeline**.
- **Allowed Transitions (Enforced Server-Side):**
  - `Placed → Packed`
  - `Packed → Shipped` *(terminal)*
  - `Placed → Cancelled` *(terminal)*
  - `Packed → Cancelled` *(terminal)*
- **Invalid Transitions Rejected:** Skipping states (e.g., `Placed → Shipped`) or reversing (`Shipped → Placed`) is rejected by the API with `422 Unprocessable Entity` even if triggered outside the UI.
- **Idempotent Cancellation:** Cancelling an order from `Placed` or `Packed` restores the exact ordered quantities back to product stock. Repeating the cancel request returns `200 OK` as a safe no-op without increasing stock a second time.

---

## 6. Persistence Across Restarts

- All products, stock levels, orders, line items, and status logs are persisted in SQLite (`backend/fynd_orders.db` locally, or `/app/data/orderflow.db` in Docker).
- Restarting the backend (`uvicorn` or `docker compose restart`) preserves all orders and updated stock counts.
