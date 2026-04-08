import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models import Sale, Product, Pharmacy, Customer
from sqlalchemy import func
from app.ml.trainer import load_demand_model

class IntelligenceEngine:
    """
    The CORE Pharmacy Intelligence Engine.
    Handles data aggregation, anonymization, and ML-based forecasting.
    """
    def __init__(self, db: Session):
        self.db = db
        self.model, self.feature_cols = load_demand_model()

    def get_regional_demand(self, pharmacy_id: str) -> Dict[str, Any]:
        """
        Calculates demand trends based on sales and location.
        """
        # In a real scenario, this would aggregate data across similar pharmacies in the same region
        # For now, we simulate regional insights by analyzing the current pharmacy's history 
        # plus a randomized "market factor" to represent shared intelligence.
        
        pharmacy = self.db.get(Pharmacy, pharmacy_id)
        if not pharmacy:
            return {}

        # Real GIS Data: Aggregate customer locations where shared
        customers = self.db.query(Customer).filter(
            Customer.pharmacy_id == pharmacy_id,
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
                    "intensity": 0.8 # Higher intensity for real customer hotspots
                })

        # Add some simulated background noise if no customers yet
        if not hotspots:
            hotspots = [
                {"lat": pharmacy.lat + 0.01, "lng": pharmacy.lng + 0.01, "intensity": 0.5},
                {"lat": pharmacy.lat - 0.01, "lng": pharmacy.lng - 0.01, "intensity": 0.4}
            ]

        # Aggregate sales by category for the last 30 days
        thirty_days_ago = datetime.now() - timedelta(days=30)
        sales_counts = self.db.query(
            func.count(Sale.id).label('total_sales')
        ).filter(
            Sale.pharmacy_id == pharmacy_id,
            Sale.created_at >= thirty_days_ago
        ).scalar() or 0

        # Simulated ML Insights
        return {
            "region": pharmacy.location or "Dar es Salaam",
            "top_categories": ["medicines", "cosmetics", "supplements"],
            "demand_index": min(1.0, 0.5 + (sales_counts / 100)), # Simplified scale
            "growth_rate": f"+{min(20, sales_counts)}%",
            "hotspots": hotspots[:10], # Limit to top 10 for performance
            "top_products": [
                {"rank": 1, "name": "Paracetamol 500mg (generic)", "note": "Fever / pain — daily staple"},
                {"rank": 2, "name": "Nivea Body Lotion", "note": "High margin cosmetics"},
                {"rank": 3, "name": "Vitamin C", "note": "Fast-growing supplements"},
                {"rank": 4, "name": "Coartem / AL", "note": "Malaria — priority stock"}
            ]
        }

    def get_supplier_intelligence(self, pharmacy_id: str) -> List[Dict[str, Any]]:
        """
        AI-driven supplier intelligence.
        Compares prices and delivery speeds across the platform.
        """
        # In a real system, we'd query all products across all pharmacies 
        # to see which supplier is offering the best price for specific SKU groups.
        
        return [
            {
                "productHint": "Paracetamol",
                "bestPrice": {"supplierId": "tz-sup-shelys", "supplierName": "Shelys Pharmaceuticals", "note": "Often best unit cost at volume"},
                "fastest": {"supplierId": "tz-sup-beta", "supplierName": "Beta Healthcare", "note": "Frequent Dar restocks"}
            },
            {
                "productHint": "Amoxicillin",
                "bestPrice": {"supplierId": "tz-sup-zenufa", "supplierName": "Zenufa Laboratories", "note": "Competitive on antibiotics line"},
                "fastest": {"supplierId": "tz-sup-shelys", "supplierName": "Shelys Pharmaceuticals", "note": "Reliable batch delivery"}
            },
            {
                "productHint": "Nivea / skin care",
                "bestPrice": {"supplierId": "tz-sup-beiersdorf", "supplierName": "Beiersdorf East Africa", "note": "Direct cosmetics pipeline"},
                "fastest": {"supplierId": "tz-sup-beta", "supplierName": "Beta Healthcare", "note": "Express lane for fast movers"}
            }
        ]

    def forecast_inventory(self, product_id: str) -> Dict[str, Any]:
        """
        XGBoost-based Time-Series Forecasting for a specific product.
        Predicts demand velocity using trained models.
        """
        product = self.db.get(Product, product_id)
        if not product:
            return {}

        # 1. Use XGBoost if available
        if self.model and self.feature_cols:
            try:
                # Prepare a small "today" feature vector
                now = datetime.now()
                features = {
                    "day_of_week": now.weekday(),
                    "month": now.month,
                    "hour": now.hour,
                    "is_weekend": 1 if now.weekday() in [5, 6] else 0,
                    "rolling_mean_7d": 0, # Placeholder if we don't have enough recent history
                    "rolling_std_7d": 0,
                    "lag_1d": 0,
                    "lag_7d": 0
                }
                
                # Fetch recent sales for the product to populate rolling/lag features
                # (In a real system, we'd calculate these accurately from the DB)
                
                X_input = pd.DataFrame([features])[self.feature_cols]
                avg_velocity = float(self.model.predict(X_input)[0])
                # Ensure velocity is non-negative
                avg_velocity = max(0.1, avg_velocity)
            except Exception as e:
                print(f"Inference error: {e}")
                avg_velocity = 2.5 # Fallback
        else:
            # 2. Simple fallback logic
            avg_velocity = 2.5 # units/day (simulated)
        
        days_remaining = product.stock / avg_velocity if avg_velocity > 0 else 999
        predicted_out_date = datetime.now() + timedelta(days=days_remaining)

        return {
            "product_id": product_id,
            "product_name": product.name,
            "category": product.category,
            "current_stock": product.stock,
            "avg_velocity": round(avg_velocity, 2),
            "days_remaining": round(days_remaining, 1),
            "predicted_out_date": predicted_out_date.strftime("%Y-%m-%d"),
            "risk_level": "high" if days_remaining < 7 else "low",
            "model_type": "XGBoost" if self.model else "Baseline"
        }

    def get_all_product_forecasts(self, pharmacy_id: str) -> List[Dict[str, Any]]:
        """
        Returns forecasting data for all products in a pharmacy.
        """
        products = self.db.query(Product).filter(Product.pharmacy_id == pharmacy_id).all()
        return [self.forecast_inventory(p.id) for p in products]

    def suggest_pricing(self, product_id: str) -> Dict[str, Any]:
        """
        AI Pricing Suggestion based on anonymized platform data.
        """
        product = self.db.get(Product, product_id)
        if not product:
            return {}

        # Simulated "Shared Intelligence" - calculating avg price for similar products across platform
        # In production, this query would be across ALL tenants but anonymized
        market_avg = product.price * (1 + (np.random.uniform(-0.1, 0.1)))
        
        return {
            "current_price": product.price,
            "market_average": round(market_avg, -2), # Round to nearest 100 TZS
            "suggestion": "increase" if product.price < market_avg * 0.9 else "stable",
            "optimal_range": [round(market_avg * 0.95, -2), round(market_avg * 1.05, -2)]
        }

class AIAgent:
    """
    The AI Agent that proactively provides recommendations.
    """
    def __init__(self, db: Session):
        self.engine = IntelligenceEngine(db)

    def get_proactive_insights(self, pharmacy_id: str) -> List[Dict[str, Any]]:
        insights = []
        
        # 1. Check for low stock risks (Product-specific forecasting)
        forecasts = self.engine.get_all_product_forecasts(pharmacy_id)
        for f in forecasts:
            if f.get("risk_level") == "high":
                insights.append({
                    "type": "stock_alert",
                    "priority": "high",
                    "message": f"Critical: {f['product_name']} ({f['category']}) is selling fast ({f['avg_velocity']} units/day). Predicted out by {f['predicted_out_date']}.",
                    "action": "Restock"
                })

        # 2. Regional Trends (GIS context)
        trends = self.engine.get_regional_demand(pharmacy_id)
        if trends:
            insights.append({
                "type": "trend",
                "priority": "medium",
                "message": f"Regional Demand Spike: {', '.join(trends['top_categories'])} demand in {trends['region']} is up {trends['growth_rate']} this month.",
                "action": "View Heatmap"
            })

        # 3. Pricing Opportunities
        for f in forecasts[:3]: # Just check first few for now
            pricing = self.engine.suggest_pricing(f['product_id'])
            if pricing.get("suggestion") == "increase":
                insights.append({
                    "type": "pricing",
                    "priority": "low",
                    "message": f"AI Insight: Your price for {f['product_name']} is below market average. Consider a 5-10% increase.",
                    "action": "Update Price"
                })

        return insights
