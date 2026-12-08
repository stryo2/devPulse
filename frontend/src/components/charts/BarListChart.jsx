import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import VizTooltip from "./VizTooltip"
import {
  AXIS_PROPS,
  BAR_RADIUS_HORIZONTAL,
  BAR_RADIUS_VERTICAL,
  CURSOR_FILL,
  GRID_PROPS,
  MAX_BAR_SIZE,
  formatAxisNumber
} from "./vizChrome"

/**
 * Categorical bars. `data` is [{ label, value, color? }].
 * `orientation="horizontal"` suits long labels (repos, tags); vertical suits
 * short ordered categories (difficulty, rating buckets, weekdays).
 */
function BarListChart({
  data,
  orientation = "vertical",
  color = "var(--accent)",
  valueName = "Count",
  valueSuffix,
  height = 240,
  labelWidth = 120
}) {
  const horizontal = orientation === "horizontal"

  return (
    <div className="chart-frame" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout={horizontal ? "vertical" : "horizontal"}
          margin={{ top: 4, right: horizontal ? 16 : 4, bottom: 0, left: horizontal ? 0 : -8 }}
          barCategoryGap={horizontal ? "28%" : "22%"}
        >
          <CartesianGrid {...GRID_PROPS} vertical={horizontal} horizontal={!horizontal} />

          {horizontal ? (
            <>
              <XAxis type="number" {...AXIS_PROPS} allowDecimals={false} tickFormatter={formatAxisNumber} />
              <YAxis
                type="category"
                dataKey="label"
                {...AXIS_PROPS}
                tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                width={labelWidth}
                interval={0}
              />
            </>
          ) : (
            <>
              <XAxis dataKey="label" {...AXIS_PROPS} interval={data.length > 10 ? "preserveStartEnd" : 0} minTickGap={4} />
              <YAxis {...AXIS_PROPS} allowDecimals={false} width={36} tickFormatter={formatAxisNumber} />
            </>
          )}

          <Tooltip
            content={<VizTooltip valueSuffix={valueSuffix} />}
            cursor={CURSOR_FILL}
            isAnimationActive={false}
          />

          <Bar
            dataKey="value"
            name={valueName}
            fill={color}
            maxBarSize={MAX_BAR_SIZE}
            radius={horizontal ? BAR_RADIUS_HORIZONTAL : BAR_RADIUS_VERTICAL}
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell key={entry.label} fill={entry.color ?? color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default BarListChart
