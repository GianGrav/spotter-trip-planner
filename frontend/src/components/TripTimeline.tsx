import type { TripEvent } from "../types";

const EVENT_COLORS: Record<string, string> = {
  drive: "bg-green-500",
  pickup: "bg-blue-500",
  dropoff: "bg-purple-500",
  fuel: "bg-yellow-500",
  break_30min: "bg-orange-400",
  off_duty_10h: "bg-gray-400",
  restart_34h: "bg-red-500",
};

const EVENT_LABELS: Record<string, string> = {
  drive: "Driving",
  pickup: "Pickup",
  dropoff: "Dropoff",
  fuel: "Fuel Stop",
  break_30min: "30-min Break",
  off_duty_10h: "10h Off Duty",
  restart_34h: "34h Restart",
};

function fmtHours(h: number): string {
  const days = Math.floor(h / 24);
  const rem = h % 24;
  const hh = Math.floor(rem);
  const mm = Math.round((rem - hh) * 60);
  const time = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  return days > 0 ? `Day ${days + 1} ${time}` : time;
}

interface Props {
  events: TripEvent[];
}

export function TripTimeline({ events }: Props) {
  return (
    <div className="space-y-1">
      {events.map((ev, i) => (
        <div key={i} className="flex items-start gap-3 text-sm">
          <div className="mt-1 flex-shrink-0">
            <span
              className={`inline-block h-3 w-3 rounded-full ${EVENT_COLORS[ev.type] ?? "bg-gray-300"}`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-medium">{EVENT_LABELS[ev.type] ?? ev.type}</span>
            {ev.miles > 0 && (
              <span className="ml-1 text-gray-500">({ev.miles.toFixed(0)} mi)</span>
            )}
            <div className="text-xs text-gray-500">
              {fmtHours(ev.start)} → {fmtHours(ev.end)}{" "}
              <span className="text-gray-400">· {ev.location}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
