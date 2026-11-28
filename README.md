# OrderFlow — Commerce Order Console

A full-stack order management and fulfilment console built for store operations teams to create multi-item orders, track real-time inventory, search orders, and enforce strict fulfilment workflows.

---

## Key Capabilities

- **Live Product Catalogue** — Browse active products with real-time stock levels, low-stock alerts, out-of-stock indicators, category filters, and a detailed product modal.
- **Atomic Order Creation** — Add multiple products to an order bag, attach staff notes, and submit. Stock is validated and deducted atomically in a single transaction—if any item lacks stock, the entire order is rejected with zero partial changes.
- **Order Search & Filtering** — Search orders by reference ID (with debounced input), filter by fulfilment status, and paginate through results.
- **Server-Enforced Fulfilment Workflow** — Strict state machine (`Placed → Packed → Shipped`) with cancellation allowed only from `Placed` or `Packed`. Invalid or skipped transitions are rejected by the API (`422 Unprocessable Entity`).
- **Idempotent Cancellation & Audit Timeline** — Cancelling an order restores stock to the catalogue exactly once (repeated cancel calls are safe no-ops) and records every transition in a timestamped status log.
- **Operations Dashboard** — Live summary of order counts by status, total and daily revenue (excluding cancelled orders), and low-stock product alerts.

---

## Architecture Overview

```
┌───────────────────────────┐         ┌──────────────────────────────┐
│   Frontend (React + TS)   │  /api   │   Backend (FastAPI + Python) │
│   Vite / Nginx (:80/5173) ├────────►│   Uvicorn (:8000)            │
│   Zustand + React Query   │ /static │   SQLAlchemy 2.0 ORM         │
└───────────────────────────┘         └──────────────┬───────────────┘
                                                     │
                                      ┌──────────────▼───────────────┐
                                      │  SQLite (default, zero-cfg)  │
                                      │  or PostgreSQL 16 (via env)  │
                                      └──────────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | FastAPI (Python 3.12), Pydantic v2, Uvicorn |
| **Database & ORM** | SQLAlchemy 2.0, SQLite (default) / PostgreSQL 16 |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **State & Data Fetching** | Zustand (bag state), React Query (server cache & polling) |
| **Testing** | Pytest, FastAPI TestClient, Coverage (`pytest-cov`) |
| **CI/CD & Containers** | Multi-stage Dockerfiles, Nginx, GitHub Actions (`ci-cd.yml`) |

---

## Quick Start (Local Development)

### Prerequisites
- **Python 3.12+**
- **Node.js 20+** and **npm**

### 1. Start the Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt

# Start the API server (creates SQLite DB and seeds products automatically)
uvicorn app.main:app --reload
```

- **API Base URL:** `http://localhost:8000`
- **Interactive Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

- **Web Console:** `http://localhost:5173`

Vite automatically proxies `/api` and `/static` requests to `http://127.0.0.1:8000`.

---

## Seed Data

On startup, `app/db/seed.py` idempotently seeds 8 products across 4 categories (`Electronics`, `Furniture`, `Home & Kitchen`, `Sports`) and serves their images from `backend/static/products/` at `/static/products/<filename>`:

| SKU | Product | Initial Stock |
|---|---|---|
| `ELEC-WNC-001` | Wireless Noise-Cancelling Headphones | 15 |
| `FURN-EOC-002` | Ergonomic Office Chair | 8 |
| `HOME-SSB-003` | Stainless Steel Water Bottle 1L | 2 (Low Stock) |
| `ELEC-MKB-004` | Mechanical Keyboard TKL | 5 |
| `SPRT-YMP-005` | Yoga Mat Premium 6mm | 20 |
| `ELEC-BPS-006` | Bluetooth Portable Speaker | 0 (Out of Stock) |
| `HOME-CPO-007` | Ceramic Pour-Over Coffee Set | 12 |
| `SPRT-RSP-008` | Running Shoes — Lightweight Pro | 1 (Low Stock) |

---

## Automated Tests

Tests run against an isolated in-memory SQLite database (`tests/conftest.py`):

```bash
cd backend
PYTHONPATH=. .venv/bin/pytest tests/test_orders.py -v --cov=app --cov-report=term-missing
```

- **22 automated tests** covering product flags, single & multi-item order placement, atomic insufficient-stock rejection, server-side state transitions, idempotent cancellation, reference search, status filtering, pagination, and dashboard stats.
- **Total coverage:** `95.41%` (enforced at `>= 85%` in CI).

---

## Production Containers & CI/CD

- **Backend Container** (`backend/Dockerfile`): Multi-stage Python 3.12-slim build running as a non-root user (`appuser`) with a `/health` check.
- **Frontend Container** (`frontend/Dockerfile` + `frontend/nginx.conf`): Multi-stage Node 20 build served by Nginx 1.27 Alpine with gzip compression, SPA routing fallback, and `/api/` + `/static/` reverse proxying.
- **GitHub Actions** (`.github/workflows/ci-cd.yml`):
  1. `backend-ci`: Runs `pytest` with an `85%` coverage gate.
  2. `frontend-ci`: Runs `tsc --noEmit` and `npm run build`.
  3. `docker-build-push`: Builds both images, runs a live container smoke test against `/health` and `/api/v1/products/`, and publishes to GitHub Container Registry (`ghcr.io`) on `main`.

### Switching to PostgreSQL
1. Uncomment `psycopg2-binary` in `backend/requirements.txt`.
2. Set `DATABASE_URL=postgresql://user:password@host:5432/dbname` in `backend/.env`.

---

## Developer Documentation

Detailed walkthroughs and plain-English codebase notes:
- [Application Walkthrough](WALKTHROUGH.md)
- [Backend Architecture & Code Notes](docs/BACKEND_NOTES.md)
- [Frontend Architecture & Code Notes](docs/FRONTEND_NOTES.md)
