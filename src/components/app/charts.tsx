"use client";

import { useLocale } from "next-intl";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tooltip = {
  contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14, padding: "8px 12px", fontSize: 12, color: "var(--foreground)" },
  itemStyle: { color: "var(--foreground)" },
};

export function ScoreTrend({ data, label }: { data: { date: string; score: number }[]; label: string }) {
  const rtl = useLocale() === "ar";
  return (
    <figure>
      <div className="h-72 w-full" dir="ltr" aria-hidden>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 288 }}>
          <AreaChart accessibilityLayer={false} data={data} margin={{ top: 8, right: rtl ? -16 : 8, bottom: 0, left: rtl ? 8 : -16 }}>
            <defs>
              <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" reversed={rtl} axisLine={false} tickLine={false} tickMargin={8} tick={{ fill: "var(--muted-foreground)" }} fontSize={12} minTickGap={24} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} orientation={rtl ? "right" : "left"} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)" }} fontSize={12} />
            <Tooltip {...tooltip} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} />
            <Area type="monotone" dataKey="score" name={label} stroke="var(--chart-1)" strokeWidth={2.5} dot={data.length < 3 ? { r: 4, fill: "var(--chart-1)" } : false} activeDot={{ r: 4 }} fill="url(#trend)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{label} : {data.map((d) => `${d.date} ${d.score}`).join(", ")}</figcaption>
    </figure>
  );
}

/** Anneau de répartition ; la légende chiffrée qui l'accompagne porte l'information. */
export function Donut({ data, total, caption }: { data: { label: string; count: number }[]; total: number; caption: string }) {
  const slices = data.map((d, i) => ({ ...d, color: `var(--chart-${i + 1})` })).filter((d) => d.count);
  return (
    <div className="relative mx-auto size-44" dir="ltr" aria-hidden>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 176, height: 176 }}>
        <PieChart accessibilityLayer={false}>
          <Pie rootTabIndex={-1} data={slices} dataKey="count" nameKey="label" innerRadius={60} outerRadius={86} startAngle={90} endAngle={-270} paddingAngle={slices.length > 1 ? 2 : 0} cornerRadius={4} stroke="none">
            {slices.map((d) => <Cell key={d.label} fill={d.color} />)}
          </Pie>
          <Tooltip {...tooltip} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
        <p className="text-lg font-semibold">{total}</p>
        <p className="text-xs text-muted-foreground">{caption}</p>
      </div>
    </div>
  );
}
