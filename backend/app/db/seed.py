"""Seed the database with synthetic catalogue data."""
from decimal import Decimal
from sqlalchemy.orm import Session

from app.models.product import Product

SEED_PRODUCTS = [
    {
        "name": "Wireless Noise-Cancelling Headphones",
        "sku": "ELEC-WNC-001",
        "description": "Premium over-ear headphones with 30hr battery life, active noise cancellation, memory foam ear cushions, and USB-C fast charging.",
        "price": Decimal("4999.00"),
        "stock": 15,
        "category": "Electronics",
        "image_url": "/static/products/headphone.png",
    },
    {
        "name": "Ergonomic Office Chair",
        "sku": "FURN-EOC-002",
        "description": "Lumbar-supported breathable mesh chair with 3D adjustable armrests, synchronized tilt mechanism, and 5-year warranty.",
        "price": Decimal("12499.00"),
        "stock": 8,
        "category": "Furniture",
        "image_url": "/static/products/chair.png",
    },
    {
        "name": "Stainless Steel Water Bottle 1L",
        "sku": "HOME-SSB-003",
        "description": "Double-walled vacuum insulated 18/8 stainless steel bottle. Keeps beverages hot for 12hr and cold for 24hr. Leak-proof cap.",
        "price": Decimal("799.00"),
        "stock": 2,  # low-stock item
        "category": "Home & Kitchen",
        "image_url": "/static/products/Water_Bottle.png",
    },
    {
        "name": "Mechanical Keyboard TKL",
        "sku": "ELEC-MKB-004",
        "description": "Compact tenkeyless layout with tactile mechanical switches, per-key RGB backlight, and detachable braided USB-C cable.",
        "price": Decimal("3299.00"),
        "stock": 5,
        "category": "Electronics",
        "image_url": "/static/products/keyboard.png",
    },
    {
        "name": "Yoga Mat Premium 6mm",
        "sku": "SPRT-YMP-005",
        "description": "Non-slip natural tree rubber mat with laser-etched alignment lines and carry strap. Dimensions: 183×61cm.",
        "price": Decimal("1499.00"),
        "stock": 20,
        "category": "Sports",
        "image_url": "/static/products/mat.png",
    },
    {
        "name": "Bluetooth Portable Speaker",
        "sku": "ELEC-BPS-006",
        "description": "360° spatial sound, IPX7 waterproof rating, 20hr battery life, and built-in microphone for hands-free calls.",
        "price": Decimal("2199.00"),
        "stock": 0,  # OUT OF STOCK — required by spec
        "category": "Electronics",
        "image_url": "/static/products/speaker.png",
    },
    {
        "name": "Ceramic Pour-Over Coffee Set",
        "sku": "HOME-CPO-007",
        "description": "Handcrafted matte ceramic dripper with borosilicate glass carafe. Brews up to 600ml. Dishwasher safe.",
        "price": Decimal("1850.00"),
        "stock": 12,
        "category": "Home & Kitchen",
        "image_url": "/static/products/ceramic_pour.png",
    },
    {
        "name": "Running Shoes — Lightweight Pro",
        "sku": "SPRT-RSP-008",
        "description": "Engineered breathable mesh upper with responsive nitrogen-infused foam midsole and high-abrasion rubber outsole.",
        "price": Decimal("5499.00"),
        "stock": 1,  # low-stock item
        "category": "Sports",
        "image_url": "/static/products/shoes.png",
    },
]


def seed_products(db: Session) -> None:
    """Idempotently seed products and sync image URLs for existing SKUs."""
    from sqlalchemy import select
    existing_by_sku = {
        p.sku: p for p in db.execute(select(Product)).scalars().all()
    }
    new_products = []
    updated_count = 0

    for item in SEED_PRODUCTS:
        existing = existing_by_sku.get(item["sku"])
        if existing is None:
            new_products.append(Product(**item))
        elif existing.image_url != item["image_url"]:
            existing.image_url = item["image_url"]
            updated_count += 1

    if new_products:
        db.add_all(new_products)
    if new_products or updated_count:
        db.commit()
        print(f"[seed] Inserted {len(new_products)} products, updated {updated_count} image URLs.")
    else:
        print("[seed] Products already seeded — skipping.")
