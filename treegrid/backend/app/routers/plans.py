import datetime as dt

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Farmer, Plan
from ..schemas import PlanIn
from ..security import current_user
from ..services import kit, layout
from .parcels import get_parcel

router = APIRouter(prefix="/plans", tags=["plans"])


def run(db: Session, user: Farmer, body: PlanIn) -> dict:
    parcel = get_parcel(db, user, body.parcel_id)
    p = kit.preset(body.tree)
    sx = body.spacing_in_row or p["sx"]
    sy = body.spacing_between_rows or p["sy"]
    margin = body.boundary_margin if body.boundary_margin is not None else sx / 2
    if body.direction == "bearing" and body.bearing_deg is None:
        raise HTTPException(422, "bearing_deg is required when direction is 'bearing'")
    result = layout.generate_layout(parcel.boundary, sx, sy, margin, body.pattern, body.direction,
                                    body.bearing_deg, body.obstacles, body.include_points)
    params = body.model_dump(exclude={"include_points"}) | {"spacing_in_row": sx, "spacing_between_rows": sy,
                                                           "boundary_margin": margin}
    return {"params": params, "layout": result,
            "cost": kit.cost_estimate(result, body.tree, **body.rates),
            "drip": kit.drip_plan(result, body.tree, body.emitters_per_tree, body.litres_per_tree_day),
            "intercropping": kit.intercropping(body.tree, sy, result["area_acres"])}


@router.get("/trees")
def trees():
    return kit.TREES


@router.post("/preview")
def preview(body: PlanIn, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    return run(db, user, body)


@router.post("", status_code=201)
def save(body: PlanIn, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    out = run(db, user, body)
    plan = Plan(farmer_id=user.id, parcel_id=body.parcel_id, tree=body.tree, params=out["params"],
                result={k: v for k, v in out["layout"].items() if k not in ("points", "drip_lines")})
    db.add(plan)
    db.commit()
    return {"id": plan.id, **out}


@router.get("")
def list_plans(parcel_id: int, user: Farmer = Depends(current_user), db: Session = Depends(get_db)):
    get_parcel(db, user, parcel_id)
    q = select(Plan).where(Plan.parcel_id == parcel_id, Plan.farmer_id == user.id).order_by(Plan.id.desc())
    return [{"id": p.id, "tree": p.tree, "params": p.params, "result": p.result,
             "created_at": p.created_at} for p in db.execute(q).scalars()]


@router.get("/schedule")
def planting_schedule(planting_date: dt.date, user: Farmer = Depends(current_user)):
    return kit.schedule(planting_date)
