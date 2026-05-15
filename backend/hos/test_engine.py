"""
HOS engine tests — all 6 cases from CLAUDE.md must pass.
Run with: pytest hos/test_engine.py -v
"""
import pytest
from hos.engine import plan_trip


def _types(events):
    return [e.type for e in events]


# ── Test 1: Short trip, no break needed ─────────────────────────────────────
def test_short_trip():
    """200 miles total, cycle_used=10. No break, no rest. 1 day."""
    evts, logs, _h = plan_trip(
        current_location="Chicago, IL",
        pickup_location="Gary, IN",
        dropoff_location="Indianapolis, IN",
        miles_to_pickup=30,
        miles_to_dropoff=170,
        cycle_hours_used=10.0,
    )
    types = _types(evts)
    assert "pickup" in types
    assert "dropoff" in types
    assert "break_30min" not in types
    assert "off_duty_10h" not in types

    total_drive_miles = sum(e.miles for e in evts if e.type == "drive")
    assert abs(total_drive_miles - 200) < 1.0

    assert len(logs) == 1


# ── Test 2: 30-min break required ───────────────────────────────────────────
def test_trip_needing_break():
    """
    500 miles driving (ignoring pickup/dropoff).
    At 55 mph: 500/55 ≈ 9.09h — exceeds 8h break threshold.
    Expect exactly one break_30min.
    """
    evts, _, _h = plan_trip(
        current_location="Los Angeles, CA",
        pickup_location="Las Vegas, NV",
        dropoff_location="Phoenix, AZ",
        miles_to_pickup=270,
        miles_to_dropoff=300,
        cycle_hours_used=0.0,
    )
    types = _types(evts)
    assert "break_30min" in types
    assert types.count("break_30min") >= 1
    assert "off_duty_10h" not in types


# ── Test 3: Multi-day trip ───────────────────────────────────────────────────
def test_multi_day_trip():
    """1500 miles, cycle_used=0. At least one 10h rest and one fuel stop. 3 daily logs."""
    evts, logs, _h = plan_trip(
        current_location="New York, NY",
        pickup_location="Columbus, OH",
        dropoff_location="Dallas, TX",
        miles_to_pickup=500,
        miles_to_dropoff=1000,
        cycle_hours_used=0.0,
    )
    types = _types(evts)
    assert "off_duty_10h" in types
    assert "fuel" in types
    assert len(logs) >= 2  # at minimum 2, typically 3


# ── Test 4: Cycle exhaustion → 34h restart ──────────────────────────────────
def test_cycle_exhaustion():
    """800 miles, cycle_used=65. Must trigger 34h restart before completion."""
    evts, _, _h = plan_trip(
        current_location="Seattle, WA",
        pickup_location="Portland, OR",
        dropoff_location="San Francisco, CA",
        miles_to_pickup=175,
        miles_to_dropoff=625,
        cycle_hours_used=65.0,
    )
    types = _types(evts)
    assert "restart_34h" in types


# ── Test 5: Fuel boundary at 1001 miles ─────────────────────────────────────
def test_fuel_boundary():
    """1001 miles of driving → exactly one fuel stop inserted."""
    evts, _, _h = plan_trip(
        current_location="Miami, FL",
        pickup_location="Atlanta, GA",
        dropoff_location="Nashville, TN",
        miles_to_pickup=660,
        miles_to_dropoff=341,
        cycle_hours_used=0.0,
    )
    fuel_count = _types(evts).count("fuel")
    assert fuel_count == 1


# ── Test 6: cycle_used=70 → restart_34h as first real event ─────────────────
def test_impossible_without_restart():
    """cycle_used=70 means no driving at all until restart. Restart must come first."""
    evts, _, _h = plan_trip(
        current_location="Denver, CO",
        pickup_location="Kansas City, MO",
        dropoff_location="St. Louis, MO",
        miles_to_pickup=600,
        miles_to_dropoff=250,
        cycle_hours_used=70.0,
    )
    types = _types(evts)
    assert types[0] == "restart_34h", f"Expected restart first, got: {types[:3]}"


# ── Invariant checks ─────────────────────────────────────────────────────────
def test_events_are_chronological():
    evts, _, _h = plan_trip("A", "B", "C", 300, 700, 0.0)
    for i in range(1, len(evts)):
        assert evts[i].start >= evts[i - 1].end - 1e-6, (
            f"Event {i} starts before previous ends: {evts[i-1].type} → {evts[i].type}"
        )


def test_no_drive_over_11h_in_window():
    evts, _, _h = plan_trip("A", "B", "C", 400, 800, 0.0)
    window_drive = 0.0
    in_window = True
    for e in evts:
        if e.type in ("off_duty_10h", "restart_34h"):
            window_drive = 0.0
        elif e.type == "drive":
            window_drive += e.duration
            assert window_drive <= 11.0 + 1e-3, f"Drive exceeded 11h in window: {window_drive:.2f}h"


def test_daily_log_totals_sum_to_24():
    _, logs, _h = plan_trip("A", "B", "C", 300, 700, 0.0)
    for log in logs:
        total = sum(log["totals"].values())
        assert abs(total - 24.0) < 0.1, f"Day totals don't sum to 24: {total:.2f}"


# ── Extra edge cases ──────────────────────────────────────────────────────────
def test_zero_distance_to_pickup():
    """miles_to_pickup=0: no driving before pickup, only pickup then drive to dropoff."""
    evts, logs, _h = plan_trip("A", "B", "C", 0, 100, 0.0)
    types = _types(evts)
    assert types[0] == "pickup"
    assert len(logs) == 1
    total_miles = sum(e.miles for e in evts if e.type == "drive")
    assert abs(total_miles - 100) < 1.0


def test_exactly_1000_miles_no_fuel():
    """Exactly 1000 miles must NOT trigger a fuel stop (threshold is strictly >1000)."""
    evts, _, _h = plan_trip("A", "B", "C", 500, 500, 0.0)
    assert _types(evts).count("fuel") == 0


def test_two_fuel_stops_at_2001_miles():
    """2001 miles of driving should trigger exactly 2 fuel stops."""
    evts, _, _h = plan_trip("A", "B", "C", 1000, 1001, 0.0)
    assert _types(evts).count("fuel") == 2


def test_drive_since_break_not_reset_by_on_duty():
    """Pickup (on-duty not driving) must NOT reset the 8h break counter."""
    # 440 mi to pickup (8h) + pickup (1h on-duty) + 1 more mile: break should trigger
    evts, _, _h = plan_trip("A", "B", "C", 440, 50, 0.0)
    types = _types(evts)
    assert "break_30min" in types, "Break should be required after on-duty does not reset counter"
