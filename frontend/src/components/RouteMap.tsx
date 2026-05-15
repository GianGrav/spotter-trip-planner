import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import type { TripEvent, TripPlanResponse } from "../types";
import { useApp } from "../AppContext";
import { useT } from "../i18n";
import "leaflet/dist/leaflet.css";

// @ts-expect-error — intentional deletion of internal Leaflet method for Vite compatibility
delete L.Icon.Default.prototype._getIconUrl;

// ── icon factories ────────────────────────────────────────────────────────────
function circleIcon(bg: string, emoji: string, size: number): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${bg};border-radius:50%;
      border:2.5px solid white;
      box-shadow:0 2px 8px rgba(0,0,0,.35);
      display:flex;align-items:center;justify-content:center;
      font-size:${Math.round(size * 0.46)}px;line-height:1;
    ">${emoji}</div>`,
  });
}

const WAYPOINT_ICONS = [
  circleIcon("#2563eb", "🚛", 34), // current location
  circleIcon("#16a34a", "📦", 30), // pickup
  circleIcon("#dc2626", "🏁", 30), // dropoff
];

const STOP_ICONS: Partial<Record<TripEvent["type"], L.DivIcon>> = {
  fuel:        circleIcon("#d97706", "⛽", 22),
  break_30min: circleIcon("#7c3aed", "☕", 22),
  off_duty_10h:circleIcon("#475569", "💤", 22),
  restart_34h: circleIcon("#b91c1c", "🔄", 26),
};

// Stop labels come from i18n at render time

// ── route interpolation ───────────────────────────────────────────────────────
function atFraction(coords: [number, number][], frac: number): [number, number] {
  const idx = Math.round(Math.max(0, Math.min(1, frac)) * (coords.length - 1));
  return coords[idx];
}

function stopMarkers(
  events: TripEvent[],
  coords: [number, number][],
  totalMiles: number,
): { ev: TripEvent; pos: [number, number] }[] {
  let cum = 0;
  const out: { ev: TripEvent; pos: [number, number] }[] = [];
  for (const ev of events) {
    if (ev.type === "drive") {
      cum += ev.miles;
    } else if (ev.type in STOP_ICONS) {
      out.push({ ev, pos: atFraction(coords, totalMiles > 0 ? cum / totalMiles : 0) });
    }
  }
  return out;
}

// ── helpers ───────────────────────────────────────────────────────────────────
function fmtTime(h: number): string {
  const day = Math.floor(h / 24);
  const hh = Math.floor(h % 24);
  const mm = Math.round(((h % 24) - hh) * 60);
  const t = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  return day > 0 ? `Day ${day + 1} · ${t}` : t;
}

// ── component ─────────────────────────────────────────────────────────────────
interface Props {
  plan: TripPlanResponse;
}

export function RouteMap({ plan }: Props) {
  const { lang } = useApp();
  const tx = useT(lang);
  const { route, events, total_miles } = plan;
  const coords = route.coordinates;
  const center: [number, number] = coords.length > 0
    ? coords[Math.floor(coords.length / 2)]
    : [39.5, -98.35]; // fallback: center of continental US
  const stops = stopMarkers(events, coords, total_miles);

  return (
    <MapContainer
      center={center}
      zoom={6}
      style={{ height: "440px", width: "100%", borderRadius: "0.5rem" }}
    >
      <TileLayer
        attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <Polyline positions={coords} color="#2563eb" weight={4} opacity={0.8} />

      {/* Current / pickup / dropoff waypoints */}
      {route.waypoints.map((wp, i) => (
        <Marker key={i} position={[wp.lat, wp.lon]} icon={WAYPOINT_ICONS[i]}>
          <Popup>
            <strong>{wp.label}</strong>
          </Popup>
        </Marker>
      ))}

      {/* Stops along the route */}
      {stops.map(({ ev, pos }, i) => (
        <Marker key={`s${i}`} position={pos} icon={STOP_ICONS[ev.type]!}>
          <Popup>
            <strong>{tx.stopLabels[ev.type] ?? ev.type}</strong>
            <br />
            <span style={{ fontSize: 12, color: "#444" }}>
              {fmtTime(ev.start)} → {fmtTime(ev.end)}
            </span>
            {ev.location && (
              <>
                <br />
                <span style={{ fontSize: 11, color: "#888" }}>{ev.location}</span>
              </>
            )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
