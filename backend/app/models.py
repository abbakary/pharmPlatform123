from __future__ import annotations

import enum
import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum as SQLEnum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PlatformRole(str, enum.Enum):
    super_admin = "super_admin"
    pharmacy_owner = "pharmacy_owner"
    staff = "staff"


class PharmacyStatus(str, enum.Enum):
    active = "active"
    pending = "pending"
    suspended = "suspended"


class RxOrderStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    processing = "processing"
    ready = "ready"
    delivered = "delivered"
    rejected = "rejected"
    cancelled = "cancelled"


class SubscriptionStatus(str, enum.Enum):
    active = "active"
    expired = "expired"
    cancelled = "cancelled"
    pending = "pending"


class AdType(str, enum.Enum):
    image = "image"
    video = "video"


class AdStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    active = "active"
    paused = "paused"


class PaymentStatus(str, enum.Enum):
    pending = "pending"
    confirmed = "confirmed"
    rejected = "rejected"


class Pharmacy(Base):
    __tablename__ = "pharmacies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    subdomain: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    location: Mapped[str] = mapped_column(String(255), default="")
    status: Mapped[PharmacyStatus] = mapped_column(SQLEnum(PharmacyStatus), default=PharmacyStatus.active)
    owner_name: Mapped[str] = mapped_column(String(255), default="")
    phone: Mapped[str] = mapped_column(String(64), default="")
    email: Mapped[str] = mapped_column(String(255), default="")
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    logo_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    total_revenue: Mapped[int] = mapped_column(Integer, default=0)
    monthly_revenue: Mapped[int] = mapped_column(Integer, default=0)
    active_users: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    # Optional full origin (https://shop.client.com) — overrides public_customer_app_base_url for link generation.
    customer_portal_origin_override: Mapped[str | None] = mapped_column(String(512), nullable=True)

    # Legal Verification / Law compliance
    business_license_no: Mapped[str | None] = mapped_column(String(120), nullable=True)
    tin_number: Mapped[str | None] = mapped_column(String(120), nullable=True)
    business_license_doc_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    tin_cert_doc_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    owner_id_doc_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    verified_legal_pharmacy: Mapped[bool] = mapped_column(Boolean, default=False)

    # Structured Location Data
    place_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    area: Mapped[str | None] = mapped_column(String(255), nullable=True)
    city: Mapped[str | None] = mapped_column(String(255), nullable=True)
    country: Mapped[str | None] = mapped_column(String(255), nullable=True)

    platform_users: Mapped[list[PlatformUser]] = relationship(back_populates="pharmacy")
    customers: Mapped[list[Customer]] = relationship(back_populates="pharmacy")
    products: Mapped[list[Product]] = relationship(back_populates="pharmacy")
    rx_orders: Mapped[list[RxOrder]] = relationship(back_populates="pharmacy")
    sales: Mapped[list[Sale]] = relationship(back_populates="pharmacy")
    categories: Mapped[list["Category"]] = relationship(back_populates="pharmacy")
    subcategories: Mapped[list["SubCategory"]] = relationship(back_populates="pharmacy")
    subscriptions: Mapped[list["Subscription"]] = relationship(back_populates="pharmacy")
    ads: Mapped[list["Ad"]] = relationship(back_populates="pharmacy")


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    name: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="categories")
    subcategories: Mapped[list["SubCategory"]] = relationship(back_populates="category")


class SubCategory(Base):
    __tablename__ = "subcategories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    category_id: Mapped[str] = mapped_column(String(36), ForeignKey("categories.id"))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    name: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="subcategories")
    category: Mapped[Category] = relationship(back_populates="subcategories")
    products: Mapped[list["Product"]] = relationship(back_populates="subcategory")


class PlatformUser(Base):
    __tablename__ = "platform_users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(255))
    role: Mapped[PlatformRole] = mapped_column(SQLEnum(PlatformRole))
    pharmacy_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("pharmacies.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="active")
    last_active: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy | None] = relationship(back_populates="platform_users")


class Customer(Base):
    __tablename__ = "customers"
    __table_args__ = (UniqueConstraint("pharmacy_id", "username", name="uq_customer_pharmacy_username"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    username: Mapped[str] = mapped_column(String(120))
    password_hash: Mapped[str] = mapped_column(String(255))
    pin_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    full_name: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(64))
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    location: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    share_location: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by_staff: Mapped[bool] = mapped_column(Boolean, default=False)
    accepted_terms: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="customers")


class GlobalCategory(Base):
    __tablename__ = "global_categories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255), unique=True)
    icon: Mapped[str | None] = mapped_column(String(32), nullable=True)

    templates: Mapped[list[ProductTemplate]] = relationship(back_populates="category")


class ProductTemplate(Base):
    __tablename__ = "product_templates"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    category_id: Mapped[str] = mapped_column(String(36), ForeignKey("global_categories.id"))
    name: Mapped[str] = mapped_column(String(255))
    generic_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    strength: Mapped[str | None] = mapped_column(String(64), nullable=True)
    form: Mapped[str | None] = mapped_column(String(64), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    image_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    requires_prescription: Mapped[bool] = mapped_column(Boolean, default=False)
    aliases: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)  # ["Panadol", "PCM"]

    category: Mapped[GlobalCategory] = relationship(back_populates="templates")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    template_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("product_templates.id"), nullable=True)
    subcategory_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("subcategories.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(255))
    generic_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    strength: Mapped[str | None] = mapped_column(String(64), nullable=True)
    form: Mapped[str | None] = mapped_column(String(64), nullable=True)
    category: Mapped[str] = mapped_column(String(64), default="medicines")
    price: Mapped[int] = mapped_column(Integer)
    stock: Mapped[int] = mapped_column(Integer, default=0)
    expiry_date: Mapped[str] = mapped_column(String(32), default="")
    image: Mapped[str] = mapped_column(String(512), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    requires_prescription: Mapped[bool] = mapped_column(Boolean, default=False)
    base_unit_label: Mapped[str | None] = mapped_column(String(64), nullable=True)
    unit_form: Mapped[str | None] = mapped_column(String(64), nullable=True)
    packaging_levels: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    master_product_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    supplier_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    purchase_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_supply_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="products")
    subcategory: Mapped[SubCategory | None] = relationship(back_populates="products")
    batches: Mapped[list["Batch"]] = relationship(back_populates="product")


class Batch(Base):
    __tablename__ = "batches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    product_id: Mapped[str] = mapped_column(String(36), ForeignKey("products.id"), index=True)
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    batch_no: Mapped[str] = mapped_column(String(120), default="")
    expiry_date: Mapped[str] = mapped_column(String(32), default="")
    quantity: Mapped[int] = mapped_column(Integer, default=0)
    buy_price: Mapped[int] = mapped_column(Integer, default=0)
    sell_price: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    product: Mapped[Product] = relationship(back_populates="batches")


class Sale(Base):
    __tablename__ = "sales"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    staff_id: Mapped[str] = mapped_column(String(36), ForeignKey("platform_users.id"), index=True)
    items: Mapped[list[dict[str, Any]]] = mapped_column(JSON)
    total_tzs: Mapped[int] = mapped_column(Integer, default=0)
    payment_method: Mapped[str] = mapped_column(String(64), default="cash")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="sales")


class RxOrder(Base):
    __tablename__ = "rx_orders"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"), index=True)
    customer_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True)
    customer_username: Mapped[str] = mapped_column(String(120), default="")
    customer_name: Mapped[str] = mapped_column(String(255), default="")
    customer_phone: Mapped[str] = mapped_column(String(64), default="")
    pharmacy_subdomain: Mapped[str | None] = mapped_column(String(120), nullable=True)
    items: Mapped[list[dict[str, Any]]] = mapped_column(JSON)
    prescription_file_name: Mapped[str] = mapped_column(String(512), default="")
    prescription_file_url: Mapped[str] = mapped_column(String(1024), default="")
    total_tzs: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[RxOrderStatus] = mapped_column(SQLEnum(RxOrderStatus), default=RxOrderStatus.pending)
    staff_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    payment_records: Mapped[list[dict[str, Any]]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="rx_orders")


class Plan(Base):
    __tablename__ = "plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255))
    price: Mapped[int] = mapped_column(Integer)
    duration_days: Mapped[int] = mapped_column(Integer)
    features: Mapped[list[str]] = mapped_column(JSON, default=list)


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"))
    plan_id: Mapped[str] = mapped_column(String(36), ForeignKey("plans.id"))
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[SubscriptionStatus] = mapped_column(SQLEnum(SubscriptionStatus), default=SubscriptionStatus.pending)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="subscriptions")


class Ad(Base):
    __tablename__ = "ads"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    pharmacy_id: Mapped[str] = mapped_column(String(36), ForeignKey("pharmacies.id"))
    promoter_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("platform_users.id"), nullable=True)
    content_url: Mapped[str] = mapped_column(String(512))
    type: Mapped[AdType] = mapped_column(SQLEnum(AdType), default=AdType.image)
    duration: Mapped[int] = mapped_column(Integer, default=5)
    status: Mapped[AdStatus] = mapped_column(SQLEnum(AdStatus), default=AdStatus.pending)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pharmacy: Mapped[Pharmacy] = relationship(back_populates="ads")


class AdView(Base):
    __tablename__ = "ad_views"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ad_id: Mapped[str] = mapped_column(String(36), ForeignKey("ads.id"))
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    skipped: Mapped[bool] = mapped_column(Boolean, default=False)


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("platform_users.id"))
    subscription_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("subscriptions.id"), nullable=True)
    ad_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("ads.id"), nullable=True)
    amount: Mapped[int] = mapped_column(Integer)
    method: Mapped[str] = mapped_column(String(64))
    reference: Mapped[str] = mapped_column(String(255))
    status: Mapped[PaymentStatus] = mapped_column(SQLEnum(PaymentStatus), default=PaymentStatus.pending)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
