"""Routing via OSRM public demo server. Runs server-side only."""
import requests

OSRM_BASE = "http://router.project-osrm.org/route/v1/driving"


def get_route(
    origin: tuple[float, float],
    destination: tuple[float, float],
) -> dict:
    """
    Returns {
        distance_miles: float,
        duration_seconds: float,
        geometry: [[lat, lon], ...],   # decoded GeoJSON coordinates (lat/lon order for Leaflet)
    }
    """
    lat1, lon1 = origin
    lat2, lon2 = destination

    url = f"{OSRM_BASE}/{lon1},{lat1};{lon2},{lat2}"
    resp = requests.get(
        url,
        params={"overview": "full", "geometries": "geojson"},
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()

    if data.get("code") != "Ok":
        raise ValueError(f"OSRM error: {data.get('message', 'no route found')}")

    routes = data.get("routes")
    if not routes or not isinstance(routes, list):
        raise ValueError("OSRM returned no routes")

    route = routes[0]
    distance_m = route.get("distance")
    duration_s = route.get("duration")
    geometry = route.get("geometry", {})
    raw_coords = geometry.get("coordinates", [])

    if distance_m is None or duration_s is None or not raw_coords:
        raise ValueError("OSRM response missing distance, duration, or geometry")

    distance_miles = distance_m / 1609.344  # meters → miles

    # GeoJSON coordinates are [lon, lat]; convert to [lat, lon] for Leaflet
    coords = [[pt[1], pt[0]] for pt in raw_coords]

    return {
        "distance_miles": round(distance_miles, 2),
        "duration_seconds": round(float(duration_s), 0),
        "geometry": coords,
    }
