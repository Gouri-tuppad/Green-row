import json

from fastapi import APIRouter, Depends, UploadFile
from pydantic import ValidationError
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Farmer
from ..schemas import ParcelIn
from ..security import require_role
from ..services import parcels as svc

router = APIRouter(prefix="/ingest", tags=["ingest (officers)"])


def process(db: Session, rows: list, user: Farmer) -> dict:
    created = updated = 0
    errors = []
    for i, row in enumerate(rows):
        try:
            data = ParcelIn.model_validate(row)
        except ValidationError as e:
            errors.append({"index": i, "errors": json.loads(e.json(include_url=False))})
            continue
        _, new = svc.upsert(db, data, "ingest", user.id)
        created += new
        updated += not new
    db.commit()
    return {"received": len(rows), "created": created, "updated": updated, "rejected": len(errors), "errors": errors}


@router.post("/parcels")
def ingest_json(rows: list[dict], user: Farmer = Depends(require_role("officer", "admin")),
                db: Session = Depends(get_db)):
    """Push parcels in the Land Data Contract format. Each row is validated and reported separately."""
    return process(db, rows, user)


@router.post("/parcels/upload")
async def ingest_file(file: UploadFile, user: Farmer = Depends(require_role("officer", "admin")),
                      db: Session = Depends(get_db)):
    """Bulk upload a JSON file containing a list of parcels."""
    return process(db, json.loads(await file.read()), user)
