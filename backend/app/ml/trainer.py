import os
import joblib
import pandas as pd
from xgboost import XGBRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sqlalchemy.orm import Session
from app.ml.data_pipeline import extract_sales_data, engineer_features, prepare_training_data

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

def train_demand_model(db: Session) -> str:
    """
    Orchestrates the training of an XGBoost demand forecasting model.
    """
    if not os.path.exists(MODEL_DIR):
        os.makedirs(MODEL_DIR)

    # 1. Extract data
    raw_df = extract_sales_data(db)
    if raw_df.empty or len(raw_df) < 5: # Need at least some data
        return "Not enough data for training."

    # 2. Engineer features
    daily_demand = engineer_features(raw_df)
    if daily_demand.empty:
        return "Feature engineering failed to produce data."

    # 3. Prepare features (X) and target (y)
    X, y = prepare_training_data(daily_demand)
    if X.empty:
        return "Training data preparation failed."

    # 4. Train/Test Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)

    # 5. Build XGBoost Model
    model = XGBRegressor(
        n_estimators=100,
        learning_rate=0.05,
        max_depth=5,
        objective='reg:squarederror',
        n_jobs=-1
    )

    # 6. Fit Model
    model.fit(X_train, y_train)

    # 7. Evaluate
    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    rmse = mean_squared_error(y_test, preds, squared=False)
    
    print(f"Model trained. MAE: {mae:.4f}, RMSE: {rmse:.4f}")

    # 8. Save Model
    model_path = os.path.join(MODEL_DIR, "demand_model.joblib")
    joblib.dump(model, model_path)
    
    # Save the feature columns for consistency during inference
    feature_cols_path = os.path.join(MODEL_DIR, "feature_columns.joblib")
    joblib.dump(X.columns.tolist(), feature_cols_path)

    return f"Success. Model saved to {model_path}. MAE: {mae:.2f}"

def load_demand_model():
    """
    Loads the trained model and its expected feature columns.
    """
    model_path = os.path.join(MODEL_DIR, "demand_model.joblib")
    feature_cols_path = os.path.join(MODEL_DIR, "feature_columns.joblib")
    
    if os.path.exists(model_path) and os.path.exists(feature_cols_path):
        model = joblib.load(model_path)
        feature_cols = joblib.load(feature_cols_path)
        return model, feature_cols
    
    return None, None
