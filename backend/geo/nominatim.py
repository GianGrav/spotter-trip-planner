"""Geocoding via Nominatim (OpenStreetMap). Runs server-side only."""
import time
import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
HEADERS = {"User-Agent": "TripPlanner/1.0 (spotter-assessment)"}


def geocode(place: str) -> tuple[float, float]:
    """Return (lat, lon) for a place name. Raises ValueError if not found."""
    for attempt in range(3):
        resp = requests.get(
            NOMINATIM_URL,
            params={"q": place, "format": "json", "limit": 1},
            headers=HEADERS,
            timeout=10,
        )
        if resp.status_code == 429:
            time.sleep(2 ** attempt)  # 1s, 2s, 4s backoff
            continue
        resp.raise_for_status()
        results = resp.json()
        if not results:
            raise ValueError(f"Location not found: {place!r}")
        r = results[0]
        return float(r["lat"]), float(r["lon"])
    raise RuntimeError("Geocoding rate limit reached, try again in a moment")
