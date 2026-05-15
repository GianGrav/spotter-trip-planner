import type { TripEvent } from "../types";

// ── event config ──────────────────────────────────────────────────────────────
interface EventCfg {
  icon: string;
  label: string;
  cardCls: string;
  labelCls: string;
}

const CFG: Record<string, EventCfg> = {
  drive:        { icon: "🚛", label: "Driving",       cardCls: "bg-green-50 border-green-200",   labelCls: "text-green-800" },
  pickup:       { icon: "📦", label: "Pickup",         cardCls: "bg-blue-50 border-blue-200",     labelCls: "text-blue-800" },
  dropoff:      { icon: "🏁", label: "Dropoff",        cardCls: "bg-purple-50 border-purple-200", labelCls: "text-purple-800" },
  fuel:         { icon: "⛽", label: "Fuel Stop",      cardCls: "bg-yellow-50 border-yellow-200", labelCls: "text-yellow-800" },
  break_30min:  { icon: "☕", label: "30-min Break",   cardCls: "bg-orange-50 border-orange-200", labelCls: "text-orange-800" },
  off_duty_10h: { icon: "💤", label: "10h Rest",       cardCls: "bg-gray-100 border-gray-300",    labelCls: "text-gray-700" },
  restart_34h:  { icon: "🔄", label: "34h Restart",    cardCls: "bg-red-50 border-red-200",       labelCls: "text-red-800" },
};

// ── helpers ───────────────────────────────────────────────────────────────────
function fmtHour(h: number): string {
  const hh = Math.floor(h % 24);
  const mm = Math.round(((h % 24) - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function fmtDuration(start: number, end: number): string {
  const d = end - start;
  return d < 1 ? `${Math.round(d * 60)} min` : `${d.toFixed(1)} h`;
}

function groupByDay(events: TripEvent[]): [number, TripEvent[]][] {
  const map = new Map<number, TripEvent[]>();
  for (const ev of events) {
    const day = Math.floor(ev.start / 24);
    if (!map.has(day)) map.set(day, []);
    map.get(day)!.push(ev);
  }
  return [...map.entries()].sort(([a], [b]) => a - b);
}

// ── component ─────────────────────────────────────────────────────────────────
interface Props {
  events: TripEvent[];
}

export function TripTimeline({ events }: Props) {
  const days = groupByDay(events);

  return (
    <div className="space-y-6">
      {days.map(([day, dayEvents]) => {
        const driveMi = dayEvents
          .filter((e) => e.type === "drive")
          .reduce((s, e) => s + e.miles, 0);

        return (
          <div key={day}>
            {/* Day header */}
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full bg-blue-600 px-3 py-0.5 text-xs font-bold text-white">
                Day {day + 1}
              </span>
              {driveMi > 0 && (
                <span className="text-xs text-gray-400">
                  {driveMi.toFixed(0)} mi driven
                </span>
              )}
            </div>

            {/* Events */}
            <div className="space-y-1.5 border-l-2 border-gray-200 pl-3">
              {dayEvents.map((ev, i) => {
                const cfg = CFG[ev.type] ?? {
                  icon: "•",
                  label: ev.type,
                  cardCls: "bg-gray-50 border-gray-200",
                  labelCls: "text-gray-700",
                };
                return (
                  <div
                    key={i}
                    className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${cfg.cardCls}`}
                  >
                    <span className="mt-0.5 shrink-0 text-base leading-none">
                      {cfg.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-semibold ${cfg.labelCls}`}>
                          {cfg.label}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-gray-400">
                          {fmtHour(ev.start)} · {fmtDuration(ev.start, ev.end)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        {ev.miles > 0 && (
                          <span className="font-medium text-green-700">
                            {ev.miles.toFixed(0)} mi
                          </span>
                        )}
                        <span className="truncate">{ev.location}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
