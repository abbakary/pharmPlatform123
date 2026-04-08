from typing import Annotated, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal, require_super_admin
from app.models import PlatformUser, PlatformRole, Pharmacy, Sale, RxOrder, Product, Customer
from sqlalchemy import func
from datetime import datetime, timedelta
from app.ml.engine import IntelligenceEngine, AIAgent
from app.schemas import PlatformUserCreateRequest
from app.security import hash_password

router = APIRouter(prefix="/platform", tags=["platform"])

@router.get("/users", response_model=List[Dict[str, Any]])
def list_all_users(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    List all platform users across all tenants.
    """
    users = db.query(PlatformUser).all()
    result = []
    for u in users:
        pharmacy = db.get(Pharmacy, u.pharmacy_id) if u.pharmacy_id else None
        result.append({
            "id": u.id,
            "full_name": u.display_name,
            "username": u.email,
            "role": u.role.value,
            "pharmacy_name": pharmacy.name if pharmacy else "System",
            "is_active": True, # Placeholder
            "created_at": u.created_at
        })
    return result

@router.post("/users", response_model=Dict[str, Any])
def create_platform_user(
    body: PlatformUserCreateRequest,
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Create a new platform user (Superadmin only).
    """
    email = body.email.strip().lower()
    if db.query(PlatformUser).filter(PlatformUser.email == email).first():
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    new_user = PlatformUser(
        email=email,
        display_name=body.display_name.strip(),
        password_hash=hash_password(body.password),
        role=PlatformRole(body.role),
        pharmacy_id=body.pharmacy_id
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {
        "id": new_user.id,
        "email": new_user.email,
        "display_name": new_user.display_name,
        "role": new_user.role.value
    }

@router.get("/intelligence/insights", response_model=List[Dict[str, Any]])
def get_platform_insights(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Global AI insights for the entire platform.
    Aggregates top trends and alerts across all tenants.
    """
    # Simply aggregate insights from multiple pharmacies for demonstration
    pharmacies = db.query(Pharmacy).limit(5).all()
    agent = AIAgent(db)
    all_insights = []
    for ph in pharmacies:
        insights = agent.get_proactive_insights(ph.id)
        for ins in insights:
            ins["pharmacy_name"] = ph.name
            all_insights.append(ins)
    
    return all_insights

@router.get("/intelligence/demand-trends", response_model=Dict[str, Any])
def get_platform_demand_trends(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Global GIS demand trends across all pharmacies.
    """
    # Aggregate hotspots from all pharmacies
    customers = db.query(Customer).filter(
        Customer.share_location == True,
        Customer.location != None
    ).all()
    
    hotspots = []
    for c in customers:
        loc = c.location
        if isinstance(loc, dict) and 'lat' in loc and 'lng' in loc:
            hotspots.append({
                "lat": loc['lat'],
                "lng": loc['lng'],
                "intensity": 0.8
            })

    # Get top categories across platform
    categories = db.query(Product.category, func.count(Product.id))\
        .group_by(Product.category)\
        .order_by(func.count(Product.id).desc())\
        .limit(5).all()

    return {
        "region": "Tanzania (National)",
        "top_categories": [c[0] for c in categories],
        "demand_index": 0.75,
        "growth_rate": "+15%",
        "hotspots": hotspots
    }

@router.get("/intelligence/pricing", response_model=List[Dict[str, Any]])
def get_platform_pricing_analytics(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Global pricing analytics. Compares pricing across tenants.
    """
    # Sample products to compare
    products = db.query(Product).limit(20).all()
    result = []
    engine = IntelligenceEngine(db)
    for p in products:
        advice = engine.suggest_pricing(p.id)
        pharmacy = db.get(Pharmacy, p.pharmacy_id)
        result.append({
            "product_name": p.name,
            "pharmacy_name": pharmacy.name if pharmacy else "Unknown",
            "current_price": p.price,
            "market_avg": advice["market_average"],
            "suggestion": advice["suggestion"]
        })
    return result

@router.get("/stats", response_model=Dict[str, Any])
def get_platform_stats(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Global platform statistics for the Superadmin dashboard.
    """
    total_pharmacies = db.query(Pharmacy).count()
    active_pharmacies = db.query(Pharmacy).filter(Pharmacy.status == "active").count()
    total_users = db.query(PlatformUser).count()
    total_sales = db.query(Sale).count()
    total_revenue = db.query(func.sum(Sale.total_tzs)).scalar() or 0
    total_rx = db.query(RxOrder).count()

    # Calculate growth data (last 6 months)
    growth_data = []
    now = datetime.now()
    for i in range(5, -1, -1):
        month_start = (now - timedelta(days=i*30)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if i == 0:
            month_end = now
        else:
            month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(seconds=1)
        
        month_revenue = db.query(func.sum(Sale.total_tzs))\
            .filter(Sale.created_at >= month_start)\
            .filter(Sale.created_at <= month_end)\
            .scalar() or 0
        
        growth_data.append({
            "name": month_start.strftime("%b"),
            "revenue": month_revenue
        })

    # Calculate category mix
    categories = db.query(Product.category, func.count(Product.id))\
        .group_by(Product.category)\
        .all()
    
    total_products = sum(c[1] for c in categories) or 1
    category_data = [
        {"name": c[0].capitalize(), "value": round((c[1] / total_products) * 100, 1)}
        for c in categories
    ]

    return {
        "total_pharmacies": total_pharmacies,
        "active_pharmacies": active_pharmacies,
        "total_users": total_users,
        "total_sales": total_sales,
        "total_revenue": total_revenue,
        "total_rx_orders": total_rx,
        "growth_data": growth_data,
        "category_data": category_data
    }

@router.get("/reports/sales", response_model=List[Dict[str, Any]])
def get_platform_sales_report(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Consolidated sales report across all pharmacies.
    """
    sales = db.query(Sale).order_by(Sale.created_at.desc()).all()
    result = []
    for s in sales:
        pharmacy = db.get(Pharmacy, s.pharmacy_id)
        result.append({
            "id": s.id,
            "pharmacy_name": pharmacy.name if pharmacy else "Unknown",
            "amount": s.total_tzs,
            "items_count": len(s.items),
            "payment_method": s.payment_method,
            "date": s.created_at
        })
    return result

@router.get("/reports/inventory", response_model=List[Dict[str, Any]])
def get_platform_inventory_report(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Global inventory status report.
    """
    products = db.query(Product).all()
    result = []
    for p in products:
        pharmacy = db.get(Pharmacy, p.pharmacy_id)
        result.append({
            "id": p.id,
            "name": p.name,
            "pharmacy_name": pharmacy.name if pharmacy else "Unknown",
            "category": p.category,
            "stock": p.stock,
            "price": p.price,
            "expiry_date": p.expiry_date
        })
    return result

@router.get("/recent-activity", response_model=List[Dict[str, Any]])
def get_recent_activity(
    _: Annotated[object, Depends(require_super_admin)],
    db: Session = Depends(get_db),
):
    """
    Recent platform-wide activity logs.
    """
    # Simplified: return recent sales and pharmacy registrations
    recent_sales = db.query(Sale).order_by(Sale.created_at.desc()).limit(5).all()
    recent_pharmacies = db.query(Pharmacy).order_by(Pharmacy.created_at.desc()).limit(5).all()
    
    activity = []
    for s in recent_sales:
        ph = db.get(Pharmacy, s.pharmacy_id)
        activity.append({
            "type": "sale",
            "message": f"New sale of {len(s.items)} items at {ph.name}",
            "time": s.created_at,
            "amount": s.total_tzs
        })
    
    for p in recent_pharmacies:
        activity.append({
            "type": "pharmacy_reg",
            "message": f"New pharmacy registered: {p.name}",
            "time": p.created_at,
            "status": p.status.value
        })
    
    return sorted(activity, key=lambda x: x['time'], reverse=True)
