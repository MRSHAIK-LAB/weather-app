import React from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { tempValue } from "../utils/units";

export default function HourlyChart({ hourly, unit }) {
  if (!hourly || hourly.length === 0) return null;

  const chartData = hourly.slice(0, 48).map((item) => {
    const [datePart, timePart] = item.time.split("T");
    const shortLabel = `${datePart.slice(5)} ${timePart.slice(0, 5)}`;
    return {
      label: shortLabel,
      temp: tempValue(item.temperature_c, unit),
      precipProb: item.precipitation_probability ?? 0,
      precipMm: item.precipitation_mm ?? 0,
      condition: item.condition,
    };
  });

  return (
    <section className="card full-span" aria-label="48-hour forecast chart">
      <h3 className="card-title">
        <span>48-Hour Hourly Forecast</span>
        <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--text-secondary)" }}>
          Temperature (°{unit}) &amp; Precipitation Probability (%)
        </span>
      </h3>
      <div style={{ width: "100%", height: 290 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="label"
              interval={5}
              tick={{ fontSize: 11, fill: "var(--text-muted)" }}
            />
            <YAxis
              yAxisId="temp"
              tick={{ fontSize: 11, fill: "var(--text-muted)" }}
              unit={`°${unit}`}
            />
            <YAxis
              yAxisId="precip"
              orientation="right"
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: "var(--text-muted)" }}
              unit="%"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--surface-solid)",
                border: "1px solid var(--border-strong)",
                borderRadius: "10px",
                color: "var(--text-primary)",
              }}
            />
            <Legend />
            <Bar
              yAxisId="precip"
              dataKey="precipProb"
              name="Precip Chance (%)"
              fill="#38bdf8"
              opacity={0.45}
              barSize={10}
              radius={[4, 4, 0, 0]}
            />
            <Area
              yAxisId="temp"
              type="monotone"
              dataKey="temp"
              name={`Temp (°${unit})`}
              stroke="#2563eb"
              strokeWidth={2.4}
              fill="url(#tempAreaGrad)"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
