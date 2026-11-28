"""
Pytest configuration — spins up an in-memory SQLite test database,
seeds it with test products, and provides a TestClient for all tests.
"""
import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# SQLite in-memory — must be set BEFORE any app imports
TEST_DB_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DB_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

# Enable SQLite foreign-key enforcement
@event.listens_for(test_engine, "connect")
def set_sqlite_pragma(dbapi_conn, _):
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

# Patch app.db.database module BEFORE importing app so the lifespan
# and all services use the in-memory SQLite engine instead of Postgres.
import app.db.database as _db        # noqa: E402
_db.engine = test_engine              # replace the production engine
_db.SessionLocal = TestingSession     # replace the production session factory

from app.db.database import Base, get_db  # noqa: E402
from app.main import app                   # noqa: E402
from app.models.product import Product     # noqa: E402


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_db():
    """Create tables, seed 5 products, run test, drop all."""
    Base.metadata.create_all(bind=test_engine)
    db = TestingSession()
    db.add_all([
        Product(id=1, name="Product A", sku="TEST-A", description="Test A", price=100.00, stock=5, category="Test"),
        Product(id=2, name="Product B", sku="TEST-B", description="Test B", price=200.00, stock=0, category="Test"),
        Product(id=3, name="Product C", sku="TEST-C", description="Test C", price=50.00,  stock=10, category="Test"),
        Product(id=4, name="Product D", sku="TEST-D", description="Test D", price=300.00, stock=3, category="Test"),
        Product(id=5, name="Product E", sku="TEST-E", description="Test E", price=150.00, stock=1, category="Test"),
    ])
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def client(setup_db):  # explicit dep ensures setup_db always runs first
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
