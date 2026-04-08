import os
import shutil
import uuid
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal, require_super_admin, get_customer_principal, CustomerPrincipal
from app.models import Ad, AdView, AdStatus, PlatformRole, Pharmacy, Subscription, SubscriptionStatus
from app.schemas import AdOut, AdCreateRequest

router = APIRouter(prefix="/ads", tags=["billing"])

@router.post("/upload", response_model=dict)
def upload_ad_media(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    file: UploadFile = File(...),
):
    if not p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Not associated with a pharmacy")
    
    os.makedirs("public/uploads/ads", exist_ok=True)
    ext = os.path.splitext(file.filename)[1]
    filename = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join("public/uploads/ads", filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    return {"url": f"/uploads/ads/{filename}"}

@router.post("", response_model=AdOut)
def create_ad(
    body: AdCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    if not p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Not associated with a pharmacy")
        
    ad = Ad(
        pharmacy_id=p.pharmacy_id,
        promoter_id=p.user_id,
        content_url=body.content_url,
        type=body.type,
        duration=body.duration,
        status=AdStatus.pending
    )
    db.add(ad)
    db.commit()
    db.refresh(ad)
    return ad

@router.put("/{ad_id}/status", response_model=AdOut)
def update_ad_status(
    ad_id: str,
    status: AdStatus,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    ad = db.get(Ad, ad_id)
    if not ad:
        raise HTTPException(status_code=404, detail="Ad not found")

    if status == AdStatus.active:
        active_sub = (
            db.query(Subscription)
            .filter(
                Subscription.pharmacy_id == ad.pharmacy_id,
                Subscription.status == SubscriptionStatus.active,
            )
            .first()
        )
        if not active_sub:
            raise HTTPException(
                status_code=400,
                detail="Cannot go live: pharmacy has no active subscription",
            )

    ad.status = status
    db.commit()
    db.refresh(ad)
    return ad

@router.get("", response_model=list[AdOut])
def list_ads_platform(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    q = db.query(Ad)
    if p.role != PlatformRole.super_admin:
        if not p.pharmacy_id:
            return []
        q = q.filter(Ad.pharmacy_id == p.pharmacy_id)
    return q.all()


# Customer endpoints
@router.get("/serve", response_model=list[dict])
def serve_ads(
    request: Request,
    pharmacy_slug: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(Ad, Pharmacy).join(Pharmacy, Ad.pharmacy_id == Pharmacy.id).filter(Ad.status == AdStatus.active)
    if pharmacy_slug:
        # Search by subdomain (primary tenant identifier) or slug
        from sqlalchemy import or_
        q = q.filter(or_(Pharmacy.subdomain == pharmacy_slug, Pharmacy.slug == pharmacy_slug))
        
    results = []
    for ad, pharm in q.limit(5).all():
        data = AdOut.model_validate(ad).model_dump()
        raw_url = str(data.get("content_url") or "").strip()
        media_url = raw_url
        if raw_url and not raw_url.startswith("http://") and not raw_url.startswith("https://"):
            # Normalize relative upload paths so customer clients can render media reliably.
            normalized = raw_url if raw_url.startswith("/") else f"/{raw_url}"
            if request is not None:
                media_url = f"{str(request.base_url).rstrip('/')}{normalized}"
            else:
                media_url = normalized
        data["media_url"] = media_url
        data["pharmacy_name"] = pharm.name
        results.append(data)
    return results

from pydantic import BaseModel
class AdViewEventRequest(BaseModel):
    skipped: bool

@router.post("/{ad_id}/views")
def record_ad_view(
    ad_id: str,
    body: AdViewEventRequest,
    db: Session = Depends(get_db),
    # Optional customer to track anonymous vs signed in
    # For now, we'll just allow any POST to record
):
    ad = db.get(Ad, ad_id)
    if not ad:
        raise HTTPException(status_code=404, detail="Ad not found")
        
    view = AdView(
        ad_id=ad.id,
        skipped=body.skipped
    )
    db.add(view)
    db.commit()
    return {"status": "ok"}
