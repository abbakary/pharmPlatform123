from __future__ import annotations

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Customer, PlatformRole, PlatformUser
from app.security import safe_decode_token

security = HTTPBearer(auto_error=False)


@dataclass
class PlatformPrincipal:
    user_id: str
    email: str
    display_name: str
    role: PlatformRole
    pharmacy_id: str | None


@dataclass
class CustomerPrincipal:
    customer_id: str
    pharmacy_id: str
    username: str
    subdomain: str


def _bearer_token(creds: HTTPAuthorizationCredentials | None) -> str:
    if not creds or creds.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return creds.credentials


def get_platform_principal(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    db: Annotated[Session, Depends(get_db)],
) -> PlatformPrincipal:
    token = _bearer_token(creds)
    payload = safe_decode_token(token)
    if not payload or payload.get("typ") != "platform":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid platform token")
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")
    user = db.get(PlatformUser, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return PlatformPrincipal(
        user_id=user.id,
        email=user.email,
        display_name=user.display_name,
        role=user.role,
        pharmacy_id=user.pharmacy_id,
    )


def get_customer_principal(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    db: Annotated[Session, Depends(get_db)],
) -> CustomerPrincipal:
    token = _bearer_token(creds)
    payload = safe_decode_token(token)
    if not payload or payload.get("typ") != "customer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid customer token")
    cid = payload.get("sub")
    if not cid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")
    customer = db.get(Customer, cid)
    if not customer:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Customer not found")
    sub = payload.get("pharmacy_subdomain") or ""
    return CustomerPrincipal(
        customer_id=customer.id,
        pharmacy_id=customer.pharmacy_id,
        username=customer.username,
        subdomain=sub,
    )


def require_super_admin(p: Annotated[PlatformPrincipal, Depends(get_platform_principal)]) -> PlatformPrincipal:
    if p.role != PlatformRole.super_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super admin only")
    return p


def pharmacy_scope_id(p: PlatformPrincipal) -> str | None:
    if p.role == PlatformRole.super_admin:
        return None
    return p.pharmacy_id


def assert_pharmacy_access(principal: PlatformPrincipal, pharmacy_id: str) -> None:
    if principal.role == PlatformRole.super_admin:
        return
    if principal.pharmacy_id != pharmacy_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed for this pharmacy")
