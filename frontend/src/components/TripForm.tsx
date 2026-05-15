import { useState } from "react";
import type { TripFormData } from "../types";

interface Props {
  onSubmit: (data: TripFormData) => void;
  loading: boolean;
}

export function TripForm({ onSubmit, loading }: Props) {
  const [form, setForm] = useState<TripFormData>({
    current_location: "",
    pickup_location: "",
    dropoff_location: "",
    cycle_hours_used: 0,
  });

  const set = (k: keyof TripFormData) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({
        ...f,
        [k]: k === "cycle_hours_used" ? Number(e.target.value) : e.target.value,
      }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  const inputCls =
    "w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
  const labelCls = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={labelCls}>Current Location</label>
        <input
          className={inputCls}
          placeholder="e.g. Chicago, IL"
          value={form.current_location}
          onChange={set("current_location")}
          required
        />
      </div>
      <div>
        <label className={labelCls}>Pickup Location</label>
        <input
          className={inputCls}
          placeholder="e.g. Indianapolis, IN"
          value={form.pickup_location}
          onChange={set("pickup_location")}
          required
        />
      </div>
      <div>
        <label className={labelCls}>Dropoff Location</label>
        <input
          className={inputCls}
          placeholder="e.g. Nashville, TN"
          value={form.dropoff_location}
          onChange={set("dropoff_location")}
          required
        />
      </div>
      <div>
        <label className={labelCls}>
          Cycle Hours Used (last 8 days)
          <span className="ml-1 text-xs text-gray-500">0–70</span>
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
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Planning trip…" : "Plan Trip"}
      </button>
    </form>
  );
}
