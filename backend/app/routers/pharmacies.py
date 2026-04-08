from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import PlatformPrincipal, assert_pharmacy_access, get_platform_principal, require_super_admin
from app.models import Pharmacy, PharmacyStatus, PlatformRole
from app.schemas import PharmacyCreateRequest, PharmacyOut, PharmacyPatchRequest
from app.utils import generate_unique_slug

router = APIRouter(prefix="/pharmacies", tags=["pharmacies"])


@router.get("", response_model=list[PharmacyOut])
def list_pharmacies(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    q = db.query(Pharmacy)
    if p.role != PlatformRole.super_admin:
        if not p.pharmacy_id:
            return []
        q = q.filter(Pharmacy.id == p.pharmacy_id)
    return [PharmacyOut.from_orm_pharmacy(x) for x in q.order_by(Pharmacy.name).all()]


@router.get("/{pharmacy_id}", response_model=PharmacyOut)
def get_pharmacy(
    pharmacy_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    assert_pharmacy_access(p, pharmacy_id)
    row = db.get(Pharmacy, pharmacy_id)
    if not row:
        raise HTTPException(status_code=404, detail="Pharmacy not found")
    return PharmacyOut.from_orm_pharmacy(row)


@router.post("", response_model=PharmacyOut)
def create_pharmacy(
    body: PharmacyCreateRequest,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    sub = body.subdomain.strip().lower()
    if db.query(Pharmacy).filter(Pharmacy.subdomain == sub).first():
        raise HTTPException(status_code=400, detail="Subdomain already exists")
    
    # Generate unique slug from name if not provided
    slug = body.slug.strip().lower() if body.slug else generate_unique_slug(db, body.name)
    if db.query(Pharmacy).filter(Pharmacy.slug == slug).first():
        # If provided slug exists, make it unique
        slug = generate_unique_slug(db, slug)

    row = Pharmacy(
        name=body.name.strip(),
        slug=slug,
        subdomain=sub,
        location=body.location.strip(),
        owner_name=body.owner_name.strip(),
        phone=body.phone.strip(),
        email=str(body.email).strip(),
        lat=body.lat,
        lng=body.lng,
        logo_url=(body.logo_url or "").strip() or None,
        status=PharmacyStatus(body.status),
        customer_portal_origin_override=(body.customer_portal_origin_override or "").strip() or None,
        business_license_no=(body.business_license_no or "").strip() or None,
        tin_number=(body.tin_number or "").strip() or None,
        business_license_doc_url=(body.business_license_doc_url or "").strip() or None,
        tin_cert_doc_url=(body.tin_cert_doc_url or "").strip() or None,
        owner_id_doc_url=(body.owner_id_doc_url or "").strip() or None,
        verified_legal_pharmacy=body.verified_legal_pharmacy,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return PharmacyOut.from_orm_pharmacy(row)


@router.patch("/{pharmacy_id}", response_model=PharmacyOut)
def patch_pharmacy(
    pharmacy_id: str,
    body: PharmacyPatchRequest,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    row = db.get(Pharmacy, pharmacy_id)
    if not row:
        raise HTTPException(status_code=404, detail="Pharmacy not found")
    data = body.model_dump(exclude_unset=True)
    if "status" in data and data["status"] is not None:
        row.status = PharmacyStatus(data["status"])
        del data["status"]
    
    if "slug" in data and data["slug"]:
        slug = data["slug"].strip().lower()
        if db.query(Pharmacy).filter(Pharmacy.slug == slug, Pharmacy.id != pharmacy_id).first():
             raise HTTPException(status_code=400, detail="Slug already exists")
        row.slug = slug
        del data["slug"]

    for k, v in data.items():
        if not hasattr(row, k):
            continue
        if k in ["customer_portal_origin_override", "logo_url"] and v is not None:
            setattr(row, k, (v or "").strip() or None)
            continue
        if v is not None:
            setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return PharmacyOut.from_orm_pharmacy(row)
