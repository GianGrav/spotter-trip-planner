import type { DailyLogData } from "../types";

// ── SVG layout constants ──────────────────────────────────────────────────────
const SVG_W = 900;
const SVG_H = 560;

const MARGIN_LEFT = 130;   // space for row labels
const MARGIN_RIGHT = 80;   // space for hour totals
const GRID_LEFT = MARGIN_LEFT;
const GRID_RIGHT = SVG_W - MARGIN_RIGHT;
const GRID_W = GRID_RIGHT - GRID_LEFT;   // width for 24 hours

const HEADER_H = 110;      // header section height
const ROW_H = 38;          // height of each duty-status row
const ROWS = 4;
const GRID_TOP = HEADER_H + 30; // y where grid rows start
const GRID_BOTTOM = GRID_TOP + ROWS * ROW_H;

const REMARKS_TOP = GRID_BOTTOM + 20;

// Hour → x pixel
const hx = (hour: number) => GRID_LEFT + (hour / 24) * GRID_W;

// Row index for each status
const ROW_INDEX: Record<string, number> = {
  off: 0,
  sleeper: 1,
  driving: 2,
  on_duty: 3,
};

const ROW_LABELS = ["1. Off Duty", "2. Sleeper\n   Berth", "3. Driving", "4. On Duty\n   (not driving)"];

const STATUS_COLOR: Record<string, string> = {
  off: "#94a3b8",
  sleeper: "#60a5fa",
  driving: "#22c55e",
  on_duty: "#f59e0b",
};

function hourLabel(h: number): string {
  if (h === 0 || h === 24) return "Mid-\nnight";
  if (h === 12) return "Noon";
  if (h <= 12) return String(h);
  return String(h - 12);
}

interface Props {
  log: DailyLogData;
  tripMiles?: number;
}

export function DailyLogSheet({ log, tripMiles }: Props) {
  const { date, total_miles, grid_segments, remarks, totals } = log;

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-300 bg-white shadow">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        width="100%"
        style={{ fontFamily: "monospace, sans-serif", minWidth: 600 }}
      >
        {/* ── Header ────────────────────────────────────────────────────── */}
        <text x={16} y={22} fontSize={14} fontWeight="bold">
          Driver's Daily Log
        </text>
        <text x={16} y={38} fontSize={9} fill="#555">
          (24 hours)
        </text>
        <text x={350} y={22} fontSize={11} fontWeight="bold">
          {date}
        </text>
        <text x={350} y={36} fontSize={9} fill="#555">
          Original — File at home terminal.
        </text>
        <text x={350} y={48} fontSize={9} fill="#555">
          Duplicate — Driver retains for 8 days.
        </text>

        {/* Miles boxes */}
        <rect x={16} y={55} width={110} height={22} rx={2} fill="none" stroke="#999" />
        <text x={71} y={66} fontSize={8} fill="#777" textAnchor="middle">
          Total Miles Driving Today
        </text>
        <text x={71} y={74} fontSize={10} fontWeight="bold" textAnchor="middle">
          {total_miles.toFixed(0)}
        </text>
        <rect x={132} y={55} width={110} height={22} rx={2} fill="none" stroke="#999" />
        <text x={187} y={66} fontSize={8} fill="#777" textAnchor="middle">
          Total Mileage Today
        </text>
        <text x={187} y={74} fontSize={10} fontWeight="bold" textAnchor="middle">
          {tripMiles ?? total_miles}
        </text>

        {/* ── Hour labels ─────────────────────────────────────────────── */}
        {Array.from({ length: 25 }, (_, i) => {
          const x = hx(i);
          const label = hourLabel(i);
          const lines = label.split("\n");
          return (
            <g key={i}>
              <line
                x1={x} y1={GRID_TOP - 20}
                x2={x} y2={GRID_BOTTOM}
                stroke="#ccc" strokeWidth={i % 6 === 0 ? 1 : 0.5}
              />
              {lines.map((l, li) => (
                <text
                  key={li}
                  x={x}
                  y={GRID_TOP - 20 + li * 9}
                  fontSize={7}
                  textAnchor="middle"
                  fill="#333"
                >
                  {l}
                </text>
              ))}
            </g>
          );
        })}

        {/* Sub-hour tick marks (every 15 min) */}
        {Array.from({ length: 24 * 4 + 1 }, (_, i) => {
          const h = i / 4;
          const isHour = i % 4 === 0;
          const isHalf = i % 2 === 0;
          if (isHour) return null;
          return (
            <g key={i}>
              {Array.from({ length: ROWS }, (_, row) => {
                const y = GRID_TOP + row * ROW_H;
                const tickH = isHalf ? 5 : 3;
                return (
                  <line
                    key={row}
                    x1={hx(h)} y1={y}
                    x2={hx(h)} y2={y + tickH}
                    stroke="#bbb" strokeWidth={0.5}
                  />
                );
              })}
            </g>
          );
        })}

        {/* ── Grid rows ─────────────────────────────────────────────────── */}
        {ROW_LABELS.map((label, ri) => {
          const y = GRID_TOP + ri * ROW_H;
          const lines = label.split("\n");
          return (
            <g key={ri}>
              {/* Row border */}
              <rect
                x={GRID_LEFT} y={y}
                width={GRID_W} height={ROW_H}
                fill="none" stroke="#999" strokeWidth={0.8}
              />
              {/* Row label */}
              {lines.map((l, li) => (
                <text
                  key={li}
                  x={GRID_LEFT - 5}
                  y={y + ROW_H / 2 - (lines.length - 1) * 5 + li * 10}
                  fontSize={8}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fill="#333"
                >
                  {l}
                </text>
              ))}
            </g>
          );
        })}

        {/* ── Duty segments ─────────────────────────────────────────────── */}
        {grid_segments.map((seg, i) => {
          const ri = ROW_INDEX[seg.status];
          if (ri === undefined) return null;
          const y = GRID_TOP + ri * ROW_H;
          const x1 = hx(seg.start_hour);
          const x2 = hx(seg.end_hour);
          return (
            <rect
              key={i}
              x={x1} y={y + 2}
              width={Math.max(x2 - x1, 0.5)}
              height={ROW_H - 4}
              fill={STATUS_COLOR[seg.status] ?? "#ccc"}
              opacity={0.75}
            />
          );
        })}

        {/* ── Vertical change lines across all rows ─────────────────────── */}
        {grid_segments.map((seg, i) => {
          const x1 = hx(seg.start_hour);
          const x2 = hx(seg.end_hour);
          return (
            <g key={i}>
              <line
                x1={x1} y1={GRID_TOP}
                x2={x1} y2={GRID_BOTTOM}
                stroke="#333" strokeWidth={1.2}
              />
              <line
                x1={x2} y1={GRID_TOP}
                x2={x2} y2={GRID_BOTTOM}
                stroke="#333" strokeWidth={0.8}
              />
            </g>
          );
        })}

        {/* Horizontal status lines connecting segments */}
        {grid_segments.map((seg, i) => {
          const ri = ROW_INDEX[seg.status];
          if (ri === undefined) return null;
          const y = GRID_TOP + ri * ROW_H + ROW_H / 2;
          return (
            <line
              key={i}
              x1={hx(seg.start_hour)} y1={y}
              x2={hx(seg.end_hour)} y2={y}
              stroke="#1e293b" strokeWidth={2}
            />
          );
        })}

        {/* ── Hour totals (right side) ───────────────────────────────────── */}
        {["off", "sleeper", "driving", "on_duty"].map((key, ri) => {
          const val = totals[key as keyof typeof totals] ?? 0;
          const y = GRID_TOP + ri * ROW_H + ROW_H / 2;
          return (
            <g key={ri}>
              <rect
                x={GRID_RIGHT + 4} y={GRID_TOP + ri * ROW_H + 2}
                width={MARGIN_RIGHT - 8} height={ROW_H - 4}
                fill="#f8fafc" stroke="#ccc" strokeWidth={0.5} rx={2}
              />
              <text
                x={GRID_RIGHT + MARGIN_RIGHT / 2 - 2}
                y={y + 1}
                fontSize={9}
                textAnchor="middle"
                dominantBaseline="middle"
                fontWeight="bold"
                fill="#1e293b"
              >
                {val.toFixed(2)}
              </text>
            </g>
          );
        })}
        <text
          x={GRID_RIGHT + MARGIN_RIGHT / 2 - 2}
          y={GRID_TOP - 10}
          fontSize={7}
          textAnchor="middle"
          fill="#555"
        >
          Total
        </text>
        <text
          x={GRID_RIGHT + MARGIN_RIGHT / 2 - 2}
          y={GRID_TOP - 3}
          fontSize={7}
          textAnchor="middle"
          fill="#555"
        >
          Hours
        </text>

        {/* ── Remarks section ───────────────────────────────────────────── */}
        <text x={16} y={REMARKS_TOP + 12} fontSize={10} fontWeight="bold">
          Remarks
        </text>
        <line
          x1={16} y1={REMARKS_TOP + 16}
          x2={SVG_W - 16} y2={REMARKS_TOP + 16}
          stroke="#999" strokeWidth={0.5}
        />
        {remarks.slice(0, 8).map((r, i) => {
          const y = REMARKS_TOP + 28 + i * 14;
          const hh = Math.floor(r.hour);
          const mm = Math.round((r.hour - hh) * 60);
          const time = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
          return (
            <text key={i} x={16} y={y} fontSize={8} fill="#333">
              <tspan fontWeight="bold">{time}</tspan>
              {"  "}
              <tspan fill="#555">{r.status}</tspan>
              {"  "}
              <tspan>{r.location}</tspan>
            </text>
          );
        })}

        {/* ── Legend ───────────────────────────────────────────────────── */}
        {Object.entries(STATUS_COLOR).map(([status, color], i) => {
          const labels: Record<string, string> = {
            off: "Off Duty",
            sleeper: "Sleeper Berth",
            driving: "Driving",
            on_duty: "On Duty (not driving)",
          };
          const x = 16 + i * 185;
          const y = SVG_H - 18;
          return (
            <g key={status}>
              <rect x={x} y={y - 8} width={12} height={8} fill={color} opacity={0.75} rx={1} />
              <text x={x + 16} y={y - 1} fontSize={7} fill="#555">
                {labels[status]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
