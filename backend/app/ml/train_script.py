import sys
import os
# Add the project root to the python path
sys.path.append(os.path.join(os.path.dirname(__file__), "..", ".."))

from app.database import SessionLocal
from app.ml.trainer import train_demand_model

def main():
    print("Starting ML Model Training...")
    db = SessionLocal()
    try:
        result = train_demand_model(db)
        print(f"Training completed: {result}")
    finally:
        db.close()

if __name__ == "__main__":
    main()
