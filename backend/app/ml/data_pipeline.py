import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.models import Sale, Product, Pharmacy
from typing import Tuple

def extract_sales_data(db: Session) -> pd.DataFrame:
    """
    Extracts raw sales data and flattens JSON items for ML processing.
    """
    # Query all sales
    sales = db.query(Sale).all()
    
    data = []
    for sale in sales:
        for item in sale.items:
            data.append({
                "sale_id": sale.id,
                "pharmacy_id": sale.pharmacy_id,
                "product_id": item.get("id"),
                "quantity": item.get("quantity", 0),
                "price": item.get("price", 0),
                "payment_method": sale.payment_method,
                "created_at": sale.created_at
            })
    
    df = pd.DataFrame(data)
    if not df.empty:
        df['created_at'] = pd.to_datetime(df['created_at'])
    return df

def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Creates time-series features and rolling aggregates for demand forecasting.
    """
    if df.empty:
        return df

    # Sort by date
    df = df.sort_values('created_at')

    # Time-based features
    df['day_of_week'] = df['created_at'].dt.dayofweek
    df['month'] = df['created_at'].dt.month
    df['hour'] = df['created_at'].dt.hour
    df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)

    # Aggregate quantity per product per day
    daily_demand = df.groupby(['product_id', df['created_at'].dt.date])['quantity'].sum().reset_index()
    daily_demand.columns = ['product_id', 'date', 'demand']
    daily_demand['date'] = pd.to_datetime(daily_demand['date'])

    # Rolling features for demand
    daily_demand = daily_demand.sort_values(['product_id', 'date'])
    daily_demand['rolling_mean_7d'] = daily_demand.groupby('product_id')['demand'].transform(lambda x: x.shift(1).rolling(window=7, min_periods=1).mean())
    daily_demand['rolling_std_7d'] = daily_demand.groupby('product_id')['demand'].transform(lambda x: x.shift(1).rolling(window=7, min_periods=1).std())
    daily_demand['lag_1d'] = daily_demand.groupby('product_id')['demand'].shift(1)
    daily_demand['lag_7d'] = daily_demand.groupby('product_id')['demand'].shift(7)

    # Fill NaNs from shifts/rolling
    daily_demand = daily_demand.fillna(0)

    return daily_demand

def prepare_training_data(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """
    Splits data into features (X) and target (y).
    """
    if df.empty:
        return pd.DataFrame(), pd.Series()

    # Target is 'demand'
    y = df['demand']
    # Features (exclude non-numeric or future-leakage fields)
    X = df.drop(['demand', 'date', 'product_id'], axis=1)
    
    return X, y
