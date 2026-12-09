from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..models import AuditLog, Farmer, FarmerParcel, Parcel
from ..schemas import ParcelOut, remaining
from ..security import current_user
from ..services import data_source, parcels as svc

router = APIRouter(prefix="/parcels", tags=["parcels"])


def can_see(db: Session, user: Farmer, parcel_id: int) -> bool:
    if user.role in ("officer", "admin"):
        return True
    q = select(FarmerParcel.id).where(FarmerParcel.farmer_id == user.id, FarmerParcel.parcel_id == parcel_id)
    return db.execute(q).first() is not None


def get_parcel(db: Session, user: Farmer, parcel_id: int) -> Parcel:
    parcel = db.get(Parcel, parcel_id)
    if not parcel or not can_see(db, user, parcel_id):
        raise HTTPException(404, "Parcel not found")   # same answer for "missing" and "not yours"
    return parcel


def view(p: Parcel) -> dict:
    out = ParcelOut.model_validate(p).model_dump()
    rev = p.revenue
    out["extent"]["remaining"] = remaining(p.extent)
    out["revenue"]["total"] = round(sum(rev.get(k, 0) for k in ("land_revenue", "jodi", "cesses", "water_rate")), 2)
    return out


@router.get("/mine")
def mine(user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Parcel).join(FarmerParcel, FarmerParcel.parcel_id == Parcel.id).where(FarmerParcel.farmer_id == user.id)
    return [view(p) for p in db.execute(q).scalars()]


@router.post("/link")
def link(district: str, taluk: str, village: str, survey_no: str, hissa_no: str,
         user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    """Connect a farmer to a parcel. DEMO ONLY: production must verify ownership
    (for example OTP to the mobile registered on the RTC, or a government-issued credential)."""
    if not settings.demo_mode:
        raise HTTPException(501, "Ownership verification is not configured")
    p = svc.find(db, district, taluk, village, survey_no, hissa_no)
    if not p and (src := data_source.get_source()):
        data = src.fetch(district, taluk, village, survey_no, hissa_no)
        if data:
            p, _ = svc.upsert(db, data, settings.data_source, user.id)
    if not p:
        raise HTTPException(404, "No record found")
    if not can_see(db, user, p.id):
        db.add(FarmerParcel(farmer_id=user.id, parcel_id=p.id))
        db.add(AuditLog(user_id=user.id, action="parcel_linked", detail={"parcel_id": p.id}))
    db.commit()
    return view(p)


@router.get("/lookup")
def lookup(district: str, taluk: str, village: str, survey_no: str, hissa_no: str,
           user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    p = svc.find(db, district, taluk, village, survey_no, hissa_no)
    if not p or not can_see(db, user, p.id):
        raise HTTPException(404, "No record found for this account")
    return view(p)


@router.get("/{parcel_id}")
def read(parcel_id: int, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    return view(get_parcel(db, user, parcel_id))


@router.get("/{parcel_id}/rtc")
def rtc_by_owner(parcel_id: int, name: str = Query(min_length=2),
                 user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    p = get_parcel(db, user, parcel_id)
    return [o for o in p.owners if name.lower() in o["name"].lower()]
