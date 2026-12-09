from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


def now():
    return datetime.now(timezone.utc)


class Farmer(Base):
    __tablename__ = "farmers"
    id: Mapped[int] = mapped_column(primary_key=True)
    phone: Mapped[str] = mapped_column(String(15), unique=True, index=True)
    name: Mapped[str | None] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(12), default="farmer")  # farmer | officer | admin
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Parcel(Base):
    """Land + owner record. Filled by the government data feed (ingest API / adapter)."""
    __tablename__ = "parcels"
    __table_args__ = (UniqueConstraint("district", "taluk", "village", "survey_no", "hissa_no"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    district: Mapped[str] = mapped_column(String(60), index=True)
    taluk: Mapped[str] = mapped_column(String(60))
    hobli: Mapped[str | None] = mapped_column(String(60))
    village: Mapped[str] = mapped_column(String(60))
    survey_no: Mapped[str] = mapped_column(String(20))
    hissa_no: Mapped[str] = mapped_column(String(20))
    land_id: Mapped[str | None] = mapped_column(String(30))
    boundary: Mapped[dict] = mapped_column(JSON)       # GeoJSON Polygon, WGS84 lon/lat
    owners: Mapped[list] = mapped_column(JSON)
    extent: Mapped[dict] = mapped_column(JSON)
    revenue: Mapped[dict] = mapped_column(JSON)
    soil: Mapped[str | None] = mapped_column(String(80))
    patta: Mapped[str | None] = mapped_column(String(80))
    land_type: Mapped[str | None] = mapped_column(String(80))
    mutations: Mapped[list] = mapped_column(JSON, default=list)
    conversions: Mapped[list] = mapped_column(JSON, default=list)
    orders: Mapped[list] = mapped_column(JSON, default=list)
    source: Mapped[str] = mapped_column(String(20), default="ingest")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)


class FarmerParcel(Base):
    __tablename__ = "farmer_parcels"
    __table_args__ = (UniqueConstraint("farmer_id", "parcel_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("farmers.id"))
    parcel_id: Mapped[int] = mapped_column(ForeignKey("parcels.id"))


class Plan(Base):
    __tablename__ = "plans"
    id: Mapped[int] = mapped_column(primary_key=True)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("farmers.id"), index=True)
    parcel_id: Mapped[int] = mapped_column(ForeignKey("parcels.id"), index=True)
    tree: Mapped[str] = mapped_column(String(30))
    params: Mapped[dict] = mapped_column(JSON)
    result: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class CropEntry(Base):
    __tablename__ = "crop_entries"
    id: Mapped[int] = mapped_column(primary_key=True)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("farmers.id"), index=True)
    parcel_id: Mapped[int] = mapped_column(ForeignKey("parcels.id"), index=True)
    season: Mapped[str] = mapped_column(String(30))
    crop: Mapped[str] = mapped_column(String(40))
    irrigation: Mapped[str | None] = mapped_column(String(30))
    area_acres: Mapped[float | None] = mapped_column(Float)
    photo_url: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class AuditLog(Base):
    __tablename__ = "audit_log"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("farmers.id"))
    action: Mapped[str] = mapped_column(String(40))
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
