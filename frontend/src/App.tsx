import { useState } from "react";
import { planTrip } from "./api";
import type { TripFormData, TripPlanResponse } from "./types";
import { useApp } from "./AppContext";
import { useT } from "./i18n";
import { TripForm } from "./components/TripForm";
import { RouteMap } from "./components/RouteMap";
import { DailyLogSheet } from "./components/DailyLogSheet";
import { TripTimeline } from "./components/TripTimeline";
import { HosRemainingCard } from "./components/HosRemaining";

// ── HOS stats bar ─────────────────────────────────────────────────────────────
function HosStats({ plan }: { plan: TripPlanResponse }) {
  const { lang } = useApp();
  const tx = useT(lang);
  const { events, total_miles, daily_logs, estimated_duration_hours } = plan;

  const drivingHours = events
    .filter((e) => e.type === "drive")
    .reduce((s, e) => s + (e.end - e.start), 0);

  const count = (t: string) => events.filter((e) => e.type === t).length;
  const restarts = count("restart_34h");

  const chips = [
    { label: tx.statDriving,   value: `${drivingHours.toFixed(1)} h`,           cls: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
    { label: tx.statTotalTime, value: fmtDuration(estimated_duration_hours),      cls: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
    { label: tx.statDistance,  value: `${total_miles.toFixed(0)} mi`,             cls: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200" },
    { label: tx.statDays,      value: String(daily_logs.length),                  cls: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200" },
    { label: tx.statBreaks,    value: String(count("break_30min")),               cls: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
    { label: tx.statRests,     value: String(count("off_duty_10h")),              cls: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200" },
    { label: tx.statFuel,      value: String(count("fuel")),                      cls: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
    ...(restarts > 0 ? [{ label: tx.statRestarts, value: String(restarts), cls: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" }] : []),
  ];

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {chips.map((c) => (
        <span key={c.label} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${c.cls}`}>
          <span className="text-[10px] font-normal opacity-70">{c.label}</span>
          {c.value}
        </span>
      ))}
    </div>
  );
}

function logDate(isoDate: string, dayIndex: number, lang: string): string {
  if (!isoDate) return `Day ${dayIndex + 1}`;
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + dayIndex);
  return d.toLocaleDateString(lang === "es" ? "es-AR" : "en-US", {
    weekday: "short", month: "short", day: "numeric", year: "numeric",
  });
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

// ── toggle button ─────────────────────────────────────────────────────────────
function ToggleBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 shadow-sm transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
    >
      {children}
    </button>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const { theme, lang, toggleTheme, toggleLang } = useApp();
  const tx = useT(lang);

  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [plan, setPlan]       = useState<TripPlanResponse | null>(null);
  const [startDate, setStartDate] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"map" | "logs" | "timeline">("map");

  async function handleSubmit(form: TripFormData) {
    setLoading(true);
    setError(null);
    setPlan(null);
    try {
      const result = await planTrip(form);
      setPlan(result);
      setStartDate(form.trip_start_date);
      setActiveTab("map");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { key: "map",      label: tx.routeMap },
    { key: "logs",     label: tx.dailyLogs },
    { key: "timeline", label: tx.timeline },
  ] as const;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-3 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {tx.appTitle}
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">{tx.appSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <ToggleBtn onClick={toggleLang}>
              {lang === "en" ? "🇪🇸 ES" : "🇺🇸 EN"}
            </ToggleBtn>
            <ToggleBtn onClick={toggleTheme}>
              {theme === "light" ? "🌙" : "☀️"}
            </ToggleBtn>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* ── Left panel ────────────────────────────────────────── */}
          <div className="space-y-4 lg:col-span-1">
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {tx.tripDetails}
              </h2>
              <TripForm onSubmit={handleSubmit} loading={loading} />

              {loading && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <span>
                    {tx.loadingMsg}
                    <br />
                    <span className="text-xs opacity-75">{tx.loadingHint}</span>
                  </span>
                </div>
              )}

              {error && (
                <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                  {error}
                </div>
              )}
            </div>

            {/* HOS rules */}
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {tx.rulesApplied}
              </h3>
              <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                {tx.rules.map((rule, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span>{tx.ruleIcons[i]}</span>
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
                <HosStats plan={plan} />

                {/* Tab bar */}
                <div className="mb-4 flex gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  {tabs.map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                        activeTab === key
                          ? "bg-blue-600 text-white"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {activeTab === "map" && <RouteMap plan={plan} />}

                {activeTab === "logs" && (
                  <div>
                    <div className="mb-4 flex justify-end no-print">
                      <button
                        onClick={() => window.print()}
                        className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      >
                        🖨️ {tx.printLogs}
                      </button>
                    </div>
                    <div id="print-logs" className="space-y-6">
                      {plan.daily_logs.map((log, i) => (
                        <div key={i}>
                          <h3 className="mb-2 text-sm font-semibold text-gray-700 no-print dark:text-gray-300">
                            {logDate(startDate, i, lang)}
                          </h3>
                          <DailyLogSheet
                            log={log}
                            tripMiles={plan.total_miles}
                            actualDate={logDate(startDate, i, lang)}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 no-print">
                      <HosRemainingCard hos={plan.hos_remaining} />
                    </div>
                  </div>
                )}

                {activeTab === "timeline" && (
                  <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {tx.eventTimeline}
                    </h2>
                    <TripTimeline events={plan.events} />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-gray-300 text-gray-400 dark:border-gray-600 dark:text-gray-500">
                <span className="text-5xl">🗺️</span>
                <div className="text-center">
                  <p className="font-medium">{tx.emptyTitle}</p>
                  <p className="text-sm">{tx.emptySubtitle}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
