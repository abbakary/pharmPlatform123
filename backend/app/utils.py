import re
import random
import string
from sqlalchemy.orm import Session
from app.models import Pharmacy

def slugify(text: str) -> str:
    """
    Converts a string to a URL-friendly slug.
    Example: "Joe's Pizza & Pasta" -> "joes-pizza-pasta"
    """
    text = text.lower().strip()
    # Replace non-alphanumeric characters with hyphens
    text = re.sub(r'[^a-z0-9]+', '-', text)
    # Remove leading/trailing hyphens
    text = text.strip('-')
    # Replace multiple hyphens with a single hyphen
    text = re.sub(r'-+', '-', text)
    return text

def generate_unique_slug(db: Session, name: str) -> str:
    """
    Generates a unique slug for a pharmacy.
    If the slug exists, appends a random 4-character suffix.
    """
    base_slug = slugify(name)
    if not base_slug:
        base_slug = "pharmacy"
    
    # Check if exists
    exists = db.query(Pharmacy).filter(Pharmacy.slug == base_slug).first()
    if not exists:
        return base_slug
    
    # Append random suffix if exists
    suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=4))
    return f"{base_slug}-{suffix}"
