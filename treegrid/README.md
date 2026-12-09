# TreeGrid – smart plantation planner

From survey number to planting plan: land details, plot boundary, tree grid (tree, spacing, boundary
distance, direction), cost and sapling order, drip, intercropping, planting calendar, plus Bhoomi-style,
LRI, FRUITS, crop-survey and Kisan-tool tabs. **All land, owner and tool data is sample data.**

```
treegrid/
├── backend/    FastAPI + SQLAlchemy + Shapely (API, layout engine, data contract, tests)
├── frontend/   React + Vite + TypeScript (the farmer app)
└── docker-compose.yml
```

## Run it (two terminals)
```bash
# 1) API  -> http://localhost:8000/docs
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload

# 2) App  -> http://localhost:5173   (Vite forwards /api to the API)
cd frontend
npm install
npm run dev
```
Log in with any 10-digit number and OTP `123456`, then press **View land details**
(Mandya › Malavalli › Halli › Survey 42 › Hissa 1).

## Run with Docker (PostgreSQL/PostGIS + API + web on http://localhost:8080)
```bash
docker compose up --build
```

## Tests
```bash
cd backend && pytest          # layout engine, access control, ingest validation, plan kit
cd frontend && npm run build  # type-checks and builds
```

## How the pieces connect
`React app  →  /api (Vite proxy or nginx)  →  FastAPI  →  database`
- Login: OTP → JWT token, sent as `Authorization: Bearer ...`.
- Farmers only see parcels linked to them. Officers can push land data to `/ingest/parcels`.
- `POST /plans/preview` returns the grid points, drip lines, cost, drip and intercropping in one call.
- Land and owner data enters only through the **Land Data Contract** (`backend/app/schemas.py::ParcelIn`).
  To use real data, fill the contract through `/ingest`, or implement `GovApiSource` in
  `backend/app/services/data_source.py`.

## Satellite imagery
Off by default (plain background). Set `VITE_TILE_URL` in `frontend/.env` to a tile URL whose terms
allow your use, for example `https://tiles.example.com/{z}/{x}/{y}.jpg` (`{z}/{x}/{y}` are replaced).

## Before real users
- Replace the dev OTP with an SMS gateway; turn `DEMO_MODE` off and verify ownership before linking parcels.
- Set a strong `JWT_SECRET`, use HTTPS, add database migrations (Alembic) and backups.
- RTCs hold personal data: get consent, keep data in India, review the Digital Personal Data Protection Act.
- Boundaries are indicative; confirm with the survey sketch (Tippan).
- Rates, spacings, planting months and intercrops are sample values; confirm with your KVK or horticulture officer.
- Kannada labels are a first draft for review; Crop Doctor, spray booking and product scan are demo stubs.
- Not included yet: offline mode (PWA), OCR of RTC documents, GPS/AR pit navigation, photo uploads.
