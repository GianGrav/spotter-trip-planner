# Trip Planner — HOS Compliance

Full-stack app that plans a property-carrying truck trip and outputs a route map plus filled-out FMCSA daily log sheets.

**Live demo:**
- Frontend: https://spotter-trip-planner-delta.vercel.app
- Backend API: https://spotter-trip-planner-s0x6.onrender.com

> First request takes ~30 s due to Render free-tier cold start. The loading spinner indicates this.

---

## Time Zone Assumption

All times are computed in UTC and presented as "hours since trip start." The home terminal time zone is assumed to be UTC. In production the driver's home terminal timezone would be an additional input.

## Speed Assumption

Driving times are estimated at **55 mph average** (§ 395.3 standard assumption). Actual route distances come from OSRM; only the time conversion uses 55 mph.

---

## HOS Rules Enforced (49 CFR Part 395 — Property-Carrying Drivers)

| Rule | Limit | Reference |
|---|---|---|
| Driving limit per window | 11 hours | § 395.3(a)(1) |
| On-duty window | 14 hours | § 395.3(a)(2) |
| Break requirement | 30 min after 8 h driving | § 395.3(a)(3)(ii) |
| Cycle limit | 70 hours / 8 days | § 395.3(b)(1) |
| Restart | 34 hours consecutive off-duty | § 395.3(c) |
| Fuel stops | Every ≤ 1,000 miles (15 min on-duty) | Operational assumption |

---

## Architecture

```
POST /api/trip-plan/
  Body:     { current_location, pickup_location, dropoff_location,
              cycle_hours_used, trip_start_date }
  Response: { events[], route{}, daily_logs[], hos_remaining{},
              total_miles, estimated_duration_hours }
```

- **Geocoding:** Nominatim (OpenStreetMap) — server-side only
- **Routing:** OSRM public demo server — server-side only
- **Map:** Leaflet + react-leaflet — renders coordinates from backend
- **Log sheets:** SVG rendered in React (`<DailyLogSheet />`) — one per calendar day

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12, Django 5, Django REST Framework, SQLite |
| Frontend | Vite, React 18, TypeScript, Tailwind CSS, Leaflet |
| Deploy | Render (backend) + Vercel (frontend) |

---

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

13 tests covering all 6 required cases from the brief plus additional edge cases.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — API calls proxy to localhost:8000 via Vite config.

---

## Deployment

### Backend → Render

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt && python manage.py collectstatic --noinput` |
| Start Command | `gunicorn trip_planner.wsgi:application` |

Environment variables required:

| Variable | Description |
|---|---|
| `DJANGO_SECRET_KEY` | Random secret (generate at djecrety.ir) |
| `DEBUG` | `false` |
| `ALLOWED_HOSTS` | Your Render domain (e.g. `your-app.onrender.com`) |
| `CORS_ALLOWED_ORIGINS` | Your Vercel URL (e.g. `https://your-app.vercel.app`) |

### Frontend → Vercel

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Environment variable required:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Your Render backend URL (e.g. `https://your-app.onrender.com`) |

---

## Known Limitations

- Sleeper berth split provision (§ 395.1(g)) is not modeled — rest is always a single 10 h off-duty block.
- ELD CSV/JSON output is not produced; the visual SVG log is the deliverable.
- No user authentication or trip persistence.
