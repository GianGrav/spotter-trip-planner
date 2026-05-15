import type { TripFormData, TripPlanResponse } from "./types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export async function planTrip(form: TripFormData): Promise<TripPlanResponse> {
  const resp = await fetch(`${BASE_URL}/api/trip-plan/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });

  if (!resp.ok) {
    const body = await resp.json().catch(() => ({})) as Record<string, unknown>;
    const msg =
      (body.error as string) ??
      (Object.values(body).flat().join(" ") || `Server error ${resp.status}`);
    throw new Error(msg);
  }

  return resp.json() as Promise<TripPlanResponse>;
}
