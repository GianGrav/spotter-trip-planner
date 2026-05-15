import { useState } from "react";
import { planTrip } from "./api";
import type { TripFormData, TripPlanResponse } from "./types";
import { TripForm } from "./components/TripForm";
import { RouteMap } from "./components/RouteMap";
import { DailyLogSheet } from "./components/DailyLogSheet";
import { TripTimeline } from "./components/TripTimeline";

// ── HOS stats bar ─────────────────────────────────────────────────────────────
function HosStats({ plan }: { plan: TripPlanResponse }) {
  const { events, total_miles, daily_logs, estimated_duration_hours } = plan;

  const drivingHours = events
    .filter((e) => e.type === "drive")
    .reduce((s, e) => s + (e.end - e.start), 0);

  const count = (t: string) => events.filter((e) => e.type === t).length;
  const breaks   = count("break_30min");
  const rests    = count("off_duty_10h");
  const fuels    = count("fuel");
  const restarts = count("restart_34h");

  const chips: { label: string; value: string; cls: string }[] = [
    { label: "Driving",    value: `${drivingHours.toFixed(1)} h`,      cls: "bg-green-100 text-green-800" },
    { label: "Total time", value: fmtDuration(estimated_duration_hours), cls: "bg-blue-100 text-blue-800" },
    { label: "Distance",   value: `${total_miles.toFixed(0)} mi`,       cls: "bg-indigo-100 text-indigo-800" },
    { label: "Days",       value: String(daily_logs.length),            cls: "bg-sky-100 text-sky-800" },
    { label: "Breaks",     value: String(breaks),                       cls: "bg-orange-100 text-orange-800" },
    { label: "Rests",      value: String(rests),                        cls: "bg-gray-200 text-gray-700" },
    { label: "Fuel stops", value: String(fuels),                        cls: "bg-yellow-100 text-yellow-800" },
    ...(restarts > 0
      ? [{ label: "Restarts", value: String(restarts), cls: "bg-red-100 text-red-800" }]
      : []),
  ];

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {chips.map((c) => (
        <span
          key={c.label}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${c.cls}`}
        >
          <span className="text-[10px] font-normal opacity-70">{c.label}</span>
          {c.value}
        </span>
      ))}
    </div>
  );
}

function fmtDuration(h: number): string {
  const d = Math.floor(h / 24);
  const rem = h % 24;
  const hh = Math.floor(rem);
  const mm = Math.round((rem - hh) * 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  parts.push(`${hh}h ${mm}m`);
  return parts.join(" ");
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<TripPlanResponse | null>(null);
  const [activeTab, setActiveTab] = useState<"map" | "logs" | "timeline">("map");

  async function handleSubmit(form: TripFormData) {
    setLoading(true);
    setError(null);
    setPlan(null);
    try {
      const result = await planTrip(form);
      setPlan(result);
      setActiveTab("map");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-4 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">
          Trip Planner — HOS Compliance
        </h1>
        <p className="text-sm text-gray-500">
          FMCSA 49 CFR Part 395 · Property-Carrying Drivers · 70 h / 8-Day Cycle
        </p>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* ── Left panel ────────────────────────────────────────── */}
          <div className="lg:col-span-1 space-y-4">
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
                Trip Details
              </h2>
              <TripForm onSubmit={handleSubmit} loading={loading} />

              {loading && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <span>
                    Geocoding locations and computing route…
                    <br />
                    <span className="text-xs opacity-75">
                      First request may take 10–30 s (free tier cold start)
                    </span>
                  </span>
                </div>
              )}

              {error && (
                <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}
            </div>

            {/* HOS rules reference */}
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Rules Applied
              </h3>
              <ul className="space-y-1.5 text-xs text-gray-600">
                {[
                  ["🚛", "11 h driving limit per window"],
                  ["🕒", "14 h on-duty window"],
                  ["☕", "30-min break after 8 h driving"],
                  ["🔄", "70 h / 8-day cycle"],
                  ["⛽", "Fuel stop every ≤ 1,000 mi"],
                  ["💤", "34-h restart on cycle exhaustion"],
                ].map(([icon, rule]) => (
                  <li key={rule} className="flex items-start gap-1.5">
                    <span>{icon}</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ── Right panel ───────────────────────────────────────── */}
          <div className="lg:col-span-2">
            {plan ? (
              <div>
                {/* HOS stats chips */}
                <HosStats plan={plan} />

                {/* Tab bar */}
                <div className="mb-4 flex gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
                  {(["map", "logs", "timeline"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                        activeTab === tab
                          ? "bg-blue-600 text-white"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {tab === "map" ? "Route Map" : tab === "logs" ? "Daily Logs" : "Timeline"}
                    </button>
                  ))}
                </div>

                {activeTab === "map" && <RouteMap plan={plan} />}

                {activeTab === "logs" && (
                  <div className="space-y-6">
                    {plan.daily_logs.map((log, i) => (
                      <div key={i}>
                        <h3 className="mb-2 text-sm font-semibold text-gray-700">
                          {log.date}
                        </h3>
                        <DailyLogSheet log={log} tripMiles={plan.total_miles} />
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "timeline" && (
                  <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
                      Event Timeline
                    </h2>
                    <TripTimeline events={plan.events} />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-gray-300 text-gray-400">
                <span className="text-5xl">🗺️</span>
                <div className="text-center">
                  <p className="font-medium">Enter trip details to get started</p>
                  <p className="text-sm">Route map, HOS log sheets, and timeline will appear here</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
