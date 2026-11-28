# OrderFlow — Commerce Order Console

> Full-stack order management and fulfilment console for store operations teams—supporting live inventory tracking, atomic multi-item order placement, reference search, and a server-enforced fulfilment state machine.

---

## Core Features

- **Live Product Catalogue** — Browse active products with real-time stock levels, low-stock alerts (`≤ 2` units), out-of-stock states, category filters, and a full-bleed product detail modal.
- **Atomic Order Placement** — Add multiple items to the order bag, attach staff notes, and submit. Stock is validated and deducted atomically in a single database transaction—if any item lacks stock, the entire order is rejected with zero partial deductions.
- **Order Search & Filtering** — Search orders by reference ID (with debounced input), filter by status (`Placed`, `Packed`, `Shipped`, `Cancelled`), and paginate results.
- **Server-Enforced Fulfilment State Machine** — Enforces `Placed → Packed → Shipped`, allowing cancellation only from `Placed` or `Packed`. Skipped or invalid transitions are rejected on the server (`422 Unprocessable Entity`).
- **Idempotent Cancellation & Audit Log** — Cancelling an order restores stock exactly once (repeat cancel requests are safe no-ops) and records every status transition with timestamps.
- **Operations Dashboard** — Real-time KPI summary for order counts by status, total and daily revenue (excluding cancelled orders), and low-stock product alerts.

---

## System Architecture


[alt text](image.png)


<!-- ```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│    Frontend (React + TS)    │  /api   │    Backend (FastAPI + Py)    │
│    Vite / Nginx (:80/5173)  ├────────►│    Uvicorn (:8000)           │
│    Zustand + React Query    │ /static │    SQLAlchemy 2.0 ORM        │
└─────────────────────────────┘         └──────────────┬───────────────┘
                                                       │
                                        ┌──────────────▼───────────────┐
                                        │  SQLite (default, zero-cfg)  │
                                        │  or PostgreSQL 16 (via env)  │
                                        └──────────────────────────────┘
``` -->

### Tech Stack

| Layer | Stack |
|---|---|
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn |
| **Database** | SQLite (default persistent file) / PostgreSQL 16 (via `DATABASE_URL`) |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Zustand, React Query, Axios |
| **Testing** | Pytest, FastAPI `TestClient`, `pytest-cov` (`95.41%` coverage) |
| **Deployment & CI** | Multi-stage Dockerfiles, Nginx, Docker Compose, GitHub Actions |

---

## Getting Started

### Option 1 — Local Development

**Prerequisites:** Python 3.12+, Node.js 20+

#### 1. Start the Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt

# Starts FastAPI, initializes SQLite (fynd_orders.db), and seeds 8 products
uvicorn app.main:app --reload
```
- API: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

#### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
- Web Console: `http://localhost:5173` *(Vite proxies `/api` and `/static` to `http://127.0.0.1:8000`)*

---

### Option 2 — Production Docker Compose

**Prerequisites:** Docker + Docker Compose

```bash
docker compose up --build -d
```
- **Web Console (Nginx):** `http://localhost` (port `80`)
- **Backend API:** `http://localhost:8000`
- Persistent SQLite data is stored in the `orderflow_data` Docker volume (`/app/data/orderflow.db`).

---

## Configuration

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./fynd_orders.db` *(Docker: `sqlite:////app/data/orderflow.db`)* | Database connection string |
| `WORKERS` | `1` | Uvicorn worker count (keep `1` for SQLite; increase for PostgreSQL) |

### Switching to PostgreSQL
1. Uncomment `psycopg2-binary` in `backend/requirements.txt`.
2. Set `DATABASE_URL=postgresql://user:password@host:5432/dbname`.

---

## Seed Data

`app/db/seed.py` idempotently seeds 8 products on startup and serves their images from `backend/static/products/`:

| SKU | Product | Category | Stock |
|---|---|---|---|
| `ELEC-WNC-001` | Wireless Noise-Cancelling Headphones | Electronics | 15 |
| `FURN-EOC-002` | Ergonomic Office Chair | Furniture | 8 |
| `HOME-SSB-003` | Stainless Steel Water Bottle 1L | Home & Kitchen | 2 *(Low)* |
| `ELEC-MKB-004` | Mechanical Keyboard TKL | Electronics | 5 |
| `SPRT-YMP-005` | Yoga Mat Premium 6mm | Sports | 20 |
| `ELEC-BPS-006` | Bluetooth Portable Speaker | Electronics | 0 *(Out of Stock)* |
| `HOME-CPO-007` | Ceramic Pour-Over Coffee Set | Home & Kitchen | 12 |
| `SPRT-RSP-008` | Running Shoes — Lightweight Pro | Sports | 1 *(Low)* |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `GET` | `/api/v1/products/` | List active products with `in_stock` and `low_stock` flags |
| `GET` | `/api/v1/products/{id}` | Retrieve a single product |
| `POST` | `/api/v1/orders/` | Create an order with atomic stock validation & deduction |
| `GET` | `/api/v1/orders/` | List orders (`search`, `status`, `page`, `page_size`) |
| `GET` | `/api/v1/orders/{id}` | Get full order details, items, and status timeline |
| `PATCH` | `/api/v1/orders/{id}/status` | Transition status (`packed`, `shipped`, `cancelled`) |
| `GET` | `/api/v1/orders/stats/dashboard` | Dashboard counts, revenue, and low-stock summary |

---

## Automated Tests

Tests run against an isolated in-memory SQLite database (`tests/conftest.py`):

```bash
cd backend
PYTHONPATH=. .venv/bin/pytest tests/test_orders.py -v --cov=app --cov-report=term-missing
```

- **22 tests passing** (`95.41%` coverage) covering order placement, atomic insufficient-stock rollback, server-side state transitions, idempotent cancellation, search/filter/pagination, and dashboard stats.

---

## CI/CD Pipeline

Configured in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) on pushes to `main` / `develop` and pull requests to `main`:
1. **Backend Tests** — Runs `pytest` with an `85%` minimum coverage gate.
2. **Frontend Build** — Runs `tsc --noEmit` and `npm run build`.
3. **Docker Build & Smoke Test** — Builds both production images and verifies `/health` and `/api/v1/products/` on a live backend container.

---

## Documentation

- [Application Walkthrough](WALKTHROUGH.md)
- [Backend Architecture & Code Notes](docs/BACKEND_NOTES.md)
- [Frontend Architecture & Code Notes](docs/FRONTEND_NOTES.md)
