export type DutyStatus = "off_duty" | "sleeper" | "driving" | "on_duty";
export type EventType =
  | "drive"
  | "pickup"
  | "dropoff"
  | "fuel"
  | "break_30min"
  | "off_duty_10h"
  | "restart_34h";

export interface TripEvent {
  type: EventType;
  start: number;   // hours from trip start
  end: number;
  location: string;
  duty_status: DutyStatus;
  miles: number;
  note: string;
}

export interface GridSegment {
  status: "off" | "sleeper" | "driving" | "on_duty";
  start_hour: number;
  end_hour: number;
}

export interface Remark {
  hour: number;
  location: string;
  status: string;
}

export interface DailyLogData {
  date: string;
  total_miles: number;
  grid_segments: GridSegment[];
  remarks: Remark[];
  totals: {
    off: number;
    sleeper: number;
    driving: number;
    on_duty: number;
  };
}

export interface Waypoint {
  lat: number;
  lon: number;
  label: string;
}

export interface HosRemaining {
  cycle_hours_remaining: number;
  drive_window_remaining: number;
  drive_since_break_remaining: number;
  cycle_hours_used: number;
}

export interface TripPlanResponse {
  events: TripEvent[];
  route: {
    coordinates: [number, number][];  // [lat, lon] pairs
    waypoints: Waypoint[];
  };
  daily_logs: DailyLogData[];
  hos_remaining: HosRemaining;
  total_miles: number;
  estimated_duration_hours: number;
}

export interface TripFormData {
  current_location: string;
  pickup_location: string;
  dropoff_location: string;
  cycle_hours_used: number;
  trip_start_date: string;  // ISO date: YYYY-MM-DD — used client-side only for log display
}
