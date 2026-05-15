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

    if data.get("code") != "Ok" or not data.get("routes"):
        raise ValueError("OSRM returned no route")

    route = data["routes"][0]
    distance_miles = route["distance"] / 1609.344  # meters → miles
    duration_seconds = route["duration"]

    # GeoJSON coordinates are [lon, lat]; convert to [lat, lon] for Leaflet
    coords = [[pt[1], pt[0]] for pt in route["geometry"]["coordinates"]]

    return {
        "distance_miles": round(distance_miles, 2),
        "duration_seconds": round(duration_seconds, 0),
        "geometry": coords,
    }
