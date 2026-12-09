# TreeGrid backend

FastAPI + SQLAlchemy + Shapely. The government only has to supply land and owner data
(the **Land Data Contract**, `app/schemas.py::ParcelIn`); everything else is already built.

## Run locally
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload          # http://localhost:8000/docs
pytest                                 # run the tests
```
With Docker, run `docker compose up --build` from the project root (database, API and web app).

## Demo login (dev only)
`POST /auth/verify-otp` with any 10-digit phone and OTP `123456`.
Phone `9000000001` is an **officer** (can ingest data); others are farmers.
Demo flow: login → `POST /parcels/link` (Mandya, Malavalli, Halli, survey 42, hissa 1) →
`POST /plans/preview` → `POST /plans` → `POST /crops`.

## Endpoints
| Area | Endpoint |
|---|---|
| Auth | `POST /auth/request-otp`, `POST /auth/verify-otp` |
| Land | `GET /parcels/mine`, `GET /parcels/lookup`, `GET /parcels/{id}`, `GET /parcels/{id}/rtc?name=` |
| Plans | `POST /plans/preview`, `POST /plans`, `GET /plans?parcel_id=`, `GET /plans/trees`, `GET /plans/schedule?planting_date=` |
| Crop survey | `POST /crops`, `GET /crops?parcel_id=` |
| Data feed (officers) | `POST /ingest/parcels`, `POST /ingest/parcels/upload` |

`/plans/preview` returns the layout, cost estimate and sapling order, drip plan and intercropping options.
Add `"include_points": true` to also get every tree position (lon/lat) for the map.

## Plugging in real data
1. **Push:** the department posts parcels to `/ingest/parcels` in the contract format. Bad rows are rejected with reasons.
2. **Pull:** implement `GovApiSource.fetch()` in `app/services/data_source.py`, set `DATA_SOURCE=gov_api`.
3. **Bulk file:** officers upload a JSON file to `/ingest/parcels/upload`.

## Before production
- Replace the dev OTP with an SMS gateway (stored hashed, expiring, rate-limited).
- Turn `DEMO_MODE` off and verify ownership before linking a farmer to a parcel.
- Set a strong `JWT_SECRET`; use HTTPS, database backups and Alembic migrations.
- RTCs hold personal data: collect consent, keep data in India, and review the Digital Personal Data Protection Act.
- Boundaries are indicative; farmers must confirm with the survey sketch (Tippan).
- Sample rates and spacings in `app/services/kit.py` are placeholders; confirm with KVK or horticulture officers.
