import { useState } from "react";
import type { TripFormData } from "../types";
import { useApp } from "../AppContext";
import { useT } from "../i18n";

interface Props {
  onSubmit: (data: TripFormData) => void;
  loading: boolean;
  error?: string | null;
}

export function TripForm({ onSubmit, loading, error }: Props) {
  const { lang } = useApp();
  const tx = useT(lang);

  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState<TripFormData>({
    current_location: "",
    pickup_location: "",
    dropoff_location: "",
    cycle_hours_used: 0,
    trip_start_date: today,
  });

  const set = (k: keyof TripFormData) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({
        ...f,
        [k]: k === "cycle_hours_used" ? Number(e.target.value) : e.target.value,
      }));

  const inputCls =
    "w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 " +
    "focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 " +
    "dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-500 dark:focus:border-blue-400";
  const labelCls =
    "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

  const fields: { key: keyof TripFormData; label: string; placeholder: string; type?: string }[] = [
    { key: "current_location", label: tx.currentLocation, placeholder: tx.placeholderCurrent },
    { key: "pickup_location",  label: tx.pickupLocation,  placeholder: tx.placeholderPickup },
    { key: "dropoff_location", label: tx.dropoffLocation, placeholder: tx.placeholderDropoff },
  ];

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}
      className="space-y-4"
    >
      {fields.map(({ key, label, placeholder }) => (
        <div key={key}>
          <label className={labelCls}>{label}</label>
          <input
            className={inputCls}
            placeholder={placeholder}
            value={String(form[key])}
            onChange={set(key)}
            required
          />
        </div>
      ))}

      <div>
        <label className={labelCls}>
          {tx.cycleHours}
          <span className="ml-1 text-xs text-gray-400 dark:text-gray-500">
            ({tx.cycleHoursHint})
          </span>
        </label>
        <input
          className={inputCls}
          type="number"
          min={0}
          max={70}
          step={0.5}
          value={form.cycle_hours_used}
          onChange={set("cycle_hours_used")}
          required
        />
      </div>

      <div>
        <label className={labelCls}>{tx.tripStartDate}</label>
        <input
          className={inputCls}
          type="date"
          value={form.trip_start_date}
          onChange={set("trip_start_date")}
          required
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
          <span className="mt-0.5 shrink-0">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
      >
        {loading ? tx.planning : tx.planTrip}
      </button>
    </form>
  );
}
