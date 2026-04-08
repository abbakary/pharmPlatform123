from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CustomerPrincipal, get_customer_principal
from app.models import Customer, Pharmacy
from app.schemas import (
    CustomerAuthResponse,
    CustomerLoginRequest,
    CustomerPinLoginRequest,
    CustomerRegisterRequest,
    CustomerUserOut,
    CustomerLocationUpdateRequest,
)
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth/customer", tags=["auth-customer"])


def _customer_out(c: Customer, subdomain: str | None) -> CustomerUserOut:
    return CustomerUserOut(
        id=c.id,
        full_name=c.full_name,
        username=c.username,
        phone=c.phone,
        email=c.email,
        pharmacy_subdomain=subdomain,
        pharmacy_id=c.pharmacy_id,
        location=c.location,
        share_location=c.share_location,
        created_at=c.created_at,
        created_by_staff=c.created_by_staff,
    )


def _get_pharmacy_by_subdomain(db: Session, subdomain: str) -> Pharmacy:
    sub = subdomain.strip().lower()
    p = db.query(Pharmacy).filter(Pharmacy.subdomain == sub).first()
    if not p:
        raise HTTPException(status_code=400, detail="Unknown pharmacy subdomain")
    return p


@router.post("/register", response_model=CustomerAuthResponse)
def customer_register(body: CustomerRegisterRequest, db: Session = Depends(get_db)):
    if not body.accepted_terms:
        raise HTTPException(status_code=400, detail="Terms must be accepted")
    pharmacy = _get_pharmacy_by_subdomain(db, body.pharmacy_subdomain)
    uname = body.username.strip().lower()
    exists = (
        db.query(Customer)
        .filter(Customer.pharmacy_id == pharmacy.id, Customer.username == uname)
        .first()
    )
    if exists:
        raise HTTPException(status_code=400, detail="Username already taken at this pharmacy")
    pin_hash = hash_password(body.pin) if body.pin else None
    c = Customer(
        pharmacy_id=pharmacy.id,
        username=uname,
        password_hash=hash_password(body.password),
        pin_hash=pin_hash,
        full_name=body.full_name.strip(),
        phone=body.phone.strip(),
        email=body.email.strip() if body.email else None,
        location=body.location,
        share_location=body.share_location,
        created_by_staff=False,
        accepted_terms=True,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    token = create_access_token(
        c.id,
        "customer",
        {"pharmacy_id": c.pharmacy_id, "pharmacy_subdomain": pharmacy.subdomain},
    )
    return CustomerAuthResponse(access_token=token, user=_customer_out(c, pharmacy.subdomain))


@router.put("/location", response_model=CustomerUserOut)
def update_customer_location(
    body: CustomerLocationUpdateRequest,
    principal: Annotated[CustomerPrincipal, Depends(get_customer_principal)],
    db: Session = Depends(get_db),
):
    c = db.get(Customer, principal.customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    if body.location is not None:
        # Only update location if customer has shared it or is updating preference
        c.location = body.location
    
    if body.share_location is not None:
        c.share_location = body.share_location
        
    db.commit()
    db.refresh(c)
    ph = db.get(Pharmacy, c.pharmacy_id)
    return _customer_out(c, ph.subdomain if ph else None)


@router.post("/login", response_model=CustomerAuthResponse)
def customer_login(body: CustomerLoginRequest, db: Session = Depends(get_db)):
    pharmacy = _get_pharmacy_by_subdomain(db, body.pharmacy_subdomain)
    uname = body.username.strip().lower()
    c = (
        db.query(Customer)
        .filter(Customer.pharmacy_id == pharmacy.id, Customer.username == uname)
        .first()
    )
    if not c or not verify_password(body.password, c.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = create_access_token(
        c.id,
        "customer",
        {"pharmacy_id": c.pharmacy_id, "pharmacy_subdomain": pharmacy.subdomain},
    )
    return CustomerAuthResponse(access_token=token, user=_customer_out(c, pharmacy.subdomain))


@router.post("/login/pin", response_model=CustomerAuthResponse)
def customer_login_pin(body: CustomerPinLoginRequest, db: Session = Depends(get_db)):
    pharmacy = _get_pharmacy_by_subdomain(db, body.pharmacy_subdomain)
    uname = body.username.strip().lower()
    c = (
        db.query(Customer)
        .filter(Customer.pharmacy_id == pharmacy.id, Customer.username == uname)
        .first()
    )
    if not c or not c.pin_hash or not verify_password(body.pin, c.pin_hash):
        raise HTTPException(status_code=401, detail="Invalid username or PIN")
    token = create_access_token(
        c.id,
        "customer",
        {"pharmacy_id": c.pharmacy_id, "pharmacy_subdomain": pharmacy.subdomain},
    )
    return CustomerAuthResponse(access_token=token, user=_customer_out(c, pharmacy.subdomain))


@router.get("/me", response_model=CustomerUserOut)
def customer_me(
    principal: Annotated[CustomerPrincipal, Depends(get_customer_principal)],
    db: Session = Depends(get_db),
):
    c = db.get(Customer, principal.customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    ph = db.get(Pharmacy, c.pharmacy_id)
    return _customer_out(c, ph.subdomain if ph else None)
