from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import (
    analytics,
    auth_customer,
    auth_platform,
    customers_staff,
    pharmacies,
    platform,
    products,
    public_catalog,
    rx_orders,
    sales,
    staff,
    subscriptions,
    payments,
    ads,
)
from app.routers.products import rx_router as prescriptions_router
from app.seed import run_seed


@asynccontextmanager
async def lifespan(_: FastAPI):
    run_seed()
    yield


app = FastAPI(
    title="MediCare Pharmacy SaaS API",
    description="FastAPI backend for portal (super admin / owner / staff), customer auth, tenants, inventory, and Rx queue.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import os
from fastapi.staticfiles import StaticFiles

os.makedirs("public/uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="public/uploads"), name="uploads")

API = "/api/v1"
app.include_router(auth_platform.router, prefix=API)
app.include_router(public_catalog.router, prefix=API)
app.include_router(auth_customer.router, prefix=API)
app.include_router(pharmacies.router, prefix=API)
app.include_router(products.router, prefix=API)
app.include_router(rx_orders.router, prefix=API)
app.include_router(sales.router, prefix=API)
app.include_router(staff.router, prefix=API)
app.include_router(customers_staff.router, prefix=API)
app.include_router(analytics.router, prefix=API)
app.include_router(platform.router, prefix=API)
app.include_router(prescriptions_router, prefix=API)
app.include_router(subscriptions.router, prefix=API)
app.include_router(subscriptions.sub_router, prefix=API)
app.include_router(payments.router, prefix=API)
app.include_router(ads.router, prefix=API)


from fastapi.responses import RedirectResponse


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse(url="/docs")


@app.get("/health")
def health():
    return {"status": "ok", "service": "medicare-api"}
