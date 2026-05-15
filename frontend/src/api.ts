import type { TripFormData, TripPlanResponse } from "./types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

function extractErrorMessage(body: Record<string, unknown>, status: number): string {
  // Single string error from our views
  if (typeof body.error === "string" && body.error) return body.error;

  // DRF field validation errors: { field: ["msg1", "msg2"] }
  const fieldErrors = Object.entries(body)
    .filter(([, v]) => Array.isArray(v))
    .flatMap(([field, msgs]) =>
      (msgs as unknown[]).map((m) => `${field}: ${m}`)
    );
  if (fieldErrors.length > 0) return fieldErrors.join(" · ");

  return `Server error ${status}`;
}

export async function planTrip(form: TripFormData): Promise<TripPlanResponse> {
  const resp = await fetch(`${BASE_URL}/api/trip-plan/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });

  if (!resp.ok) {
    const body = await resp.json().catch(() => ({})) as Record<string, unknown>;
    throw new Error(extractErrorMessage(body, resp.status));
  }

  return resp.json() as Promise<TripPlanResponse>;
}
