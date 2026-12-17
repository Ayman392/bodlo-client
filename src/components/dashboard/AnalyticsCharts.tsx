"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface SimpleBarChartProps {
  title: string;
  data: Array<Record<string, unknown>>;
  xKey: string;
  barKey: string;
  barName?: string;
  barColor?: string;
  emptyText?: string;
  allowDecimals?: boolean;
}

export function AnalyticsBarChartCard({
  title,
  data,
  xKey,
  barKey,
  barName = "Count",
  barColor = "#111827",
  emptyText = "No analytics data yet.",
  allowDecimals = true,
}: SimpleBarChartProps) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      <div className="h-64 w-full">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey={xKey} fontSize={12} />
              <YAxis allowDecimals={allowDecimals} fontSize={12} />
              <Tooltip />
              <Bar
                dataKey={barKey}
                name={barName}
                fill={barColor}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  );
}

interface DualLineChartProps {
  title: string;
  data: Array<Record<string, unknown>>;
  xKey: string;
  primaryKey: string;
  primaryName: string;
  secondaryKey: string;
  secondaryName: string;
  emptyText?: string;
}

export function AnalyticsLineChartCard({
  title,
  data,
  xKey,
  primaryKey,
  primaryName,
  secondaryKey,
  secondaryName,
  emptyText = "No trend data yet.",
}: DualLineChartProps) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      <div className="h-64 w-full">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey={xKey} fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey={primaryKey}
                name={primaryName}
                stroke="#111827"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey={secondaryKey}
                name={secondaryName}
                stroke="#6b7280"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  );
}
