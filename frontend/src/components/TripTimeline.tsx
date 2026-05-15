import type { TripEvent } from "../types";
import { useApp } from "../AppContext";
import { useT } from "../i18n";

interface EventCfg {
  icon: string;
  cardCls: string;
  labelCls: string;
}

const CFG: Record<string, EventCfg> = {
  drive:        { icon: "🚛", cardCls: "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800",   labelCls: "text-green-800 dark:text-green-300" },
  pickup:       { icon: "📦", cardCls: "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800",     labelCls: "text-blue-800 dark:text-blue-300" },
  dropoff:      { icon: "🏁", cardCls: "bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800", labelCls: "text-purple-800 dark:text-purple-300" },
  fuel:         { icon: "⛽", cardCls: "bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800", labelCls: "text-yellow-800 dark:text-yellow-300" },
  break_30min:  { icon: "☕", cardCls: "bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800", labelCls: "text-orange-800 dark:text-orange-300" },
  off_duty_10h: { icon: "💤", cardCls: "bg-gray-100 border-gray-300 dark:bg-gray-700/40 dark:border-gray-600",    labelCls: "text-gray-700 dark:text-gray-300" },
  restart_34h:  { icon: "🔄", cardCls: "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800",         labelCls: "text-red-800 dark:text-red-300" },
};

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

interface Props {
  events: TripEvent[];
}

export function TripTimeline({ events }: Props) {
  const { lang } = useApp();
  const tx = useT(lang);
  const days = groupByDay(events);

  return (
    <div className="space-y-6">
      {days.map(([day, dayEvents]) => {
        const driveMi = dayEvents
          .filter((e) => e.type === "drive")
          .reduce((s, e) => s + e.miles, 0);

        return (
          <div key={day}>
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full bg-blue-600 px-3 py-0.5 text-xs font-bold text-white dark:bg-blue-500">
                {tx.dayLabel} {day + 1}
              </span>
              {driveMi > 0 && (
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {driveMi.toFixed(0)} {tx.miDriven}
                </span>
              )}
            </div>

            <div className="space-y-1.5 border-l-2 border-gray-200 pl-3 dark:border-gray-700">
              {dayEvents.map((ev, i) => {
                const cfg = CFG[ev.type] ?? {
                  icon: "•",
                  cardCls: "bg-gray-50 border-gray-200 dark:bg-gray-700 dark:border-gray-600",
                  labelCls: "text-gray-700 dark:text-gray-300",
                };
                const label = tx.eventLabels[ev.type] ?? ev.type;

                return (
                  <div
                    key={i}
                    className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${cfg.cardCls}`}
                  >
                    <span className="mt-0.5 shrink-0 text-base leading-none">{cfg.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-semibold ${cfg.labelCls}`}>{label}</span>
                        <span className="shrink-0 tabular-nums text-xs text-gray-400 dark:text-gray-500">
                          {fmtHour(ev.start)} · {fmtDuration(ev.start, ev.end)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        {ev.miles > 0 && (
                          <span className="font-medium text-green-700 dark:text-green-400">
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
