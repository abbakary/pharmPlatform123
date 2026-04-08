"""Unauthenticated read-only catalog for the customer PWA (tenant by subdomain)."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Pharmacy, PharmacyStatus, Product
from app.schemas import PharmacyOut, ProductOut
from app.ml.engine import IntelligenceEngine

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/pharmacies", response_model=list[PharmacyOut])
def list_public_pharmacies(db: Session = Depends(get_db)):
    rows = (
        db.query(Pharmacy)
        .filter(Pharmacy.status == PharmacyStatus.active)
        .order_by(Pharmacy.name)
        .all()
    )
    return [PharmacyOut.from_orm_pharmacy(p) for p in rows]


@router.get("/pharmacies/{subdomain}/products", response_model=list[ProductOut])
def list_public_products(subdomain: str, db: Session = Depends(get_db)):
    sub = subdomain.strip().lower()
    ph = db.query(Pharmacy).filter(Pharmacy.subdomain == sub).first()
    if not ph:
        raise HTTPException(status_code=404, detail="Pharmacy not found")
    rows = db.query(Product).filter(Product.pharmacy_id == ph.id).order_by(Product.name).all()
    return [ProductOut.from_orm_product(r) for r in rows]


@router.get("/pharmacies/{subdomain}/featured", response_model=list[ProductOut])
def get_featured_products(subdomain: str, db: Session = Depends(get_db)):
    """
    Returns AI-recommended featured products for this pharmacy storefront.
    """
    sub = subdomain.strip().lower()
    ph = db.query(Pharmacy).filter(Pharmacy.subdomain == sub).first()
    if not ph:
        raise HTTPException(status_code=404, detail="Pharmacy not found")
    
    engine = IntelligenceEngine(db)
    demand_data = engine.get_regional_demand(ph.id)
    
    # Get top products based on regional demand logic
    top_product_names = [p["name"] for p in demand_data.get("top_products", [])]
    
    # Query these products from the specific pharmacy's inventory
    featured = (
        db.query(Product)
        .filter(Product.pharmacy_id == ph.id)
        .filter(Product.name.in_(top_product_names))
        .limit(4)
        .all()
    )
    
    # If not enough products found, fall back to any 4 products
    if len(featured) < 4:
        additional = (
            db.query(Product)
            .filter(Product.pharmacy_id == ph.id)
            .filter(~Product.id.in_([p.id for p in featured]))
            .limit(4 - len(featured))
            .all()
        )
        featured.extend(additional)
        
    return [ProductOut.from_orm_product(r) for r in featured]
