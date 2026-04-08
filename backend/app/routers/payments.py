from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal, require_super_admin
from app.models import Payment, PaymentStatus, Subscription, SubscriptionStatus
from app.schemas import PaymentOut, ManualPaymentRequest

router = APIRouter(prefix="/payments", tags=["billing"])

@router.post("/manual", response_model=PaymentOut)
def submit_manual_payment(
    body: ManualPaymentRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    payment = Payment(
        user_id=p.user_id,
        subscription_id=body.subscription_id,
        ad_id=body.ad_id,
        amount=body.amount,
        method=body.method,
        reference=body.reference,
        status=PaymentStatus.pending
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment

@router.put("/{payment_id}/status", response_model=PaymentOut)
def update_payment_status(
    payment_id: str,
    status: PaymentStatus,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    payment = db.get(Payment, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
        
    payment.status = status
    
    # If the payment is confirmed and tied to a subscription, activate it.
    if status == PaymentStatus.confirmed:
        if payment.subscription_id:
            sub = db.get(Subscription, payment.subscription_id)
            if sub:
                sub.status = SubscriptionStatus.active
                # Also activate any approved ads for this pharmacy if they just got a subscription
                from app.models import Ad, AdStatus
                db.query(Ad).filter(
                    Ad.pharmacy_id == sub.pharmacy_id, 
                    Ad.status == AdStatus.approved
                ).update({"status": AdStatus.active})
        
        if payment.ad_id:
            from app.models import Ad, AdStatus
            ad = db.get(Ad, payment.ad_id)
            if ad:
                ad.status = AdStatus.active
            
    db.commit()
    db.refresh(payment)
    return payment

@router.get("", response_model=list[PaymentOut])
def list_payments(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    from app.models import PlatformRole
    q = db.query(Payment)
    if p.role != PlatformRole.super_admin:
        q = q.filter(Payment.user_id == p.user_id)
    return q.all()
