from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..models import Farmer
from ..schemas import OtpRequest, OtpVerify, Token
from ..security import create_token

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/request-otp")
def request_otp(body: OtpRequest):
    # PRODUCTION: generate a random OTP, store a hash with expiry and rate limit, send via SMS gateway.
    if settings.env != "dev":
        raise HTTPException(501, "SMS gateway not configured")
    return {"message": "OTP sent (dev mode: use the DEV_OTP value)"}


@router.post("/verify-otp", response_model=Token)
def verify_otp(body: OtpVerify, db: Session = Depends(get_db)):
    if settings.env != "dev" or body.otp != settings.dev_otp:
        raise HTTPException(401, "Invalid OTP")
    user = db.execute(select(Farmer).where(Farmer.phone == body.phone)).scalar_one_or_none()
    if not user:
        user = Farmer(phone=body.phone)
        db.add(user)
        db.commit()
        db.refresh(user)
    return Token(access_token=create_token(user), role=user.role)
