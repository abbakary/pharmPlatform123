from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal, require_super_admin
from app.models import Plan, Subscription, SubscriptionStatus, PlatformRole
from app.schemas import PlanOut, PlanCreateRequest, PlanPatchRequest, SubscriptionOut, SubscriptionCreateRequest

router = APIRouter(prefix="/plans", tags=["billing"])

@router.post("", response_model=PlanOut)
def create_plan(
    body: PlanCreateRequest,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    plan = Plan(**body.model_dump())
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan

@router.get("", response_model=list[PlanOut])
def list_plans(db: Session = Depends(get_db)):
    return db.query(Plan).all()


@router.put("/{plan_id}", response_model=PlanOut)
def update_plan(
    plan_id: str,
    body: PlanPatchRequest,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    plan = db.get(Plan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    patch = body.model_dump(exclude_none=True)
    for k, v in patch.items():
        setattr(plan, k, v)
    db.commit()
    db.refresh(plan)
    return plan


@router.delete("/{plan_id}", response_model=dict)
def delete_plan(
    plan_id: str,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    plan = db.get(Plan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    in_use = db.query(Subscription).filter(Subscription.plan_id == plan_id).count()
    if in_use > 0:
        raise HTTPException(status_code=400, detail="Cannot delete plan that has subscriptions")

    db.delete(plan)
    db.commit()
    return {"status": "deleted"}

sub_router = APIRouter(prefix="/subscriptions", tags=["billing"])

@sub_router.post("", response_model=SubscriptionOut)
def create_subscription(
    body: SubscriptionCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    if not p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Not associated with a pharmacy")
    
    plan = db.get(Plan, body.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
        
    from datetime import datetime, timezone, timedelta
    now = datetime.now(timezone.utc)
    end_time = now + timedelta(days=plan.duration_days)

    sub = Subscription(
        pharmacy_id=p.pharmacy_id,
        plan_id=plan.id,
        start_date=now,
        end_date=end_time,
        status=SubscriptionStatus.pending
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub

@sub_router.get("", response_model=list[SubscriptionOut])
def list_subscriptions(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    q = db.query(Subscription)
    if p.role != PlatformRole.super_admin:
        if not p.pharmacy_id:
            return []
        q = q.filter(Subscription.pharmacy_id == p.pharmacy_id)
    return q.all()
