import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import { AXIS_PROPS, CURSOR_LINE, GRID_PROPS } from "./vizChrome"

// Codeforces rank thresholds, drawn as faint bands behind the line.
const BANDS = [
  { from: 0, to: 1200, color: "#8a8a93", name: "Newbie" },
  { from: 1200, to: 1400, color: "#3fb68b", name: "Pupil" },
  { from: 1400, to: 1600, color: "#3fb6b0", name: "Specialist" },
  { from: 1600, to: 1900, color: "#4c8df6", name: "Expert" },
  { from: 1900, to: 2100, color: "#a970ff", name: "Candidate Master" },
  { from: 2100, to: 2400, color: "#f5a524", name: "Master" },
  { from: 2400, to: 5000, color: "#f2696a", name: "Grandmaster+" }
]

const formatDate = (t) =>
  new Date(t).toLocaleDateString(undefined, { month: "short", year: "2-digit" })

function RatingTooltip({ active, payload }) {
  if (!active || !payload?.length) {
    return null
  }

  const point = payload[0].payload

  return (
    <div className="viz-tooltip">
      <div className="viz-tooltip__label">
        {new Date(point.t).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric"
        })}
      </div>
      <div className="viz-tooltip__title">{point.contestName}</div>
      <div className="viz-tooltip__row">
        <span className="viz-tooltip__name">Rating</span>
        <span className="viz-tooltip__value">{point.rating}</span>
      </div>
      <div className="viz-tooltip__row">
        <span className="viz-tooltip__name">Change</span>
        <span
          className="viz-tooltip__value"
          style={{ color: point.delta >= 0 ? "var(--success)" : "var(--danger)" }}
        >
          {point.delta > 0 ? "+" : ""}
          {point.delta}
        </span>
      </div>
      <div className="viz-tooltip__row">
        <span className="viz-tooltip__name">Rank</span>
        <span className="viz-tooltip__value">#{point.rank}</span>
      </div>
    </div>
  )
}

function RatingChart({ data, height = 280 }) {
  const ratings = data.map((point) => point.rating)
  const min = Math.floor((Math.min(...ratings) - 100) / 100) * 100
  const max = Math.ceil((Math.max(...ratings) + 100) / 100) * 100

  return (
    <div className="chart-frame" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -4 }}>
          {BANDS.filter((band) => band.to > min && band.from < max).map((band) => (
            <ReferenceArea
              key={band.name}
              y1={Math.max(band.from, min)}
              y2={Math.min(band.to, max)}
              fill={band.color}
              fillOpacity={0.06}
              stroke="none"
              ifOverflow="hidden"
            />
          ))}
          <CartesianGrid {...GRID_PROPS} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            {...AXIS_PROPS}
            tickFormatter={formatDate}
            minTickGap={40}
          />
          <YAxis {...AXIS_PROPS} domain={[min, max]} width={44} allowDecimals={false} />
          <Tooltip content={<RatingTooltip />} cursor={CURSOR_LINE} isAnimationActive={false} />
          <Line
            type="linear"
            dataKey="rating"
            name="Rating"
            stroke="var(--platform-codeforces)"
            strokeWidth={2}
            dot={{ r: 2.5, fill: "var(--platform-codeforces)", strokeWidth: 0 }}
            activeDot={{ r: 4.5, fill: "var(--platform-codeforces)", stroke: "var(--bg-surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default RatingChart
