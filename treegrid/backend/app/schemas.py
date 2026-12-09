from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from shapely.geometry import shape


class AcreGunta(BaseModel):
    acres: int = Field(ge=0)
    guntas: int = Field(ge=0, lt=40)

    @property
    def total_guntas(self) -> int:
        return self.acres * 40 + self.guntas


class Extent(BaseModel):
    total: AcreGunta
    karab_a: AcreGunta = AcreGunta(acres=0, guntas=0)
    karab_b: AcreGunta = AcreGunta(acres=0, guntas=0)

    @model_validator(mode="after")
    def karab_within_total(self):
        if self.karab_a.total_guntas + self.karab_b.total_guntas > self.total.total_guntas:
            raise ValueError("karab A + karab B exceeds total extent")
        return self


def remaining(extent: dict) -> dict:
    g = (extent["total"]["acres"] * 40 + extent["total"]["guntas"]
         - extent["karab_a"]["acres"] * 40 - extent["karab_a"]["guntas"]
         - extent["karab_b"]["acres"] * 40 - extent["karab_b"]["guntas"])
    return {"acres": g // 40, "guntas": g % 40, "cents": round(g * 2.5, 1)}


class Revenue(BaseModel):
    land_revenue: float = Field(ge=0)
    jodi: float = Field(ge=0, default=0)
    cesses: float = Field(ge=0, default=0)
    water_rate: float = Field(ge=0, default=0)


class Owner(BaseModel):
    name: str
    share_percent: float = Field(gt=0, le=100)
    khata: str | None = None
    registered_since: date | None = None
    mode: str | None = None


class ParcelIn(BaseModel):
    """The Land Data Contract: the only thing the data provider has to fill in."""
    district: str
    taluk: str
    hobli: str | None = None
    village: str
    survey_no: str
    hissa_no: str
    land_id: str | None = None
    boundary: dict
    owners: list[Owner] = Field(min_length=1)
    extent: Extent
    revenue: Revenue
    soil: str | None = None
    patta: str | None = None
    land_type: str | None = None
    mutations: list[dict] = []
    conversions: list[dict] = []
    orders: list[dict] = []

    @field_validator("boundary")
    @classmethod
    def valid_polygon(cls, v):
        g = shape(v)
        if g.geom_type != "Polygon" or not g.is_valid or g.is_empty:
            raise ValueError("boundary must be a valid GeoJSON Polygon (lon/lat)")
        return v

    @model_validator(mode="after")
    def shares_sum(self):
        if abs(sum(o.share_percent for o in self.owners) - 100) > 0.5:
            raise ValueError("owner shares must add up to 100%")
        return self


class ParcelOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    district: str
    taluk: str
    hobli: str | None
    village: str
    survey_no: str
    hissa_no: str
    land_id: str | None
    boundary: dict
    owners: list
    extent: dict
    revenue: dict
    soil: str | None
    patta: str | None
    land_type: str | None
    mutations: list
    conversions: list
    orders: list


class OtpRequest(BaseModel):
    phone: str = Field(pattern=r"^\d{10}$")


class OtpVerify(OtpRequest):
    otp: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str


class Obstacle(BaseModel):
    lon: float
    lat: float
    radius_m: float = Field(gt=0, default=4)


class PlanIn(BaseModel):
    parcel_id: int
    tree: str = "Coconut"
    spacing_in_row: float | None = Field(default=None, ge=1)
    spacing_between_rows: float | None = Field(default=None, ge=1)
    boundary_margin: float | None = Field(default=None, ge=0)
    pattern: Literal["square", "triangular"] = "square"
    direction: Literal["ns", "ew", "edge", "bearing"] = "ns"
    bearing_deg: float | None = Field(default=None, ge=0, lt=180)
    obstacles: list[Obstacle] = []
    include_points: bool = False
    rates: dict[str, float] = {}
    emitters_per_tree: int = Field(default=2, ge=1, le=8)
    litres_per_tree_day: float | None = Field(default=None, ge=0)


class CropIn(BaseModel):
    parcel_id: int
    season: str
    crop: str
    irrigation: str | None = None
    area_acres: float | None = Field(default=None, ge=0)
    photo_url: str | None = None
