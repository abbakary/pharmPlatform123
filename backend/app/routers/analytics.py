from typing import Annotated, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal, require_super_admin, assert_pharmacy_access
from app.ml.engine import IntelligenceEngine, AIAgent
from app.ml.trainer import train_demand_model
from app.models import PlatformRole, Sale, Product, RxOrder, Customer

router = APIRouter(prefix="/analytics", tags=["analytics"])

@router.get("/dashboard-stats", response_model=Dict[str, Any])
def get_pharmacy_dashboard_stats(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Returns high-level KPI stats for the current pharmacy owner's dashboard.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")
    
    # KPIs
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    today_sales_sum = db.query(func.sum(Sale.total_tzs))\
        .filter(Sale.pharmacy_id == p.pharmacy_id)\
        .filter(Sale.created_at >= today)\
        .scalar() or 0
    
    total_products = db.query(Product).filter(Product.pharmacy_id == p.pharmacy_id).count()
    low_stock_count = db.query(Product).filter(Product.pharmacy_id == p.pharmacy_id, Product.stock < 10).count()
    
    active_orders = db.query(RxOrder).filter(
        RxOrder.pharmacy_id == p.pharmacy_id, 
        RxOrder.status.in_(["pending", "approved", "processing", "ready"])
    ).count()
    
    total_customers = db.query(Customer).filter(Customer.pharmacy_id == p.pharmacy_id).count()
    
    # Weekly revenue data (for charts if needed)
    weekly_revenue = []
    now = datetime.now()
    for i in range(6, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1) - timedelta(seconds=1)
        
        day_revenue = db.query(func.sum(Sale.total_tzs))\
            .filter(Sale.pharmacy_id == p.pharmacy_id)\
            .filter(Sale.created_at >= day_start)\
            .filter(Sale.created_at <= day_end)\
            .scalar() or 0
        
        weekly_revenue.append({
            "day": day_start.strftime("%a"),
            "revenue": day_revenue
        })

    return {
        "today_sales": today_sales_sum,
        "total_products": total_products,
        "low_stock_count": low_stock_count,
        "active_orders": active_orders,
        "total_customers": total_customers,
        "weekly_revenue": weekly_revenue
    }

@router.post("/train", response_model=Dict[str, str])
def trigger_training(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Triggers the ML model training pipeline. Restricted to Superadmins.
    """
    result = train_demand_model(db)
    return {"status": "completed", "message": result}

@router.get("/insights", response_model=List[Dict[str, Any]])
def get_ai_insights(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Returns proactive AI-driven insights for the current pharmacy tenant.
    """
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.super_admin, PlatformRole.staff):
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    if not p.pharmacy_id:
        return []

    agent = AIAgent(db)
    return agent.get_proactive_insights(p.pharmacy_id)

@router.get("/forecast/all", response_model=List[Dict[str, Any]])
def get_all_forecasts(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Returns demand forecasting for all products in the pharmacy.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")

    engine = IntelligenceEngine(db)
    return engine.get_all_product_forecasts(p.pharmacy_id)

@router.get("/forecast/{product_id}", response_model=Dict[str, Any])
def get_product_forecast(
    product_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Returns stock velocity and time-series forecasting for a single product.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")

    assert_pharmacy_access(p, p.pharmacy_id)

    # Verify product belongs to this pharmacy
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.pharmacy_id == p.pharmacy_id
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    engine = IntelligenceEngine(db)
    return engine.forecast_inventory(product_id)

@router.get("/regional-demand", response_model=Dict[str, Any])
def get_regional_demand_trends(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Returns GIS demand hotspots and regional trend analysis.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")

    engine = IntelligenceEngine(db)
    return engine.get_regional_demand(p.pharmacy_id)

@router.get("/supplier-intelligence", response_model=List[Dict[str, Any]])
def get_supplier_intelligence(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Returns AI-driven supplier comparison intelligence.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")

    engine = IntelligenceEngine(db)
    return engine.get_supplier_intelligence(p.pharmacy_id)

@router.get("/pricing-advisor/{product_id}", response_model=Dict[str, Any])
def get_pricing_advice(
    product_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    AI-powered pricing advisor based on shared platform intelligence.
    """
    if not p.pharmacy_id:
        raise HTTPException(status_code=400, detail="Pharmacy context required")

    assert_pharmacy_access(p, p.pharmacy_id)

    # Verify product belongs to this pharmacy
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.pharmacy_id == p.pharmacy_id
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    engine = IntelligenceEngine(db)
    return engine.suggest_pricing(product_id)
