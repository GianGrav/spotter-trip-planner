"""Geocoding via Nominatim (OpenStreetMap). Runs server-side only."""
import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
HEADERS = {"User-Agent": "TripPlanner/1.0 (spotter-assessment)"}


def geocode(place: str) -> tuple[float, float]:
    """Return (lat, lon) for a place name. Raises ValueError if not found."""
    resp = requests.get(
        NOMINATIM_URL,
        params={"q": place, "format": "json", "limit": 1},
        headers=HEADERS,
        timeout=10,
    )
    resp.raise_for_status()
    results = resp.json()
    if not results:
        raise ValueError(f"Location not found: {place!r}")
    r = results[0]
    return float(r["lat"]), float(r["lon"])
