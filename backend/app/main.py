"""FastAPI application entry point."""
import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.db.database import engine, SessionLocal
from app.db import seed
from app.models import Product, Order, OrderItem, OrderStatusLog  # noqa: F401 — registers models
from app.db.database import Base
from app.api import products, orders

STATIC_ROOT = Path(__file__).resolve().parent.parent / "static"
(STATIC_ROOT / "products").mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables
    Base.metadata.create_all(bind=engine)
    # Seed catalogue
    db = SessionLocal()
    try:
        seed.seed_products(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Fynd Commerce Order Console",
    description="Backend API for the Fynd Hackathon Order Management System",
    version="1.0.0",
    lifespan=lifespan,
)


# CORS configuration
default_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
]

cors_origins = os.getenv("CORS_ORIGINS", "")

allowed_origins = default_origins + [
    origin.strip().rstrip("/")
    for origin in cors_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.mount("/static", StaticFiles(directory=str(STATIC_ROOT)), name="static")

app.include_router(products.router, prefix="/api/v1")
app.include_router(orders.router, prefix="/api/v1")


@app.get("/")
@app.head("/")
def root():
    return {"status": "ok", "service": "orderflow-api"}


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "fynd-order-console"}
