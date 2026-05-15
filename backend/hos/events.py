from dataclasses import dataclass, field
from typing import Literal

DutyStatus = Literal["off_duty", "sleeper", "driving", "on_duty"]
EventType = Literal[
    "drive", "pickup", "dropoff", "fuel",
    "break_30min", "off_duty_10h", "restart_34h"
]

DUTY_STATUS_MAP: dict[EventType, DutyStatus] = {
    "drive": "driving",
    "pickup": "on_duty",
    "dropoff": "on_duty",
    "fuel": "on_duty",
    "break_30min": "off_duty",
    "off_duty_10h": "off_duty",
    "restart_34h": "off_duty",
}


@dataclass
class Event:
    type: EventType
    start: float        # hours from trip start (UTC)
    end: float          # hours from trip start (UTC)
    location: str
    duty_status: DutyStatus
    miles: float = 0.0  # non-zero only for drive events
    note: str = ""

    @property
    def duration(self) -> float:
        return self.end - self.start
