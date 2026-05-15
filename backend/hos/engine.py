"""
HOS engine — no Django imports. Pure Python, fully unit-testable.

Speed assumption: 55 mph average (§ 395.3 calculations).
Time base: UTC (documented in README).

FMCSA rules enforced (49 CFR Part 395, property-carrying drivers):
  § 395.3(a)(1)  — 11-hour driving limit per window
  § 395.3(a)(2)  — 14-hour on-duty window
  § 395.3(a)(3)  — 30-min break after 8 cumulative driving hours
  § 395.3(b)     — 70-hour / 8-day cycle; 34-hour restart
"""

from __future__ import annotations
from dataclasses import dataclass

from hos.events import Event

# ── constants ────────────────────────────────────────────────────────────────
SPEED_MPH: float = 55.0

MAX_DRIVE_TOTAL: float = 11.0   # § 395.3(a)(1)
MAX_DRIVE_WINDOW: float = 14.0  # § 395.3(a)(2)
MAX_DRIVE_SINCE_BREAK: float = 8.0   # § 395.3(a)(3)(ii)
MAX_CYCLE: float = 70.0         # § 395.3(b)(1) — 70h/8-day

BREAK_DURATION: float = 0.5    # 30 min
REST_DURATION: float = 10.0    # 10 h off-duty
RESTART_DURATION: float = 34.0 # 34 h off-duty restart

FUEL_INTERVAL_MILES: float = 1000.0
FUEL_DURATION: float = 0.25    # 15 min on-duty not driving

PICKUP_DURATION: float = 1.0
DROPOFF_DURATION: float = 1.0


# ── mutable state object ─────────────────────────────────────────────────────
@dataclass
class _State:
    cycle_hours: float          # on-duty hours in current 8-day window
    drive_window: float = 0.0   # elapsed time since window opened (drive + on-duty)
    drive_total: float = 0.0    # cumulative driving in window
    drive_since_break: float = 0.0  # driving since last ≥30-min off-duty period
    miles_since_fuel: float = 0.0
    current_time: float = 0.0   # hours from trip start


# ── public entry point ───────────────────────────────────────────────────────
def plan_trip(
    current_location: str,
    pickup_location: str,
    dropoff_location: str,
    miles_to_pickup: float,
    miles_to_dropoff: float,
    cycle_hours_used: float,
) -> tuple[list[Event], list[dict], dict]:
    """
    Returns (events, daily_logs, hos_remaining).
    hos_remaining: HOS counters left at trip end — useful for the driver's next shift.
    """
    state = _State(cycle_hours=cycle_hours_used)
    events: list[Event] = []

    # If cycle is already maxed, restart immediately (test case 6)
    if state.cycle_hours >= MAX_CYCLE:
        _insert_restart(state, events, current_location)

    # Drive to pickup
    if miles_to_pickup > 0:
        _drive_segment(miles_to_pickup, state, events, current_location, pickup_location)

    # Pickup: 1h on-duty not driving
    _on_duty_activity("pickup", PICKUP_DURATION, state, events, pickup_location)

    # Drive to dropoff
    _drive_segment(miles_to_dropoff, state, events, pickup_location, dropoff_location)

    # Dropoff: 1h on-duty not driving
    _on_duty_activity("dropoff", DROPOFF_DURATION, state, events, dropoff_location)

    daily_logs = _build_daily_logs(events, miles_to_pickup + miles_to_dropoff)

    hos_remaining = {
        "cycle_hours_remaining":        round(max(0.0, MAX_CYCLE - state.cycle_hours), 2),
        "drive_window_remaining":       round(max(0.0, MAX_DRIVE_WINDOW - state.drive_window), 2),
        "drive_since_break_remaining":  round(max(0.0, MAX_DRIVE_SINCE_BREAK - state.drive_since_break), 2),
        "cycle_hours_used":             round(min(MAX_CYCLE, state.cycle_hours), 2),
    }
    return events, daily_logs, hos_remaining


# ── driving segment ──────────────────────────────────────────────────────────
def _drive_segment(
    total_miles: float,
    state: _State,
    events: list[Event],
    start_loc: str,
    end_loc: str,
) -> None:
    remaining = total_miles

    while remaining > 1e-3:
        loc = _midpoint_label(start_loc, end_loc, 1.0 - remaining / total_miles)

        # ── mandatory rests before driving ──────────────────────────────────
        if state.cycle_hours >= MAX_CYCLE:
            _insert_restart(state, events, loc)
            continue

        if state.drive_total >= MAX_DRIVE_TOTAL or state.drive_window >= MAX_DRIVE_WINDOW:
            _insert_rest(state, events, loc)
            continue

        if state.drive_since_break >= MAX_DRIVE_SINCE_BREAK:
            _insert_break(state, events, loc)
            continue

        # ── how far can we drive before hitting any limit? ───────────────────
        hours_by_drive_total = MAX_DRIVE_TOTAL - state.drive_total
        hours_by_window = MAX_DRIVE_WINDOW - state.drive_window
        hours_by_break = MAX_DRIVE_SINCE_BREAK - state.drive_since_break
        hours_by_cycle = MAX_CYCLE - state.cycle_hours

        can_drive_hours = min(
            hours_by_drive_total,
            hours_by_window,
            hours_by_break,
            hours_by_cycle,
        )
        if can_drive_hours <= 0:
            # Safety: force a rest (shouldn't reach here after checks above)
            _insert_rest(state, events, loc)
            continue

        can_drive_miles = can_drive_hours * SPEED_MPH
        miles_to_next_fuel = FUEL_INTERVAL_MILES - state.miles_since_fuel

        drive_miles = min(remaining, can_drive_miles, miles_to_next_fuel)
        drive_hours = drive_miles / SPEED_MPH

        end_loc_seg = _midpoint_label(start_loc, end_loc, 1.0 - (remaining - drive_miles) / total_miles)

        events.append(Event(
            type="drive",
            start=state.current_time,
            end=state.current_time + drive_hours,
            location=loc,
            duty_status="driving",
            miles=drive_miles,
            note=f"to {end_loc_seg}",
        ))

        state.drive_window += drive_hours
        state.drive_total += drive_hours
        state.drive_since_break += drive_hours
        state.cycle_hours += drive_hours
        state.miles_since_fuel += drive_miles
        state.current_time += drive_hours
        remaining -= drive_miles

        # Fuel stop if interval reached and still miles left
        if state.miles_since_fuel >= FUEL_INTERVAL_MILES and remaining > 1e-3:
            fuel_loc = _midpoint_label(start_loc, end_loc, 1.0 - remaining / total_miles)
            _insert_fuel(state, events, fuel_loc)


# ── on-duty (not driving) activity ──────────────────────────────────────────
def _on_duty_activity(
    activity: str,
    duration: float,
    state: _State,
    events: list[Event],
    location: str,
) -> None:
    remaining = duration
    while remaining > 1e-3:
        if state.cycle_hours >= MAX_CYCLE:
            _insert_restart(state, events, location)
            continue

        available_window = MAX_DRIVE_WINDOW - state.drive_window
        if available_window <= 1e-3:
            _insert_rest(state, events, location)
            continue

        do_hours = min(remaining, available_window, MAX_CYCLE - state.cycle_hours)
        if do_hours <= 0:
            _insert_rest(state, events, location)
            continue

        events.append(Event(
            type=activity,  # type: ignore[arg-type]
            start=state.current_time,
            end=state.current_time + do_hours,
            location=location,
            duty_status="on_duty",
        ))

        state.drive_window += do_hours
        state.cycle_hours += do_hours
        state.current_time += do_hours
        # on-duty not driving does NOT reset drive_since_break per § 395.3(a)(3)(ii);
        # only off-duty/sleeper periods of ≥30 min qualify as the required break.
        remaining -= do_hours


# ── rest/break insertion helpers ─────────────────────────────────────────────
def _insert_restart(state: _State, events: list[Event], location: str) -> None:
    events.append(Event(
        type="restart_34h",
        start=state.current_time,
        end=state.current_time + RESTART_DURATION,
        location=location,
        duty_status="off_duty",
        note="34-hour restart — cycle limit reached",
    ))
    state.current_time += RESTART_DURATION
    state.cycle_hours = 0.0
    state.drive_window = 0.0
    state.drive_total = 0.0
    state.drive_since_break = 0.0


def _insert_rest(state: _State, events: list[Event], location: str) -> None:
    events.append(Event(
        type="off_duty_10h",
        start=state.current_time,
        end=state.current_time + REST_DURATION,
        location=location,
        duty_status="off_duty",
        note="10-hour off-duty rest",
    ))
    state.current_time += REST_DURATION
    state.drive_window = 0.0
    state.drive_total = 0.0
    state.drive_since_break = 0.0
    # cycle_hours does NOT reset on 10h rest (only on 34h restart)


def _insert_break(state: _State, events: list[Event], location: str) -> None:
    events.append(Event(
        type="break_30min",
        start=state.current_time,
        end=state.current_time + BREAK_DURATION,
        location=location,
        duty_status="off_duty",
        note="30-min break — 8h driving limit",
    ))
    state.current_time += BREAK_DURATION
    state.drive_since_break = 0.0
    # 30-min break counts as off-duty: does NOT consume drive_window or cycle_hours


def _insert_fuel(state: _State, events: list[Event], location: str) -> None:
    events.append(Event(
        type="fuel",
        start=state.current_time,
        end=state.current_time + FUEL_DURATION,
        location=location,
        duty_status="on_duty",
        note="fuel stop",
    ))
    state.current_time += FUEL_DURATION
    state.drive_window += FUEL_DURATION
    state.cycle_hours += FUEL_DURATION
    state.miles_since_fuel = 0.0
    # 15 min on-duty not driving does NOT reset drive_since_break (< 30 min)


# ── daily log builder ────────────────────────────────────────────────────────
def _build_daily_logs(events: list[Event], total_trip_miles: float) -> list[dict]:
    if not events:
        return []

    trip_end = max(e.end for e in events)
    num_days = int(trip_end // 24) + 1

    logs = []
    for day in range(num_days):
        day_start = float(day * 24)
        day_end = day_start + 24.0

        segments: list[dict] = []
        totals = {"off": 0.0, "sleeper": 0.0, "driving": 0.0, "on_duty": 0.0}
        remarks: list[dict] = []
        day_miles = 0.0

        cursor = 0.0  # within-day hour
        prev_status: str | None = None

        for ev in events:
            if ev.end <= day_start or ev.start >= day_end:
                continue

            seg_start = max(ev.start, day_start) - day_start
            seg_end = min(ev.end, day_end) - day_start

            # Fill gap as off-duty
            if seg_start > cursor + 1e-6:
                _add_segment(segments, totals, "off", cursor, seg_start)
                if prev_status != "off":
                    remarks.append({"hour": cursor, "location": ev.location, "status": "Off Duty"})
                    prev_status = "off"

            display = {
                "off_duty": "off",
                "sleeper": "sleeper",
                "driving": "driving",
                "on_duty": "on_duty",
            }[ev.duty_status]

            _add_segment(segments, totals, display, seg_start, seg_end)

            if display != prev_status:
                label_map = {
                    "off": "Off Duty",
                    "sleeper": "Sleeper Berth",
                    "driving": "Driving",
                    "on_duty": "On Duty (not driving)",
                }
                remarks.append({
                    "hour": seg_start,
                    "location": ev.location,
                    "status": label_map[display],
                })
                prev_status = display

            # Miles: proportion of driving event within this day
            if ev.type == "drive" and ev.miles > 0:
                ev_dur = ev.end - ev.start
                overlap = (min(ev.end, day_end) - max(ev.start, day_start))
                day_miles += ev.miles * (overlap / ev_dur) if ev_dur > 0 else 0

            cursor = seg_end

        # Fill remaining time as off-duty
        if cursor < 24.0 - 1e-6:
            _add_segment(segments, totals, "off", cursor, 24.0)

        logs.append({
            "date": f"Day {day + 1}",
            "total_miles": round(day_miles, 1),
            "grid_segments": segments,
            "remarks": remarks,
            "totals": {k: round(v, 2) for k, v in totals.items()},
        })

    return logs


def _add_segment(
    segments: list[dict],
    totals: dict[str, float],
    status: str,
    start: float,
    end: float,
) -> None:
    if end - start < 1e-6:
        return
    segments.append({"status": status, "start_hour": round(start, 4), "end_hour": round(end, 4)})
    totals[status] = totals.get(status, 0.0) + (end - start)


# ── location label helper ────────────────────────────────────────────────────
def _midpoint_label(a: str, b: str, fraction: float) -> str:
    """Return a human label for a point fraction of the way from a to b."""
    if fraction < 0.05:
        return a
    if fraction > 0.95:
        return b
    return f"en route ({a} → {b})"
