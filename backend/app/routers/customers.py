from typing import Annotated, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal, assert_pharmacy_access
from app.models import Customer, RxOrder, PlatformRole
from app.schemas import CustomerOut, CustomerAnalytics

router = APIRouter(prefix="/customers", tags=["customers"])

@router.get("", response_model=List[CustomerOut])
def list_customers(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    List all customers for the pharmacy.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")
    assert_pharmacy_access(p, p.pharmacy_id)

    # Query only customers for this pharmacy
    rows = db.query(Customer).filter(Customer.pharmacy_id == p.pharmacy_id).all()

    result = []
    for c in rows:
        orders = db.query(RxOrder).filter(
            RxOrder.customer_phone == c.phone,
            RxOrder.pharmacy_id == p.pharmacy_id
        ).all()
        total_spent = sum(o.total_tzs for o in orders)
        last_order = max([o.created_at for o in orders]) if orders else None

        result.append({
            "id": c.id,
            "name": c.full_name,
            "phone": c.phone,
            "email": c.email,
            "total_orders": len(orders),
            "total_spent": total_spent,
            "last_order": last_order.isoformat() if last_order else None
        })

    return result

@router.get("/analytics", response_model=CustomerAnalytics)
def get_customer_analytics(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    AI-driven customer behavior analytics.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")
    assert_pharmacy_access(p, p.pharmacy_id)

    # Query only customers for this pharmacy
    customers = db.query(Customer).filter(Customer.pharmacy_id == p.pharmacy_id).all()
    total_customers = len(customers)

    # Simple segmentation logic
    vip = 0
    active = 0
    new = 0

    top_customers = []

    for c in customers:
        orders = db.query(RxOrder).filter(
            RxOrder.customer_phone == c.phone,
            RxOrder.pharmacy_id == p.pharmacy_id
        ).all()
        spent = sum(o.total_tzs for o in orders)

        if spent >= 500000:
            vip += 1
        elif len(orders) >= 5:
            active += 1
        else:
            new += 1

        top_customers.append({"name": c.full_name, "orders": len(orders), "spent": spent})

    top_customers.sort(key=lambda x: x["orders"], reverse=True)

    return {
        "total_customers": total_customers,
        "active_customers": active,
        "vip_customers": vip,
        "segments": [
            {"name": "VIP", "value": vip},
            {"name": "Active", "value": active},
            {"name": "New", "value": new},
        ],
        "top_customers": top_customers[:5]
    }
