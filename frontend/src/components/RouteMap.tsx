import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import type { TripPlanResponse } from "../types";
import "leaflet/dist/leaflet.css";

// Fix Leaflet default marker icons broken by Vite bundling
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface Props {
  plan: TripPlanResponse;
}

export function RouteMap({ plan }: Props) {
  const { route } = plan;
  const center = route.coordinates[Math.floor(route.coordinates.length / 2)];

  return (
    <MapContainer
      center={center}
      zoom={6}
      style={{ height: "400px", width: "100%", borderRadius: "0.5rem" }}
    >
      <TileLayer
        attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Polyline positions={route.coordinates} color="#2563eb" weight={3} />
      {route.waypoints.map((wp, i) => (
        <Marker key={i} position={[wp.lat, wp.lon]}>
          <Popup>{wp.label}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
