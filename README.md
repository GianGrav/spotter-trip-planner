# Trip Planner — HOS Compliance

Full-stack app that plans a property-carrying truck trip and outputs a route map plus filled-out FMCSA daily log sheets.

## Time Zone Assumption

All times are computed in UTC and presented as "hours since trip start." The home terminal time zone is assumed to be UTC for simplicity. In a production system, the driver's home terminal timezone would be an additional input parameter.

## Speed Assumption

Route driving times are estimated at **55 mph average** (per FMCSA standard assumptions). Actual OSRM route distances are used; only the time conversion uses 55 mph.

## HOS Rules Enforced (49 CFR Part 395 — Property-Carrying Drivers)

| Rule | Limit | Reference |
|------|-------|-----------|
| Driving limit per window | 11 hours | § 395.3(a)(1) |
| On-duty window | 14 hours | § 395.3(a)(2) |
| Break requirement | 30 min after 8h driving | § 395.3(a)(3)(ii) |
| Cycle limit | 70 hours / 8 days | § 395.3(b)(1) |
| Restart | 34 hours consecutive off-duty | § 395.3(c) |
| Fuel stops | Every ≤1,000 miles (15 min on-duty) | Operational assumption |

## Architecture

```
POST /api/trip-plan/
  Body: { current_location, pickup_location, dropoff_location, cycle_hours_used }
  Response: { events[], route{}, daily_logs[], total_miles, estimated_duration_hours }
```

- Geocoding: Nominatim (OpenStreetMap) — server-side only
- Routing: OSRM public demo server — server-side only
- Map rendering: Leaflet (React) — uses coordinates returned by backend
- Log sheets: SVG rendered in React — one `<DailyLogSheet />` per calendar day

## Stack

- **Backend**: Python 3.12, Django 5, Django REST Framework, SQLite
- **Frontend**: Vite, React 18, TypeScript, Tailwind CSS, Leaflet

## Local Development

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Run HOS Tests

```bash
cd backend
pytest hos/test_engine.py -v
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — API calls proxy to localhost:8000.

## Deployment

### Backend → Render

1. Create a Web Service pointing to `/backend`
2. Build command: `pip install -r requirements.txt`
3. Start command: `gunicorn trip_planner.wsgi`
4. Environment variables:
   - `DJANGO_SECRET_KEY` — generate a random secret
   - `CORS_ALLOWED_ORIGINS` — your Vercel frontend URL (comma-separated)
   - `DEBUG` — `false`

### Frontend → Vercel

1. Root directory: `frontend`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Environment variable:
   - `VITE_API_URL` — your Render backend URL (e.g. `https://trip-planner.onrender.com`)

## Known Limitations

- Sleeper berth split provision (§ 395.1(g)) is not modeled; all rest is a single off-duty block.
- ELD CSV/JSON output is not produced; the visual log SVG is the deliverable.
- No user authentication or trip persistence.
