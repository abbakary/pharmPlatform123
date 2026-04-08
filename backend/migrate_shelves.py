import uuid
import sqlite3
import os

db_path = "medicare.db"

if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("Checking for categories without subcategories...")
        # Get all categories
        cursor.execute("SELECT id, pharmacy_id, name FROM categories")
        categories = cursor.fetchall()
        
        added_count = 0
        for cat_id, pharm_id, name in categories:
            # Check if this category has any subcategories
            cursor.execute("SELECT COUNT(*) FROM subcategories WHERE category_id = ?", (cat_id,))
            count = cursor.fetchone()[0]
            
            if count == 0:
                print(f"Adding 'General Shelf' for category '{name}' (ID: {cat_id})...")
                sub_id = str(uuid.uuid4())
                cursor.execute(
                    "INSERT INTO subcategories (id, category_id, pharmacy_id, name, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)",
                    (sub_id, cat_id, pharm_id, "General Shelf")
                )
                added_count += 1
        
        conn.commit()
        print(f"Migration completed! Added {added_count} default shelves.")
        
    except sqlite3.Error as e:
        print(f"An error occurred: {e}")
    finally:
        conn.close()
else:
    print(f"Database file {db_path} not found.")
