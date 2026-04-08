import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import (
    PlatformPrincipal,
    assert_pharmacy_access,
    get_platform_principal,
)
from app.models import Sale, PlatformRole, Product
from app.schemas import SaleCreateRequest, SaleOut

router = APIRouter(prefix="/sales", tags=["sales"])

@router.post("", response_model=SaleOut)
def create_sale(
    body: SaleCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    if p.role not in (PlatformRole.staff, PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Staff or owner required")

    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="User must be assigned to a pharmacy")

    # Validate and process items upfront
    validated_items = []
    for item in body.items:
        product_id = item.get("id")
        qty = item.get("quantity", 0)
        unit_id = item.get("unitId") or item.get("unit") or "base"

        if not product_id:
            raise HTTPException(status_code=400, detail="Each sale item must have a product id")

        # Validate product belongs to this pharmacy
        product = db.query(Product).filter(
            Product.id == product_id,
            Product.pharmacy_id == p.pharmacy_id
        ).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Product {product_id} not found in this pharmacy")

        # Calculate total base units to deduct
        total_base_to_deduct = qty
        if unit_id != "base" and product.packaging_levels:
            # Try to find the package level multiplier
            lvl = next((l for l in product.packaging_levels if l.get("id") == unit_id or l.get("name") == unit_id), None)
            if lvl:
                # Support both baseUnitsPerPackage (frontend) and quantity (user example)
                multiplier = lvl.get("baseUnitsPerPackage") or lvl.get("quantity") or 1
                total_base_to_deduct = qty * int(multiplier)

        if product.stock < total_base_to_deduct:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.name} (Need {total_base_to_deduct} base units, have {product.stock})")

        validated_items.append((product, total_base_to_deduct))

    # All items validated, now deduct stock
    for product, qty_to_deduct in validated_items:
        product.stock -= qty_to_deduct

    sale = Sale(
        id=f"SALE-{uuid.uuid4().hex[:10].upper()}",
        pharmacy_id=p.pharmacy_id,
        staff_id=p.user_id,
        items=body.items,
        total_tzs=body.total_tzs,
        payment_method=body.payment_method,
    )
    db.add(sale)
    db.commit()
    db.refresh(sale)
    return SaleOut.from_orm_sale(sale)

@router.get("", response_model=list[SaleOut])
def list_sales(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    if p.role == PlatformRole.super_admin:
        query = db.query(Sale)
        if pharmacy_id:
            query = query.filter(Sale.pharmacy_id == pharmacy_id)
    else:
        assert_pharmacy_access(p, p.pharmacy_id)
        query = db.query(Sale).filter(Sale.pharmacy_id == p.pharmacy_id)
    
    rows = query.order_by(Sale.created_at.desc()).all()
    return [SaleOut.from_orm_sale(r) for r in rows]
