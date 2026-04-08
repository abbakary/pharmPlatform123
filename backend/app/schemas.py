from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, List, Dict

from pydantic import BaseModel, EmailStr, Field, field_validator

# --- Platform auth ---


class PlatformLoginRequest(BaseModel):
    email: EmailStr
    password: str


class PlatformUserOut(BaseModel):
    id: str
    email: str
    display_name: str
    role: Literal["super_admin", "pharmacy_owner", "staff"]
    pharmacy_id: str | None
    pharmacy_slug: str | None = None
    status: str = "active"
    last_active: datetime | None = None

    model_config = {"from_attributes": True}


class CustomerOut(BaseModel):
    id: str
    name: str
    phone: str
    email: str | None
    total_orders: int
    total_spent: float
    last_order: str | None

    model_config = {"from_attributes": True}


class CustomerAnalytics(BaseModel):
    total_customers: int
    active_customers: int
    vip_customers: int
    segments: List[Dict[str, Any]]
    top_customers: List[Dict[str, Any]]


class PlatformUserCreateRequest(BaseModel):
    email: EmailStr
    display_name: str
    password: str = Field(min_length=6)
    role: Literal["super_admin", "pharmacy_owner", "staff"]
    pharmacy_id: str | None = None


class PlatformLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: PlatformUserOut


class PlatformPasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


# --- Staff Management ---


class StaffMemberOut(BaseModel):
    id: str
    full_name: str = Field(validation_alias="display_name")
    email: str
    role: str
    status: str
    last_active: datetime | None = None

    model_config = {"from_attributes": True, "populate_by_name": True}


class StaffCreateRequest(BaseModel):
    full_name: str = Field(alias="full_name")
    email: str = Field(alias="email")
    password: str = Field(min_length=6)
    role: str = "staff"
    status: str = "active"

    model_config = {"populate_by_name": True}


class StaffUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, alias="full_name")
    password: str | None = Field(default=None, min_length=6)
    role: str | None = None
    status: str | None = None

    model_config = {"populate_by_name": True}


# --- Customer auth ---


class CustomerRegisterRequest(BaseModel):
    full_name: str
    username: str = Field(min_length=2, max_length=120)
    phone: str
    email: str | None = None
    password: str = Field(min_length=6)
    pin: str | None = Field(default=None, min_length=4, max_length=4)
    pharmacy_subdomain: str
    accepted_terms: bool
    location: dict[str, Any] | None = None
    share_location: bool = True

    @field_validator("username")
    @classmethod
    def username_lower(cls, v: str) -> str:
        return v.strip().lower()


class CustomerLoginRequest(BaseModel):
    username: str
    password: str
    pharmacy_subdomain: str


class CustomerPinLoginRequest(BaseModel):
    username: str
    pin: str = Field(min_length=4, max_length=4)
    pharmacy_subdomain: str


class CustomerUserOut(BaseModel):
    id: str
    full_name: str
    username: str
    phone: str
    email: str | None
    pharmacy_subdomain: str | None
    pharmacy_id: str
    location: dict[str, Any] | None
    share_location: bool
    created_at: datetime
    created_by_staff: bool

    model_config = {"from_attributes": True}


class CustomerLocationUpdateRequest(BaseModel):
    location: dict[str, Any] | None = None
    share_location: bool | None = None


class CustomerAuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: CustomerUserOut


class StaffCreateCustomerRequest(BaseModel):
    full_name: str
    phone: str
    email: str | None = None
    username: str | None = None
    password: str | None = None
    pin: str | None = Field(default=None, min_length=4, max_length=4)
    location: dict[str, Any] | None = None


class StaffCreateCustomerResponse(BaseModel):
    success: bool
    error: str | None = None
    credentials: dict[str, str] | None = None
    user: CustomerUserOut | None = None


# --- Pharmacy ---

class PharmacyCreateRequest(BaseModel):
    name: str
    slug: str | None = None
    subdomain: str
    location: str = ""
    owner_name: str = ""
    phone: str = ""
    email: str = ""
    lat: float | None = None
    lng: float | None = None
    logo_url: str | None = None
    status: Literal["active", "pending", "suspended"] = "pending"
    customer_portal_origin_override: str | None = None
    business_license_no: str | None = None
    tin_number: str | None = None
    business_license_doc_url: str | None = None
    tin_cert_doc_url: str | None = None
    owner_id_doc_url: str | None = None
    verified_legal_pharmacy: bool = False
    place_name: str | None = None
    area: str | None = None
    city: str | None = None
    country: str | None = None


class PharmacyOut(BaseModel):
    id: str
    name: str
    slug: str
    subdomain: str
    location: str
    status: str
    owner: str = Field(validation_alias="owner_name")
    phone: str
    email: str
    logo_url: str | None = None
    total_revenue: int
    monthly_revenue: int
    active_users: int
    coordinates: tuple[float, float] | None = None
    customer_portal_origin_override: str | None = None
    customer_mobile_app_url: str
    business_license_no: str | None = None
    tin_number: str | None = None
    business_license_doc_url: str | None = None
    tin_cert_doc_url: str | None = None
    owner_id_doc_url: str | None = None
    verified_legal_pharmacy: bool = False
    place_name: str | None = None
    area: str | None = None
    city: str | None = None
    country: str | None = None

    model_config = {"from_attributes": True, "populate_by_name": True}

    @classmethod
    def from_orm_pharmacy(cls, p: Any) -> PharmacyOut:
        from app.config import settings

        coords = None
        if p.lat is not None and p.lng is not None:
            coords = (p.lat, p.lng)
        override = getattr(p, "customer_portal_origin_override", None)
        base = (override or settings.public_customer_app_base_url or "").rstrip("/")
        slug = getattr(p, "slug", "") or ""
        # New pattern: /[slug]
        mobile = f"{base}/{slug}" if base else f"/{slug}"
        return cls(
            id=p.id,
            name=p.name,
            slug=slug,
            subdomain=p.subdomain,
            location=p.location,
            status=p.status.value if hasattr(p.status, "value") else str(p.status),
            owner=p.owner_name,
            phone=p.phone,
            email=p.email,
            logo_url=p.logo_url,
            total_revenue=p.total_revenue,
            monthly_revenue=p.monthly_revenue,
            active_users=p.active_users,
            coordinates=coords,
            customer_portal_origin_override=override,
            customer_mobile_app_url=mobile,
            business_license_no=getattr(p, "business_license_no", None),
            tin_number=getattr(p, "tin_number", None),
            business_license_doc_url=getattr(p, "business_license_doc_url", None),
            tin_cert_doc_url=getattr(p, "tin_cert_doc_url", None),
            owner_id_doc_url=getattr(p, "owner_id_doc_url", None),
            verified_legal_pharmacy=getattr(p, "verified_legal_pharmacy", False),
            place_name=getattr(p, "place_name", None),
            area=getattr(p, "area", None),
            city=getattr(p, "city", None),
            country=getattr(p, "country", None),
        )


class PharmacyPatchRequest(BaseModel):
    name: str | None = None
    slug: str | None = None
    location: str | None = None
    status: Literal["active", "pending", "suspended"] | None = None
    owner_name: str | None = None
    phone: str | None = None
    email: str | None = None
    lat: float | None = None
    lng: float | None = None
    logo_url: str | None = None
    customer_portal_origin_override: str | None = None
    business_license_no: str | None = None
    tin_number: str | None = None
    business_license_doc_url: str | None = None
    tin_cert_doc_url: str | None = None
    owner_id_doc_url: str | None = None
    verified_legal_pharmacy: bool | None = None
    place_name: str | None = None
    area: str | None = None
    city: str | None = None
    country: str | None = None


# --- Inventory & Products ---

class GlobalCategoryOut(BaseModel):
    id: str
    name: str
    icon: str | None = None
    model_config = {"from_attributes": True}


class ProductTemplateOut(BaseModel):
    id: str
    category_id: str
    name: str
    generic_name: str | None = None
    strength: str | None = None
    form: str | None = None
    description: str | None = None
    image_url: str | None = None
    requires_prescription: bool = False
    aliases: list[str] | None = None
    model_config = {"from_attributes": True}


class CategoryCreateRequest(BaseModel):
    name: str

class CategoryOut(BaseModel):
    id: str
    pharmacy_id: str
    name: str

    model_config = {"from_attributes": True}


class SubCategoryCreateRequest(BaseModel):
    category_id: str
    name: str

class SubCategoryOut(BaseModel):
    id: str
    category_id: str
    pharmacy_id: str
    name: str

    model_config = {"from_attributes": True}


class BatchCreateRequest(BaseModel):
    product_id: str
    batch_no: str | None = None
    expiry_date: str | None = None
    quantity: int = 0
    buy_price: int = 0
    sell_price: int = 0

class BatchOut(BaseModel):
    id: str
    product_id: str
    pharmacy_id: str
    batch_no: str
    expiry_date: str
    quantity: int
    buy_price: int
    sell_price: int

    model_config = {"from_attributes": True}


# --- Product ---


class PackageLevelIn(BaseModel):
    id: str
    name: str
    base_units_per_package: int = Field(alias="baseUnitsPerPackage")
    price: int | None = None

    model_config = {"populate_by_name": True}


class ProductCreateRequest(BaseModel):
    template_id: str | None = Field(default=None, alias="templateId")
    name: str
    generic_name: str | None = Field(default=None, alias="genericName")
    strength: str | None = None
    form: str | None = None
    category: str = "medicines"
    subcategory_id: str | None = Field(default=None, alias="subcategoryId")
    price: int
    stock: int = 0
    expiry_date: str = Field(default="", alias="expiryDate")
    image: str = ""
    description: str = ""
    requires_prescription: bool = Field(default=False, alias="requiresPrescription")
    base_unit_label: str | None = Field(default=None, alias="baseUnitLabel")
    unit_form: str | None = Field(default=None, alias="unitForm")
    packaging_levels: list[dict[str, Any]] | None = Field(default=None, alias="packagingLevels")
    master_product_id: str | None = Field(default=None, alias="masterProductId")
    supplier_id: str | None = Field(default=None, alias="supplierId")
    purchase_price: int | None = Field(default=None, alias="purchasePrice")
    last_supply_date: str | None = Field(default=None, alias="lastSupplyDate")

    model_config = {"populate_by_name": True}


class ProductOut(BaseModel):
    id: str
    templateId: str | None = None
    name: str
    genericName: str | None = None
    strength: str | None = None
    form: str | None = None
    category: str
    subcategoryId: str | None = None
    price: int
    stock: int
    expiryDate: str
    image: str
    description: str
    requiresPrescription: bool
    baseUnitLabel: str | None = None
    unitForm: str | None = None
    packagingLevels: list[dict[str, Any]] | None = None
    masterProductId: str | None = None
    supplierId: str | None = None
    purchasePrice: int | None = None
    lastSupplyDate: str | None = None
    pharmacy_id: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_product(cls, pr: Any) -> ProductOut:
        return cls(
            id=pr.id,
            templateId=getattr(pr, "template_id", None),
            name=pr.name,
            genericName=getattr(pr, "generic_name", None),
            strength=getattr(pr, "strength", None),
            form=getattr(pr, "form", None),
            category=pr.category,
            subcategoryId=getattr(pr, "subcategory_id", None),
            price=pr.price,
            stock=pr.stock,
            expiryDate=pr.expiry_date,
            image=pr.image,
            description=pr.description,
            requiresPrescription=pr.requires_prescription,
            baseUnitLabel=pr.base_unit_label,
            unitForm=pr.unit_form,
            packagingLevels=pr.packaging_levels,
            masterProductId=pr.master_product_id,
            supplierId=pr.supplier_id,
            purchasePrice=pr.purchase_price,
            lastSupplyDate=pr.last_supply_date,
            pharmacy_id=pr.pharmacy_id,
        )


class ProductPatchRequest(BaseModel):
    name: str | None = None
    generic_name: str | None = Field(default=None, alias="genericName")
    strength: str | None = None
    form: str | None = None
    category: str | None = None
    subcategory_id: str | None = Field(default=None, alias="subcategoryId")
    price: int | None = None
    stock: int | None = None
    expiry_date: str | None = Field(default=None, alias="expiryDate")
    image: str | None = None
    description: str | None = None
    requires_prescription: bool | None = Field(default=None, alias="requiresPrescription")
    base_unit_label: str | None = Field(default=None, alias="baseUnitLabel")
    unit_form: str | None = Field(default=None, alias="unitForm")
    packaging_levels: list[dict[str, Any]] | None = Field(default=None, alias="packagingLevels")

    model_config = {"populate_by_name": True}


# --- Rx orders ---


class SaleCreateRequest(BaseModel):
    items: list[dict[str, Any]]
    total_tzs: int
    payment_method: str = "cash"


class SaleOut(BaseModel):
    id: str
    pharmacy_id: str
    staff_id: str
    items: list[dict[str, Any]]
    total_tzs: int
    payment_method: str
    created_at: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_sale(cls, s: Any) -> "SaleOut":
        return cls(
            id=s.id,
            pharmacy_id=s.pharmacy_id,
            staff_id=s.staff_id,
            items=s.items,
            total_tzs=s.total_tzs,
            payment_method=s.payment_method,
            created_at=s.created_at,
        )


class RxOrderLineIn(BaseModel):
    productId: str
    name: str
    quantity: int
    sellPackageId: str
    requiresPrescription: bool = False


class RxOrderSubmitRequest(BaseModel):
    customer_name: str
    customer_phone: str
    customer_username: str
    pharmacy_subdomain: str
    items: list[RxOrderLineIn]
    prescription_file_name: str = ""
    prescription_file_url: str = ""
    total_tzs: int


class OrderPaymentRecordIn(BaseModel):
    method: Literal["cash", "mpesa", "tigopesa", "airtel_money", "bank", "other"]
    amount_tzs: int = Field(alias="amountTZS")
    reference_note: str | None = None

    model_config = {"populate_by_name": True}


class RxOrderOut(BaseModel):
    id: str
    createdAt: str
    customerName: str
    customerPhone: str
    customerUsername: str
    pharmacySubdomain: str | None
    items: list[dict[str, Any]]
    prescriptionFileName: str
    prescriptionFileUrl: str = ""
    totalTZS: int
    status: str
    staffNote: str | None
    paymentRecords: list[dict[str, Any]]

    @classmethod
    def from_orm_rx(cls, o: Any) -> RxOrderOut:
        return cls(
            id=o.id,
            createdAt=o.created_at.isoformat() if hasattr(o.created_at, "isoformat") else str(o.created_at),
            customerName=o.customer_name,
            customerPhone=o.customer_phone,
            customerUsername=o.customer_username,
            pharmacySubdomain=o.pharmacy_subdomain,
            items=list(o.items or []),
            prescriptionFileName=o.prescription_file_name,
            prescriptionFileUrl=getattr(o, "prescription_file_url", "") or "",
            totalTZS=o.total_tzs,
            status=o.status.value if hasattr(o.status, "value") else str(o.status),
            staffNote=o.staff_note,
            paymentRecords=list(o.payment_records or []),
        )


class RxStatusPatchRequest(BaseModel):
    status: Literal["pending", "approved", "processing", "ready", "delivered", "rejected", "cancelled"]
    staff_note: str | None = None


# --- Subscriptions & Ads ---

class PlanOut(BaseModel):
    id: str
    name: str
    price: int
    duration_days: int
    features: list[str]

    model_config = {"from_attributes": True}


class PlanCreateRequest(BaseModel):
    name: str
    price: int
    duration_days: int
    features: list[str]


class PlanPatchRequest(BaseModel):
    name: str | None = None
    price: int | None = None
    duration_days: int | None = None
    features: list[str] | None = None


class SubscriptionOut(BaseModel):
    id: str
    pharmacy_id: str
    plan_id: str
    start_date: datetime
    end_date: datetime
    status: str

    model_config = {"from_attributes": True}


class SubscriptionCreateRequest(BaseModel):
    plan_id: str


class AdOut(BaseModel):
    id: str
    pharmacy_id: str
    promoter_id: str | None
    content_url: str
    type: str
    duration: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AdCreateRequest(BaseModel):
    content_url: str
    type: Literal["image", "video"]
    duration: int = 5


class PaymentOut(BaseModel):
    id: str
    user_id: str
    subscription_id: str | None
    ad_id: str | None
    amount: int
    method: str
    reference: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ManualPaymentRequest(BaseModel):
    subscription_id: str | None = None
    ad_id: str | None = None
    amount: int
    method: Literal["bank", "mobile_money"] = "mobile_money"
    reference: str
