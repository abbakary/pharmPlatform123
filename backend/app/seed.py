"""Create tables and seed demo data aligned with the Next.js mock (platform + customer + inventory)."""

from __future__ import annotations
import uuid
from sqlalchemy import inspect, text

from app.database import Base, SessionLocal, engine
from app.models import (
    Customer,
    Pharmacy,
    PharmacyStatus,
    PlatformRole,
    PlatformUser,
    Category,
    SubCategory,
    Product,
    Batch,
    GlobalCategory,
    ProductTemplate,
    Ad,
    AdStatus,
    AdType,
    Plan,
    Subscription,
    SubscriptionStatus,
    Payment,
    PaymentStatus
)
from app.security import hash_password

PHARMACY_ID = "a0000001-0001-4001-8001-000000000001"

PANADOL_PACKAGING = [
    {"id": "strip", "name": "Strip", "baseUnitsPerPackage": 10},
    {"id": "box", "name": "Box", "baseUnitsPerPackage": 100},
    {"id": "carton", "name": "Carton", "baseUnitsPerPackage": 2000},
]


def _ensure_pharmacies_columns() -> None:
    """SQLite: add column if DB existed before model gained slug and logo_url."""
    insp = inspect(engine)
    if "pharmacies" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("pharmacies")}
    
    with engine.begin() as conn:
        if "customer_portal_origin_override" not in cols:
            conn.execute(
                text("ALTER TABLE pharmacies ADD COLUMN customer_portal_origin_override VARCHAR(512)")
            )
        if "slug" not in cols:
            conn.execute(
                text("ALTER TABLE pharmacies ADD COLUMN slug VARCHAR(120)")
            )
            # Update existing pharmacies to have a slug if they don't
            conn.execute(
                text("UPDATE pharmacies SET slug = subdomain WHERE slug IS NULL")
            )
        if "logo_url" not in cols:
            conn.execute(
                text("ALTER TABLE pharmacies ADD COLUMN logo_url VARCHAR(512)")
            )


def _ensure_rx_orders_columns() -> None:
    """SQLite: add prescription_file_url column if DB existed before model gained it."""
    insp = inspect(engine)
    if "rx_orders" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("rx_orders")}
    with engine.begin() as conn:
        if "prescription_file_url" not in cols:
            conn.execute(
                text("ALTER TABLE rx_orders ADD COLUMN prescription_file_url VARCHAR(1024) DEFAULT ''")
            )


def run_seed() -> None:
    Base.metadata.create_all(bind=engine)
    _ensure_pharmacies_columns()
    _ensure_rx_orders_columns()
    db = SessionLocal()
    try:
        if db.query(Pharmacy).first():
            # If pharmacies exist but categories don't, we seed basic inventory layout
            if not db.query(Category).first():
                seed_inventory(db)
            
            existing = db.query(Pharmacy).filter(Pharmacy.slug == None).all()
            if existing:
                for p in existing:
                    p.slug = p.subdomain
                db.commit()
            return

        ph = Pharmacy(
            id=PHARMACY_ID,
            name="MediCare Pharmacy",
            slug="medicare",
            subdomain="medicare",
            location="Dar es Salaam",
            status=PharmacyStatus.active,
            owner_name="Dr. John Mwamba",
            phone="+255 712 345 678",
            email="medicare@example.com",
            lat=-6.7924,
            lng=39.2083,
            total_revenue=85_430_000,
            monthly_revenue=22_500_000,
            active_users=144,
        )
        db.add(ph)

        db.add_all(
            [
                PlatformUser(
                    email="admin@example.com",
                    password_hash=hash_password("password"),
                    display_name="Platform Admin",
                    role=PlatformRole.super_admin,
                    pharmacy_id=None,
                ),
                PlatformUser(
                    email="admin@medicare.tz",
                    password_hash=hash_password("Admin123!"),
                    display_name="Super Admin",
                    role=PlatformRole.super_admin,
                    pharmacy_id=None,
                ),
                PlatformUser(
                    email="owner@medicare.tz",
                    password_hash=hash_password("Owner123!"),
                    display_name="Pharmacy Owner",
                    role=PlatformRole.pharmacy_owner,
                    pharmacy_id=PHARMACY_ID,
                ),
                PlatformUser(
                    email="staff@medicare.tz",
                    password_hash=hash_password("Staff123!"),
                    display_name="Pharmacy Staff",
                    role=PlatformRole.staff,
                    pharmacy_id=PHARMACY_ID,
                ),
            ]
        )

        db.add(
            Customer(
                pharmacy_id=PHARMACY_ID,
                username="johnmwalimu",
                password_hash=hash_password("password123"),
                pin_hash=hash_password("1234"),
                full_name="John Mwalimu",
                phone="+255 712 345 678",
                email="john.mwalimu@email.com",
                location={"lat": -6.7924, "lng": 39.2083, "address": "Mikocheni, Dar es Salaam"},
                created_by_staff=False,
                accepted_terms=True,
            )
        )
        db.flush()

        seed_inventory(db)
        seed_global_data(db)
        seed_ads(db)

    finally:
        db.close()


def seed_global_data(db):
    """Seed global categories and product templates for all pharmacies to use."""
    if db.query(GlobalCategory).first():
        return
        
    # Categories
    g1 = GlobalCategory(id=str(uuid.uuid4()), name="Painkillers", icon="❤️")
    g2 = GlobalCategory(id=str(uuid.uuid4()), name="Antibiotics", icon="💊")
    g3 = GlobalCategory(id=str(uuid.uuid4()), name="Cosmetics", icon="🧴")
    g4 = GlobalCategory(id=str(uuid.uuid4()), name="Supplements", icon="🌿")
    db.add_all([g1, g2, g3, g4])
    db.flush()
    
    # Templates
    t1 = ProductTemplate(
        id="tpl-001",
        category_id=g1.id,
        name="Paracetamol",
        generic_name="Paracetamol",
        strength="500mg",
        form="Tablet",
        description="Common pain relief medication",
        requires_prescription=False,
        aliases=["Panadol", "PCM", "Acetaminophen"]
    )
    t2 = ProductTemplate(
        id="tpl-002",
        category_id=g2.id,
        name="Amoxicillin",
        generic_name="Amoxicillin",
        strength="500mg",
        form="Capsule",
        description="Broad-spectrum antibiotic",
        requires_prescription=True,
        aliases=["Amoxyl"]
    )
    t3 = ProductTemplate(
        id="tpl-003",
        category_id=g3.id,
        name="Nivea Lotion",
        generic_name="Moisturizer",
        strength="250ml",
        form="Lotion",
        description="Body moisturizer",
        requires_prescription=False,
        aliases=["Nivea Body"]
    )
    db.add_all([t1, t2, t3])
    db.commit()


def seed_inventory(db):
    """Seed the advanced inventory system (Categories -> Subcategories -> Products -> Batches)."""
    # Categories
    cat_med = Category(id=str(uuid.uuid4()), pharmacy_id=PHARMACY_ID, name="Painkillers")
    cat_abx = Category(id=str(uuid.uuid4()), pharmacy_id=PHARMACY_ID, name="Antibiotics")
    cat_cos = Category(id=str(uuid.uuid4()), pharmacy_id=PHARMACY_ID, name="Cosmetics")
    db.add_all([cat_med, cat_abx, cat_cos])
    db.flush()

    # SubCategories (Shelves)
    sub_tabs_pain = SubCategory(id=str(uuid.uuid4()), category_id=cat_med.id, pharmacy_id=PHARMACY_ID, name="Tablets")
    sub_tabs_abx = SubCategory(id=str(uuid.uuid4()), category_id=cat_abx.id, pharmacy_id=PHARMACY_ID, name="Capsules")
    sub_creams = SubCategory(id=str(uuid.uuid4()), category_id=cat_cos.id, pharmacy_id=PHARMACY_ID, name="Creams & Lotions")
    db.add_all([sub_tabs_pain, sub_tabs_abx, sub_creams])
    db.flush()

    # Products
    p1 = Product(
        id="prod-001",
        pharmacy_id=PHARMACY_ID,
        name="Panadol Tablets",
        generic_name="Paracetamol",
        strength="500mg",
        form="Tablet",
        category="medicines",
        subcategory_id=sub_tabs_pain.id,
        price=500,
        stock=150,
        expiry_date="2027-06-15",
        image="/uploads/panadol.png",
        description="Pain relief tablets 500mg",
        requires_prescription=False,
        base_unit_label="tablet",
        unit_form="tablet",
        packaging_levels=PANADOL_PACKAGING,
        master_product_id="mstr-panadol-tabs"
    )
    p2 = Product(
        id="prod-002",
        pharmacy_id=PHARMACY_ID,
        name="Amoxicillin 500mg",
        generic_name="Amoxicillin",
        strength="500mg",
        form="Capsule",
        category="medicines",
        subcategory_id=sub_tabs_abx.id,
        price=12000,
        stock=25,
        expiry_date="2026-05-20",
        image="/uploads/amoxicillin.png",
        description="Antibiotic capsules - 21 pack",
        requires_prescription=True,
        master_product_id="mstr-amox-500"
    )
    p3 = Product(
        id="prod-003",
        pharmacy_id=PHARMACY_ID,
        name="Nivea Face Cream",
        generic_name="Skin moisturizer",
        strength="",
        form="Cream",
        category="cosmetics",
        subcategory_id=sub_creams.id,
        price=12000,
        stock=45,
        expiry_date="2026-12-20",
        image="/uploads/nivea.png",
        description="Moisturizing face cream 50ml",
        requires_prescription=False,
        base_unit_label="bottle"
    )
    db.add_all([p1, p2, p3])
    db.flush()

    # Batches
    b1 = Batch(
        id=str(uuid.uuid4()), product_id=p1.id, pharmacy_id=PHARMACY_ID,
        batch_no="B1-PAN", expiry_date="2027-06-15", quantity=100, buy_price=320, sell_price=500
    )
    b2 = Batch(
        id=str(uuid.uuid4()), product_id=p1.id, pharmacy_id=PHARMACY_ID,
        batch_no="B2-PAN", expiry_date="2027-10-15", quantity=50, buy_price=340, sell_price=500
    )
    b3 = Batch(
        id=str(uuid.uuid4()), product_id=p2.id, pharmacy_id=PHARMACY_ID,
        batch_no="AMX-001", expiry_date="2026-05-20", quantity=25, buy_price=8200, sell_price=12000
    )
    b4 = Batch(
        id=str(uuid.uuid4()), product_id=p3.id, pharmacy_id=PHARMACY_ID,
        batch_no="NIV-XX", expiry_date="2026-12-20", quantity=45, buy_price=7800, sell_price=12000
    )
    db.add_all([b1, b2, b3, b4])
    db.commit()


def seed_ads(db):
    """Seed test ads for the customer portal to display."""
    # Check if ads already exist
    if db.query(Ad).first():
        return

    # Create a plan if none exists
    plan = db.query(Plan).first()
    if not plan:
        plan = Plan(
            id=str(uuid.uuid4()),
            name="Pro Plan",
            description="Pro advertising plan",
            price=50000,
            duration_days=30,
            features=["Daily ads", "Video support", "Analytics"]
        )
        db.add(plan)
        db.flush()

    # Create an active subscription if none exists
    subscription = db.query(Subscription).filter(
        Subscription.pharmacy_id == PHARMACY_ID,
        Subscription.status == SubscriptionStatus.active
    ).first()

    if not subscription:
        subscription = Subscription(
            id=str(uuid.uuid4()),
            pharmacy_id=PHARMACY_ID,
            plan_id=plan.id,
            status=SubscriptionStatus.active
        )
        db.add(subscription)
        db.flush()

    # Create a confirmed payment if none exists
    payment = db.query(Payment).filter(
        Payment.subscription_id == subscription.id,
        Payment.status == PaymentStatus.confirmed
    ).first()

    if not payment:
        payment = Payment(
            id=str(uuid.uuid4()),
            user_id=db.query(PlatformUser).filter(
                PlatformUser.pharmacy_id == PHARMACY_ID
            ).first().id,
            subscription_id=subscription.id,
            amount=50000,
            method="bank",
            reference="TEST-001",
            status=PaymentStatus.confirmed
        )
        db.add(payment)
        db.flush()

    # Create test ads with active status
    ad1 = Ad(
        id=str(uuid.uuid4()),
        pharmacy_id=PHARMACY_ID,
        promoter_id=db.query(PlatformUser).filter(
            PlatformUser.pharmacy_id == PHARMACY_ID
        ).first().id,
        content_url="https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&q=80&w=800",
        type=AdType.image,
        duration=5,
        status=AdStatus.active
    )

    ad2 = Ad(
        id=str(uuid.uuid4()),
        pharmacy_id=PHARMACY_ID,
        promoter_id=db.query(PlatformUser).filter(
            PlatformUser.pharmacy_id == PHARMACY_ID
        ).first().id,
        content_url="https://images.unsplash.com/photo-1587854692152-cbe660dbde0f?auto=format&fit=crop&q=80&w=800",
        type=AdType.image,
        duration=5,
        status=AdStatus.active
    )

    db.add_all([ad1, ad2])
    db.commit()
