"""Adapters: where land + owner data comes from.

DATA_SOURCE=db       -> only what is already in the database (filled by /ingest)
DATA_SOURCE=mock     -> falls back to data/sample_parcel.json (demo)
DATA_SOURCE=gov_api  -> implement GovApiSource.fetch() once authorised access exists
Only this file changes when real data arrives; screens and routers stay the same."""
import json
from pathlib import Path

from ..config import settings
from ..schemas import ParcelIn

SAMPLE = Path(__file__).resolve().parents[2] / "data" / "sample_parcel.json"


class MockSource:
    def fetch(self, district, taluk, village, survey_no, hissa_no) -> ParcelIn | None:
        for row in json.loads(SAMPLE.read_text()):
            p = ParcelIn.model_validate(row)
            if (p.district.lower(), p.taluk.lower(), p.village.lower(), p.survey_no, p.hissa_no) == \
               (district.lower(), taluk.lower(), village.lower(), survey_no, hissa_no):
                return p
        return None


class GovApiSource:
    def fetch(self, district, taluk, village, survey_no, hissa_no) -> ParcelIn | None:
        # Call the department's API here and map its fields to ParcelIn (the Land Data Contract).
        raise NotImplementedError("Government API access is not configured")


def get_source():
    return {"mock": MockSource, "gov_api": GovApiSource}.get(settings.data_source, lambda: None)()
