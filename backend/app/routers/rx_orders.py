import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import (
    CustomerPrincipal,
    PlatformPrincipal,
    assert_pharmacy_access,
    get_customer_principal,
    get_platform_principal,
)
from app.models import Customer, Pharmacy, PlatformRole, RxOrder, RxOrderStatus, Product
from app.schemas import (
    OrderPaymentRecordIn,
    RxOrderOut,
    RxOrderSubmitRequest,
    RxStatusPatchRequest,
)

router = APIRouter(prefix="/rx-orders", tags=["rx-orders"])


def _resolve_pharmacy_for_platform(p: PlatformPrincipal, pharmacy_id: str | None) -> str:
    if p.role == PlatformRole.super_admin:
        if not pharmacy_id:
            raise HTTPException(status_code=400, detail="Query param pharmacy_id required")
        return pharmacy_id
    if not p.pharmacy_id:
        raise HTTPException(status_code=403, detail="No pharmacy assigned")
    if pharmacy_id and pharmacy_id != p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Cannot access other pharmacy")
    return p.pharmacy_id


@router.get("", response_model=list[RxOrderOut])
def list_rx_orders(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_for_platform(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    rows = (
        db.query(RxOrder)
        .filter(RxOrder.pharmacy_id == pid)
        .order_by(RxOrder.created_at.desc())
        .all()
    )
    return [RxOrderOut.from_orm_rx(r) for r in rows]


@router.patch("/{order_id}/status", response_model=RxOrderOut)
def patch_rx_status(
    order_id: str,
    body: RxStatusPatchRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    if p.role not in (PlatformRole.staff, PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Staff or owner required")
    pid = _resolve_pharmacy_for_platform(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    o = db.get(RxOrder, order_id)
    if not o or o.pharmacy_id != pid:
        raise HTTPException(status_code=404, detail="Order not found")

    new_status = RxOrderStatus(body.status)
    was_not_delivered = o.status != RxOrderStatus.delivered
    o.status = new_status
    if body.staff_note is not None:
        o.staff_note = body.staff_note

    # === AUTO-FULFILL: When marked delivered, deduct stock + create a Sale record ===
    if new_status == RxOrderStatus.delivered and was_not_delivered:
        _fulfill_online_order(db, o, p.user_id)

    db.commit()
    db.refresh(o)
    return RxOrderOut.from_orm_rx(o)


def _fulfill_online_order(db: Session, order: "RxOrder", staff_id: str) -> None:
    """Deduct inventory and create a Sale record from an online RxOrder upon delivery."""
    from app.models import Sale, Product as ProductModel

    fulfilled_items = []
    for item in (order.items or []):
        product_id = item.get("productId") or item.get("id")
        qty = int(item.get("quantity", 0))
        unit_id = item.get("sellPackageId") or item.get("unitId") or "base"

        if not product_id or qty <= 0:
            continue

        product = db.get(ProductModel, product_id)
        if not product or product.pharmacy_id != order.pharmacy_id:
            continue

        # Calculate base units to deduct (same logic as walk-in sales)
        total_base = qty
        if unit_id != "base" and product.packaging_levels:
            lvl = next(
                (l for l in product.packaging_levels if l.get("id") == unit_id or l.get("name") == unit_id),
                None,
            )
            if lvl:
                multiplier = lvl.get("baseUnitsPerPackage") or lvl.get("quantity") or 1
                total_base = qty * int(multiplier)

        # Deduct stock (don't raise — just skip if oversold, log it)
        if product.stock >= total_base:
            product.stock -= total_base

        fulfilled_items.append({
            "id": product_id,
            "name": item.get("name", product.name),
            "quantity": qty,
            "unitId": unit_id,
            "price": item.get("price", product.price),
            "requiresPrescription": item.get("requiresPrescription", False),
        })

    # Create the Sale record
    if fulfilled_items:
        sale = Sale(
            id=f"SALE-{uuid.uuid4().hex[:10].upper()}",
            pharmacy_id=order.pharmacy_id,
            staff_id=staff_id,
            items=fulfilled_items,
            total_tzs=order.total_tzs,
            payment_method="online",
        )
        db.add(sale)



@router.post("/{order_id}/payments", response_model=RxOrderOut)
def add_rx_payment(
    order_id: str,
    body: OrderPaymentRecordIn,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    if p.role not in (PlatformRole.staff, PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Staff or owner required")
    pid = _resolve_pharmacy_for_platform(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    o = db.get(RxOrder, order_id)
    if not o or o.pharmacy_id != pid:
        raise HTTPException(status_code=404, detail="Order not found")
    amount = int(body.amount_tzs)
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid amount")
    rec = {
        "id": f"PAY-{uuid.uuid4().hex[:12].upper()}",
        "recordedAt": datetime.now(timezone.utc).isoformat(),
        "method": body.method,
        "amountTZS": amount,
        "referenceNote": body.reference_note,
    }
    records = list(o.payment_records or [])
    records.append(rec)
    o.payment_records = records
    db.commit()
    db.refresh(o)
    return RxOrderOut.from_orm_rx(o)


@router.post("", response_model=RxOrderOut)
def submit_rx_order(
    body: RxOrderSubmitRequest,
    principal: Annotated[CustomerPrincipal, Depends(get_customer_principal)],
    db: Session = Depends(get_db),
):
    pharmacy = _get_pharmacy_by_subdomain(db, body.pharmacy_subdomain)
    if pharmacy.id != principal.pharmacy_id:
        raise HTTPException(status_code=403, detail="Token pharmacy does not match order pharmacy")
    c = db.get(Customer, principal.customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    if body.customer_username.strip().lower() != c.username:
        raise HTTPException(status_code=403, detail="customer_username must match the signed-in account")

    # Validate all items belong to this pharmacy
    for item in body.items:
        product = db.query(Product).filter(
            Product.id == item.productId,
            Product.pharmacy_id == pharmacy.id
        ).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Product {item.productId} not found in this pharmacy")

    items = [i.model_dump() for i in body.items]
    oid = f"RX-{uuid.uuid4().hex[:10].upper()}"
    o = RxOrder(
        id=oid,
        pharmacy_id=pharmacy.id,
        customer_id=c.id,
        customer_username=c.username,
        customer_name=body.customer_name.strip(),
        customer_phone=body.customer_phone.strip(),
        pharmacy_subdomain=pharmacy.subdomain,
        items=items,
        prescription_file_name=body.prescription_file_name.strip() or "prescription",
        prescription_file_url=body.prescription_file_url.strip() if body.prescription_file_url else "",
        total_tzs=int(body.total_tzs),
        status=RxOrderStatus.pending,
        payment_records=[],
    )
    db.add(o)
    db.commit()
    db.refresh(o)
    return RxOrderOut.from_orm_rx(o)


@router.get("/my", response_model=list[RxOrderOut])
def my_rx_orders(
    principal: Annotated[CustomerPrincipal, Depends(get_customer_principal)],
    db: Session = Depends(get_db),
):
    c = db.get(Customer, principal.customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    rows = (
        db.query(RxOrder)
        .filter(
            RxOrder.pharmacy_id == c.pharmacy_id,
            RxOrder.customer_username == c.username,
        )
        .order_by(RxOrder.created_at.desc())
        .all()
    )
    return [RxOrderOut.from_orm_rx(r) for r in rows]


def _get_pharmacy_by_subdomain(db: Session, subdomain: str) -> Pharmacy:
    sub = subdomain.strip().lower()
    p = db.query(Pharmacy).filter(Pharmacy.subdomain == sub).first()
    if not p:
        raise HTTPException(status_code=400, detail="Unknown pharmacy subdomain")
    return p
