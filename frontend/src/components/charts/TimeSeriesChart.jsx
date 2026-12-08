import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import VizTooltip from "./VizTooltip"
import {
  AXIS_PROPS,
  BAR_RADIUS_VERTICAL,
  CURSOR_FILL,
  CURSOR_LINE,
  GRID_PROPS,
  MAX_BAR_SIZE,
  formatAxisNumber,
  formatDayLong,
  formatDayShort,
  formatMonth,
  formatWeekOf
} from "./vizChrome"

/**
 * Date-keyed series as stacked bars or areas.
 *
 * `series` is [{ key, label, color }]. `granularity` ("day" | "week") only
 * changes labels — bucketing happens upstream in lib/derive.seriesForRange.
 */
function TimeSeriesChart({
  data,
  series,
  type = "bar",
  stacked = true,
  height = 260,
  granularity = "day",
  valueSuffix
}) {
  const long = data.length > 120
  const tickFormatter = long || granularity === "week" ? formatMonth : formatDayShort
  const labelFormatter = granularity === "week" ? formatWeekOf : formatDayLong
  const stackId = stacked ? "stack" : undefined
  const tooltip = (
    <Tooltip
      content={
        <VizTooltip
          labelFormatter={labelFormatter}
          valueSuffix={valueSuffix}
          showTotal={stacked && series.length > 1}
        />
      }
      cursor={type === "bar" ? CURSOR_FILL : CURSOR_LINE}
      isAnimationActive={false}
    />
  )

  const axes = (
    <>
      <CartesianGrid {...GRID_PROPS} />
      <XAxis
        dataKey="date"
        {...AXIS_PROPS}
        tickFormatter={tickFormatter}
        minTickGap={28}
        interval="preserveStartEnd"
      />
      <YAxis
        {...AXIS_PROPS}
        allowDecimals={false}
        width={36}
        tickFormatter={formatAxisNumber}
      />
      {tooltip}
    </>
  )

  return (
    <div className="chart-frame" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {type === "area" ? (
          <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
            <defs>
              {series.map((entry) => (
                <linearGradient
                  key={entry.key}
                  id={`fill-${entry.key}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={entry.color} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={entry.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {axes}
            {series.map((entry) => (
              <Area
                key={entry.key}
                type="monotone"
                dataKey={entry.key}
                name={entry.label}
                stackId={stackId}
                stroke={entry.color}
                strokeWidth={1.75}
                fill={`url(#fill-${entry.key})`}
                dot={false}
                activeDot={{
                  r: 3.5,
                  fill: entry.color,
                  stroke: "var(--bg-surface)",
                  strokeWidth: 2
                }}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        ) : (
          <BarChart
            data={data}
            margin={{ top: 8, right: 4, bottom: 0, left: -8 }}
            barCategoryGap={data.length > 60 ? 1 : "22%"}
          >
            {axes}
            {series.map((entry, index) => (
              <Bar
                key={entry.key}
                dataKey={entry.key}
                name={entry.label}
                stackId={stackId}
                fill={entry.color}
                // A hairline in the card colour separates stacked segments.
                stroke={stacked && series.length > 1 ? "var(--bg-surface)" : undefined}
                strokeWidth={stacked && series.length > 1 ? 1 : 0}
                maxBarSize={MAX_BAR_SIZE}
                radius={!stacked || index === series.length - 1 ? BAR_RADIUS_VERTICAL : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

export default TimeSeriesChart
