import sqlite3
import os

db_path = "medicare.db"

if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("Checking for missing columns in 'customers' table...")
        cursor.execute("PRAGMA table_info(customers)")
        columns = [row[1] for row in cursor.fetchall()]
        
        if "share_location" not in columns:
            print("Adding 'share_location' column to 'customers' table...")
            cursor.execute("ALTER TABLE customers ADD COLUMN share_location BOOLEAN DEFAULT 1")
            conn.commit()
            print("Column 'share_location' added successfully.")
        else:
            print("Column 'share_location' already exists.")

        print("Checking for missing columns in 'platform_users' table...")
        cursor.execute("PRAGMA table_info(platform_users)")
        columns_pu = [row[1] for row in cursor.fetchall()]

        if "status" not in columns_pu:
            print("Adding 'status' column to 'platform_users' table...")
            cursor.execute("ALTER TABLE platform_users ADD COLUMN status VARCHAR(20) DEFAULT 'active'")
            conn.commit()
            print("Column 'status' added successfully.")

        if "last_active" not in columns_pu:
            print("Adding 'last_active' column to 'platform_users' table...")
            cursor.execute("ALTER TABLE platform_users ADD COLUMN last_active DATETIME")
            conn.commit()
            print("Column 'last_active' added successfully.")
            
        print("Creating new tables for Categories, Subcategories, Batches...")
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS categories (
            id VARCHAR(36) PRIMARY KEY,
            pharmacy_id VARCHAR(36) NOT NULL,
            name VARCHAR(255) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (pharmacy_id) REFERENCES pharmacies (id)
        )
        ''')
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS subcategories (
            id VARCHAR(36) PRIMARY KEY,
            category_id VARCHAR(36) NOT NULL,
            pharmacy_id VARCHAR(36) NOT NULL,
            name VARCHAR(255) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories (id),
            FOREIGN KEY (pharmacy_id) REFERENCES pharmacies (id)
        )
        ''')
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS batches (
            id VARCHAR(36) PRIMARY KEY,
            product_id VARCHAR(36) NOT NULL,
            pharmacy_id VARCHAR(36) NOT NULL,
            batch_no VARCHAR(120) DEFAULT '',
            expiry_date VARCHAR(32) DEFAULT '',
            quantity INTEGER DEFAULT 0,
            buy_price INTEGER DEFAULT 0,
            sell_price INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products (id),
            FOREIGN KEY (pharmacy_id) REFERENCES pharmacies (id)
        )
        ''')
        conn.commit()
        
        print("Checking for missing columns in 'products' table...")
        cursor.execute("PRAGMA table_info(products)")
        columns_prod = [row[1] for row in cursor.fetchall()]
        
        for col, col_type in [("subcategory_id", "VARCHAR(36)"), ("generic_name", "VARCHAR(255)"), ("strength", "VARCHAR(64)"), ("form", "VARCHAR(64)")]:
            if col not in columns_prod:
                print(f"Adding '{col}' column to 'products' table...")
                cursor.execute(f"ALTER TABLE products ADD COLUMN {col} {col_type}")
                conn.commit()
                print(f"Column '{col}' added successfully.")
                
        print("Checking for missing columns in 'pharmacies' table...")
        cursor.execute("PRAGMA table_info(pharmacies)")
        columns_pharm = [row[1] for row in cursor.fetchall()]
        
        pharm_cols = [
            ("customer_portal_origin_override", "VARCHAR(512)"),
            ("business_license_no", "VARCHAR(120)"),
            ("tin_number", "VARCHAR(120)"),
            ("business_license_doc_url", "VARCHAR(512)"),
            ("tin_cert_doc_url", "VARCHAR(512)"),
            ("owner_id_doc_url", "VARCHAR(512)"),
            ("verified_legal_pharmacy", "BOOLEAN DEFAULT 0"),
            ("place_name", "VARCHAR(255)"),
            ("area", "VARCHAR(255)"),
            ("city", "VARCHAR(255)"),
            ("country", "VARCHAR(255)")
        ]
        for col, col_type in pharm_cols:
            if col not in columns_pharm:
                print(f"Adding '{col}' column to 'pharmacies' table...")
                cursor.execute(f"ALTER TABLE pharmacies ADD COLUMN {col} {col_type}")
                conn.commit()
                print(f"Column '{col}' added successfully.")

        print("Database schema successfully updated!")
    except sqlite3.Error as e:
        print(f"An error occurred: {e}")
    finally:
        conn.close()
else:
    print(f"Database file {db_path} not found.")
