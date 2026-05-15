import { useState } from "react";
import { planTrip } from "./api";
import type { TripFormData, TripPlanResponse } from "./types";
import { TripForm } from "./components/TripForm";
import { RouteMap } from "./components/RouteMap";
import { DailyLogSheet } from "./components/DailyLogSheet";
import { TripTimeline } from "./components/TripTimeline";

function fmtHours(h: number): string {
  const d = Math.floor(h / 24);
  const rem = h % 24;
  const hh = Math.floor(rem);
  const mm = Math.round((rem - hh) * 60);
  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  parts.push(`${hh}h ${mm}m`);
  return parts.join(" ");
}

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
          FMCSA 49 CFR Part 395 — Property-Carrying Drivers (70h / 8-Day Cycle)
        </p>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* ── Left panel: form ───────────────────────────────────── */}
          <div className="lg:col-span-1">
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-600">
                Trip Details
              </h2>
              <TripForm onSubmit={handleSubmit} loading={loading} />

              {loading && (
                <div className="mt-4 rounded bg-blue-50 p-3 text-sm text-blue-700">
                  <div className="flex items-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Geocoding locations and computing route…
                    <br />
                    (First request may take 10–15 s on free tier)
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {plan && (
                <div className="mt-4 space-y-2 rounded bg-green-50 p-3 text-sm">
                  <div className="font-semibold text-green-800">Trip planned</div>
                  <div className="text-green-700">
                    Distance: <strong>{plan.total_miles.toFixed(0)} mi</strong>
                  </div>
                  <div className="text-green-700">
                    Duration: <strong>{fmtHours(plan.estimated_duration_hours)}</strong>
                  </div>
                  <div className="text-green-700">
                    Days: <strong>{plan.daily_logs.length}</strong>
                  </div>
                  <div className="text-green-700">
                    Events: <strong>{plan.events.length}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* HOS rules cheat-sheet */}
            <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                HOS Rules Applied
              </h3>
              <ul className="space-y-1 text-xs text-gray-600">
                <li>⏱ 11-hour driving limit per window</li>
                <li>🕒 14-hour on-duty window</li>
                <li>☕ 30-min break after 8h driving</li>
                <li>🔄 70-hour / 8-day cycle</li>
                <li>⛽ Fuel stop every ≤1,000 miles</li>
                <li>🛑 34-hour restart on cycle exhaustion</li>
              </ul>
            </div>
          </div>

          {/* ── Right panel: tabs ──────────────────────────────────── */}
          <div className="lg:col-span-2">
            {plan ? (
              <div>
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
                    <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-600">
                      Event Timeline
                    </h2>
                    <TripTimeline events={plan.events} />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-gray-400">
                <div className="text-center">
                  <div className="text-4xl mb-2">🗺️</div>
                  <div>Enter trip details and click Plan Trip</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
