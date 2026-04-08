import uuid
from typing import Annotated

import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import PlatformPrincipal, assert_pharmacy_access, get_platform_principal
from app.models import PlatformRole, Product, Category, SubCategory, Batch, GlobalCategory, ProductTemplate
from app.schemas import (
    ProductCreateRequest, ProductOut, ProductPatchRequest,
    CategoryCreateRequest, CategoryOut,
    SubCategoryCreateRequest, SubCategoryOut,
    BatchCreateRequest, BatchOut,
    GlobalCategoryOut, ProductTemplateOut
)

router = APIRouter(prefix="/products", tags=["products"])


def _resolve_pharmacy_id(p: PlatformPrincipal, query_pharmacy_id: str | None) -> str:
    if p.role == PlatformRole.super_admin:
        if not query_pharmacy_id:
            raise HTTPException(status_code=400, detail="Query param pharmacy_id required for super admin")
        return query_pharmacy_id
    if not p.pharmacy_id:
        raise HTTPException(status_code=403, detail="No pharmacy assigned")
    if query_pharmacy_id and query_pharmacy_id != p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Cannot access other pharmacy")
    return p.pharmacy_id


@router.get("", response_model=list[ProductOut])
def list_products(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    rows = db.query(Product).filter(Product.pharmacy_id == pid).order_by(Product.name).all()
    return [ProductOut.from_orm_product(r) for r in rows]


@router.post("", response_model=ProductOut)
def create_product(
    body: ProductCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.staff, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Only staff, owner, or super admin can create products")
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    raw = body.model_dump(by_alias=True)

    # Validate subcategory belongs to this pharmacy
    subcategory_id = raw.get("subcategoryId")
    if subcategory_id:
        subcategory = db.query(SubCategory).filter(
            SubCategory.id == subcategory_id,
            SubCategory.pharmacy_id == pid
        ).first()
        if not subcategory:
            raise HTTPException(status_code=400, detail="Subcategory not found for this pharmacy")

    pr = Product(
        id=str(uuid.uuid4()),
        pharmacy_id=pid,
        template_id=raw.get("templateId"),
        name=raw["name"],
        generic_name=raw.get("genericName"),
        strength=raw.get("strength"),
        form=raw.get("form"),
        category=raw.get("category", "medicines"),
        subcategory_id=subcategory_id,
        price=int(raw["price"]),
        stock=int(raw.get("stock", 0)),
        expiry_date=raw.get("expiryDate") or "",
        image=raw.get("image") or "",
        description=raw.get("description") or "",
        requires_prescription=bool(raw.get("requiresPrescription", False)),
        base_unit_label=raw.get("baseUnitLabel"),
        unit_form=raw.get("unitForm"),
        packaging_levels=raw.get("packagingLevels"),
        master_product_id=raw.get("masterProductId"),
        supplier_id=raw.get("supplierId"),
        purchase_price=raw.get("purchasePrice"),
        last_supply_date=raw.get("lastSupplyDate"),
    )
    db.add(pr)
    db.commit()
    db.refresh(pr)
    return ProductOut.from_orm_product(pr)


# --- Global Templates & AI ---

@router.get("/global/categories", response_model=list[GlobalCategoryOut])
def list_global_categories(
    db: Session = Depends(get_db)
):
    return db.query(GlobalCategory).all()


@router.get("/global/templates", response_model=list[ProductTemplateOut])
def list_global_templates(
    category_id: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(ProductTemplate)
    if category_id:
        query = query.filter(ProductTemplate.category_id == category_id)
    return query.all()


@router.get("/suggest")
def suggest_product(q: str, db: Session = Depends(get_db)):
    """
    Search product templates by name or alias.
    This replaces the mock logic with real database template search.
    """
    q_words = q.lower().split()
    if not q_words:
        return []
    
    # Simple keyword search on templates
    # In production, this would use full-text search or an embedding-based vector search
    templates = db.query(ProductTemplate).all()
    matched = []
    for t in templates:
        searchable = f"{t.name} {t.generic_name or ''} {' '.join(t.aliases or [])}".lower()
        if all(word in searchable for word in q_words):
            matched.append({
                "template_id": t.id,
                "name": t.name,
                "generic_name": t.generic_name,
                "strength": t.strength,
                "form": t.form,
                "category": t.category.name if t.category else "Uncategorized",
                "description": t.description,
                "image": t.image_url,
                "requires_prescription": t.requires_prescription
            })
            if len(matched) >= 10:
                break
                
    return matched


# --- Image Upload ---

@router.post("/upload")
def upload_product_image(
    file: UploadFile = File(...),
    p: PlatformPrincipal = Depends(get_platform_principal)
):
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.staff, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    upload_dir = "public/uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = os.path.join(upload_dir, filename)
    
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    return {"url": f"/uploads/{filename}"}


# --- Categories ---

@router.get("/categories", response_model=list[CategoryOut])
def list_categories(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    rows = db.query(Category).filter(Category.pharmacy_id == pid).order_by(Category.name).all()
    
    # Auto-seed default global categories for new pharmacies if they have none
    if not rows:
        global_cats = db.query(GlobalCategory).all()
        if global_cats:
            for gcat in global_cats:
                cat_id = str(uuid.uuid4())
                db.add(Category(
                    id=cat_id,
                    pharmacy_id=pid,
                    name=gcat.name
                ))
                # Also seed a default "General Shelf" for each category
                db.add(SubCategory(
                    id=str(uuid.uuid4()),
                    category_id=cat_id,
                    pharmacy_id=pid,
                    name="General Shelf"
                ))
            db.commit()
            rows = db.query(Category).filter(Category.pharmacy_id == pid).order_by(Category.name).all()
            
    return rows

@router.post("/categories", response_model=CategoryOut)
def create_category(
    body: CategoryCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    cat = Category(
        id=str(uuid.uuid4()),
        pharmacy_id=pid,
        name=body.name
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


# --- SubCategories ---

@router.get("/categories/{category_id}/subcategories", response_model=list[SubCategoryOut])
def list_subcategories(
    category_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    rows = db.query(SubCategory).filter(SubCategory.pharmacy_id == pid, SubCategory.category_id == category_id).order_by(SubCategory.name).all()
    return rows

@router.post("/subcategories", response_model=SubCategoryOut)
def create_subcategory(
    body: SubCategoryCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    # Verify category belongs to this pharmacy
    category = db.query(Category).filter(
        Category.id == body.category_id,
        Category.pharmacy_id == pid
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found for this pharmacy")

    sub = SubCategory(
        id=str(uuid.uuid4()),
        category_id=body.category_id,
        pharmacy_id=pid,
        name=body.name
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


# --- Batches ---

@router.get("/batches", response_model=list[BatchOut])
def list_batches(
    product_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    rows = db.query(Batch).filter(Batch.pharmacy_id == pid, Batch.product_id == product_id).all()
    return rows

@router.post("/batches", response_model=BatchOut)
def create_batch(
    body: BatchCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    batch = Batch(
        id=str(uuid.uuid4()),
        product_id=body.product_id,
        pharmacy_id=pid,
        batch_no=body.batch_no or "",
        expiry_date=body.expiry_date or "",
        quantity=body.quantity,
        buy_price=body.buy_price,
        sell_price=body.sell_price
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    # Also update the product total stock (verify product belongs to this pharmacy)
    product = db.query(Product).filter(
        Product.id == body.product_id,
        Product.pharmacy_id == pid
    ).first()
    if product:
        product.stock += body.quantity
        db.commit()
    return batch


# --- Wildcard Product Endpoints MUST be at the bottom ---

@router.get("/{product_id}", response_model=ProductOut)
def get_product(
    product_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    pr = db.get(Product, product_id)
    if not pr or pr.pharmacy_id != pid:
        raise HTTPException(status_code=404, detail="Product not found")
    return ProductOut.from_orm_product(pr)


@router.patch("/{product_id}", response_model=ProductOut)
def patch_product(
    product_id: str,
    body: ProductPatchRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.staff, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Only staff, owner, or super admin can update products")
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    pr = db.get(Product, product_id)
    if not pr or pr.pharmacy_id != pid:
        raise HTTPException(status_code=404, detail="Product not found")
    data = body.model_dump(exclude_unset=True, by_alias=True)

    # Validate subcategory if being changed
    if "subcategoryId" in data and data["subcategoryId"]:
        subcategory = db.query(SubCategory).filter(
            SubCategory.id == data["subcategoryId"],
            SubCategory.pharmacy_id == pid
        ).first()
        if not subcategory:
            raise HTTPException(status_code=400, detail="Subcategory not found for this pharmacy")

    field_map = {
        "name": "name",
        "genericName": "generic_name",
        "strength": "strength",
        "form": "form",
        "category": "category",
        "subcategoryId": "subcategory_id",
        "price": "price",
        "stock": "stock",
        "expiryDate": "expiry_date",
        "image": "image",
        "description": "description",
        "requiresPrescription": "requires_prescription",
        "baseUnitLabel": "base_unit_label",
        "unitForm": "unit_form",
        "packagingLevels": "packaging_levels",
    }
    for json_key, attr in field_map.items():
        if json_key in data:
            setattr(pr, attr, data[json_key])
    db.commit()
    db.refresh(pr)
    return ProductOut.from_orm_product(pr)


@router.delete("/{product_id}")
def delete_product(
    product_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
    pharmacy_id: str | None = None,
):
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.staff, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Only staff, owner, or super admin can delete products")
    pid = _resolve_pharmacy_id(p, pharmacy_id)
    assert_pharmacy_access(p, pid)
    pr = db.get(Product, product_id)
    if not pr or pr.pharmacy_id != pid:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(pr)
    db.commit()
    return {"ok": True}


# ─── Prescription File Upload (customer-facing) ──────────────────────────────

from fastapi import Form
from app.deps import get_customer_principal, CustomerPrincipal

rx_router = APIRouter(prefix="/prescriptions", tags=["prescriptions"])


@rx_router.post("/upload")
async def upload_prescription(
    principal: Annotated[CustomerPrincipal, Depends(get_customer_principal)],
    file: UploadFile = File(...),
):
    """Upload a prescription document. Returns the public URL."""
    UPLOAD_DIR = "public/uploads/prescriptions"
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    ext = os.path.splitext(file.filename or "prescription.jpg")[1] or ".jpg"
    safe_name = f"rx-{uuid.uuid4().hex[:12]}{ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_name)

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    finally:
        await file.close()

    public_url = f"/uploads/prescriptions/{safe_name}"
    return {"url": public_url, "filename": safe_name}
