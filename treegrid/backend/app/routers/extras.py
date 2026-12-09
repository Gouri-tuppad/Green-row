"""Sample LRI / FRUITS / Kisan data. Replace the JSON file with real feeds through an adapter later."""
import json
from pathlib import Path

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Farmer
from ..security import current_user
from .parcels import get_parcel

router = APIRouter(prefix="/extras", tags=["lri / fruits / kisan tools"])
DATA = json.loads((Path(__file__).resolve().parents[2] / "data" / "sample_extras.json").read_text())


def _get(section: str, parcel_id: int, user: Farmer, db: Session) -> dict:
    get_parcel(db, user, parcel_id)          # access check
    return DATA[section] | {"sample": True}


@router.get("/lri")
def lri(parcel_id: int, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    return _get("lri", parcel_id, user, db)


@router.get("/fruits")
def fruits(parcel_id: int, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    return _get("fruits", parcel_id, user, db)


@router.get("/kisan")
def kisan(parcel_id: int, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    return _get("kisan", parcel_id, user, db)
