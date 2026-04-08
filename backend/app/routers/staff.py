from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal
from app.models import PlatformUser, PlatformRole
from app.schemas import StaffMemberOut, StaffCreateRequest, StaffUpdateRequest
from app.security import hash_password

router = APIRouter(prefix="/staff", tags=["staff"])

@router.get("", response_model=List[StaffMemberOut])
def list_staff(
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    List all staff members for the current pharmacy.
    Only accessible by pharmacy owners and super admins.
    """
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Not authorized to manage staff")
    
    if not p.pharmacy_id and p.role != PlatformRole.super_admin:
        raise HTTPException(status_code=400, detail="Pharmacy context required")
    
    query = db.query(PlatformUser).filter(PlatformUser.role == PlatformRole.staff)
    if p.role != PlatformRole.super_admin:
        query = query.filter(PlatformUser.pharmacy_id == p.pharmacy_id)
        
    return query.all()

@router.post("", response_model=StaffMemberOut)
def create_staff(
    body: StaffCreateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Create a new staff member for the pharmacy.
    """
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Not authorized to create staff")
    
    if not p.pharmacy_id and p.role != PlatformRole.super_admin:
        raise HTTPException(status_code=400, detail="Pharmacy context required")
    
    email = body.email.strip().lower()
    if db.query(PlatformUser).filter(PlatformUser.email == email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    
    new_staff = PlatformUser(
        email=email,
        display_name=body.full_name.strip(),
        password_hash=hash_password(body.password),
        role=PlatformRole.staff,
        pharmacy_id=p.pharmacy_id,
        status=body.status or "active"
    )
    db.add(new_staff)
    db.commit()
    db.refresh(new_staff)
    return new_staff

@router.patch("/{staff_id}", response_model=StaffMemberOut)
def update_staff(
    staff_id: str,
    body: StaffUpdateRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Update a staff member's details.
    """
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Not authorized to update staff")
    
    staff = db.get(PlatformUser, staff_id)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    
    if p.role != PlatformRole.super_admin and staff.pharmacy_id != p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Not authorized to update this staff member")

    if body.full_name:
        staff.display_name = body.full_name.strip()
    if body.password:
        staff.password_hash = hash_password(body.password)
    if body.role:
        # In this context, we usually only allow changing to other staff roles if defined, 
        # but here role is just "staff" in the model. If there were sub-roles, we'd handle them.
        pass 
    if body.status:
        staff.status = body.status
        
    db.commit()
    db.refresh(staff)
    return staff

@router.delete("/{staff_id}")
def delete_staff(
    staff_id: str,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    """
    Delete a staff member.
    """
    if p.role not in (PlatformRole.pharmacy_owner, PlatformRole.super_admin):
        raise HTTPException(status_code=403, detail="Not authorized to delete staff")
    
    staff = db.get(PlatformUser, staff_id)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    
    if p.role != PlatformRole.super_admin and staff.pharmacy_id != p.pharmacy_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this staff member")
    
    db.delete(staff)
    db.commit()
    return {"success": True}
