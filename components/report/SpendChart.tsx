"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr, inrCompact } from "@/lib/format";

export type ChartRow = { label: string; month: string } & Record<string, number | string>;
type Series = { key: string; label: string; color: string };

const SURFACE = "#14181d";
const MUTED = "#9aa3ad";

/** Stacked monthly net spend by card. A table view sits next to it for screen readers. */
export function SpendChart({ rows, series }: { rows: ChartRow[]; series: Series[] }) {
  return (
    <div role="img" aria-label="Bar chart of monthly net spend by card. The same data is in the table below.">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#262c34" />
          <XAxis dataKey="label" tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={inrCompact} tick={{ fill: MUTED, fontSize: 12 }} axisLine={false} tickLine={false} width={60} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{ background: SURFACE, border: "1px solid #262c34", borderRadius: 8, color: "#e6e8eb" }}
            labelStyle={{ color: "#e6e8eb" }}
            itemStyle={{ color: "#e6e8eb" }}
            formatter={(v) => inr(Number(v))}
          />
          {series.length > 1 && <Legend wrapperStyle={{ color: MUTED, fontSize: 12 }} />}
          {series.map((s, i) => (
            <Bar
              key={s.key} dataKey={s.key} name={s.label} stackId="spend" fill={s.color}
              stroke={SURFACE} strokeWidth={2} maxBarSize={48}
              radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
