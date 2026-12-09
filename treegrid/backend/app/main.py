import json
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from .config import settings
from .db import Base, SessionLocal, engine
from .models import Farmer, Parcel
from .routers import auth, crops, extras, ingest, parcels, plans
from .schemas import ParcelIn
from .services import parcels as svc
from .services.data_source import SAMPLE


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)       # use Alembic migrations in production
    if settings.demo_mode:
        with SessionLocal() as db:
            if not db.execute(select(Parcel.id)).first():
                for row in json.loads(SAMPLE.read_text()):
                    svc.upsert(db, ParcelIn.model_validate(row), "sample")
            for phone, role in (("9000000001", "officer"), ("9000000002", "farmer")):
                if not db.execute(select(Farmer).where(Farmer.phone == phone)).first():
                    db.add(Farmer(phone=phone, role=role, name=f"Demo {role}"))
            db.commit()
    yield


app = FastAPI(title="TreeGrid API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
for r in (auth.router, parcels.router, plans.router, crops.router, extras.router, ingest.router):
    app.include_router(r)


@app.get("/health")
def health():
    return {"status": "ok"}
