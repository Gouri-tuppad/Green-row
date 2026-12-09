from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import CropEntry, Farmer
from ..schemas import CropIn
from ..security import current_user
from .parcels import get_parcel

router = APIRouter(prefix="/crops", tags=["crop survey"])


@router.post("", status_code=201)
def add(body: CropIn, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    get_parcel(db, user, body.parcel_id)
    row = CropEntry(farmer_id=user.id, **body.model_dump())
    db.add(row)
    db.commit()
    return {"id": row.id, **body.model_dump()}


@router.get("")
def list_entries(parcel_id: int, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    get_parcel(db, user, parcel_id)
    q = select(CropEntry).where(CropEntry.parcel_id == parcel_id).order_by(CropEntry.id.desc())
    return [{"id": c.id, "season": c.season, "crop": c.crop, "irrigation": c.irrigation,
             "area_acres": c.area_acres, "photo_url": c.photo_url, "created_at": c.created_at}
            for c in db.execute(q).scalars()]
