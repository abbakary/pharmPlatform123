from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import PlatformPrincipal, get_platform_principal
from app.models import PlatformUser
from app.schemas import (
    PlatformLoginRequest,
    PlatformLoginResponse,
    PlatformPasswordChangeRequest,
    PlatformUserOut,
)
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth/platform", tags=["auth-platform"])


@router.post("/login", response_model=PlatformLoginResponse)
def platform_login(body: PlatformLoginRequest, db: Session = Depends(get_db)) -> PlatformLoginResponse:
    email = body.email.strip().lower()
    user = db.query(PlatformUser).filter(PlatformUser.email == email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(
        user.id,
        "platform",
        {
            "role": user.role.value,
            "pharmacy_id": user.pharmacy_id,
            "email": user.email,
        },
    )
    user_out = PlatformUserOut.model_validate(user)
    # Include pharmacy slug if user belongs to a pharmacy
    if user.pharmacy_id and user.pharmacy:
        user_out.pharmacy_slug = user.pharmacy.slug
    return PlatformLoginResponse(
        access_token=token,
        user=user_out,
    )


@router.get("/me", response_model=PlatformUserOut)
def platform_me(p: Annotated[PlatformPrincipal, Depends(get_platform_principal)], db: Session = Depends(get_db)):
    user = db.get(PlatformUser, p.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user_out = PlatformUserOut.model_validate(user)
    # Include pharmacy slug if user belongs to a pharmacy
    if user.pharmacy_id and user.pharmacy:
        user_out.pharmacy_slug = user.pharmacy.slug
    return user_out


@router.patch("/me/password")
def platform_change_password(
    body: PlatformPasswordChangeRequest,
    p: Annotated[PlatformPrincipal, Depends(get_platform_principal)],
    db: Session = Depends(get_db),
):
    user = db.get(PlatformUser, p.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.password_hash = hash_password(body.new_password)
    db.commit()
    return {"ok": True}
