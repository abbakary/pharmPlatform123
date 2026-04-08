import re
import secrets
import string
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal
from app.models import Customer, Pharmacy, PlatformRole, RxOrder
from app.schemas import StaffCreateCustomerRequest, StaffCreateCustomerResponse, CustomerUserOut, CustomerOut, CustomerAnalytics
from app.security import hash_password

router = APIRouter(prefix="/customers", tags=["customers-staff"])

@router.get("", response_model=list[CustomerOut])
def list_customers(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    List all customers for the pharmacy.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")
    
    # We'll use actual customer data and aggregate spent from orders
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
    
    customers = db.query(Customer).filter(Customer.pharmacy_id == p.pharmacy_id).all()
    total_customers = len(customers)
    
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


def _gen_username(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    tail = digits[-8:] if len(digits) >= 8 else secrets.token_hex(4)
    return f"c{tail}".lower()


def _gen_password() -> str:
    alphabet = string.ascii_letters + string.digits
    raw = "".join(secrets.choice(alphabet) for _ in range(10))
    return f"{raw}A1"


def _gen_pin() -> str:
    return f"{secrets.randbelow(9000) + 1000}"


@router.post("/staff-create", response_model=StaffCreateCustomerResponse)
def staff_create_customer(
    body: StaffCreateCustomerRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    if p.role not in (PlatformRole.staff, PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Staff or owner required")
    if not p.pharmacy_id and p.role != PlatformRole.super_admin:
        raise HTTPException(status_code=400, detail="No pharmacy assigned to this account")
    pharmacy_id = p.pharmacy_id
    if not pharmacy_id:
        raise HTTPException(status_code=400, detail="Super admin must use tenant-specific tooling (assign pharmacy first)")
    pharmacy = db.get(Pharmacy, pharmacy_id)
    if not pharmacy:
        raise HTTPException(status_code=404, detail="Pharmacy not found")

    username = (body.username or _gen_username(body.phone)).strip().lower()
    password = body.password or _gen_password()
    pin = body.pin or _gen_pin()

    exists = (
        db.query(Customer)
        .filter(Customer.pharmacy_id == pharmacy_id, Customer.username == username)
        .first()
    )
    if exists:
        return StaffCreateCustomerResponse(success=False, error="Username already exists at this pharmacy")

    c = Customer(
        pharmacy_id=pharmacy_id,
        username=username,
        password_hash=hash_password(password),
        pin_hash=hash_password(pin),
        full_name=body.full_name.strip(),
        phone=body.phone.strip(),
        email=body.email.strip() if body.email else None,
        location=body.location,
        created_by_staff=True,
        accepted_terms=True,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    user_out = CustomerUserOut(
        id=c.id,
        full_name=c.full_name,
        username=c.username,
        phone=c.phone,
        email=c.email,
        pharmacy_subdomain=pharmacy.subdomain,
        pharmacy_id=c.pharmacy_id,
        location=c.location,
        created_at=c.created_at,
        created_by_staff=c.created_by_staff,
    )
    return StaffCreateCustomerResponse(
        success=True,
        credentials={"username": username, "password": password, "pin": pin},
        user=user_out,
    )
