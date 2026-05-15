import type { HosRemaining } from "../types";
import { useApp } from "../AppContext";
import { useT } from "../i18n";

interface BarProps {
  label: string;
  remaining: number;
  max: number;
  exhaustedLabel: string;
  remainingLabel: string;
}

function HosBar({ label, remaining, max, exhaustedLabel, remainingLabel }: BarProps) {
  const used = max - remaining;
  const pctUsed = Math.min(100, (used / max) * 100);
  const pctLeft = 100 - pctUsed;

  const barColor =
    pctLeft > 50 ? "bg-green-500" :
    pctLeft > 25 ? "bg-yellow-400" :
    pctLeft > 0  ? "bg-orange-500" :
                   "bg-red-600";

  const textColor =
    pctLeft > 50 ? "text-green-700 dark:text-green-400" :
    pctLeft > 25 ? "text-yellow-700 dark:text-yellow-400" :
    pctLeft > 0  ? "text-orange-700 dark:text-orange-400" :
                   "text-red-700 dark:text-red-400";

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-gray-700 dark:text-gray-300">{label}</span>
        <span className={`font-semibold ${textColor}`}>
          {remaining <= 0
            ? exhaustedLabel
            : `${remaining.toFixed(1)} h ${remainingLabel}`}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          className={`h-3 rounded-full transition-all ${barColor}`}
          style={{ width: `${pctUsed}%` }}
        />
      </div>
      <div className="mt-0.5 flex justify-between text-[10px] text-gray-400 dark:text-gray-500">
        <span>0</span>
        <span>{max} h</span>
      </div>
    </div>
  );
}

interface Props {
  hos: HosRemaining;
}

export function HosRemainingCard({ hos }: Props) {
  const { lang } = useApp();
  const tx = useT(lang);

  const cycleWarning = hos.cycle_hours_remaining <= 0;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-1 flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {tx.hosRemainingTitle}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {tx.hosRemainingSubtitle}
          </p>
        </div>
        {cycleWarning && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-900/40 dark:text-red-400">
            ⚠️ {tx.hosExhausted}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <HosBar
          label={tx.hosCycle}
          remaining={hos.cycle_hours_remaining}
          max={70}
          exhaustedLabel={tx.hosExhausted}
          remainingLabel={tx.hosRemaining}
        />
        <HosBar
          label={tx.hosWindow}
          remaining={hos.drive_window_remaining}
          max={14}
          exhaustedLabel={tx.hosExhausted}
          remainingLabel={tx.hosRemaining}
        />
        <HosBar
          label={tx.hosBreak}
          remaining={hos.drive_since_break_remaining}
          max={8}
          exhaustedLabel={tx.hosExhausted}
          remainingLabel={tx.hosRemaining}
        />
      </div>

      <p className="mt-3 text-right text-xs text-gray-400 dark:text-gray-500">
        {hos.cycle_hours_used.toFixed(1)} h {tx.hosCycleUsed}
      </p>
    </div>
  );
}
