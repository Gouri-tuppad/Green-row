from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import AuditLog, Parcel
from ..schemas import ParcelIn


def find(db: Session, district, taluk, village, survey_no, hissa_no) -> Parcel | None:
    q = select(Parcel).where(Parcel.district.ilike(district), Parcel.taluk.ilike(taluk),
                             Parcel.village.ilike(village), Parcel.survey_no == survey_no,
                             Parcel.hissa_no == hissa_no)
    return db.execute(q).scalar_one_or_none()


def upsert(db: Session, data: ParcelIn, source: str, user_id: int | None = None) -> tuple[Parcel, bool]:
    row = find(db, data.district, data.taluk, data.village, data.survey_no, data.hissa_no)
    created = row is None
    if created:
        row = Parcel(district=data.district, taluk=data.taluk, village=data.village,
                     survey_no=data.survey_no, hissa_no=data.hissa_no)
        db.add(row)
    d = data.model_dump(mode="json")
    for k in ("hobli", "land_id", "boundary", "owners", "extent", "revenue", "soil", "patta",
              "land_type", "mutations", "conversions", "orders"):
        setattr(row, k, d[k])
    row.source = source
    db.flush()
    db.add(AuditLog(user_id=user_id, action="parcel_created" if created else "parcel_updated",
                    detail={"parcel_id": row.id, "source": source}))
    return row, created
