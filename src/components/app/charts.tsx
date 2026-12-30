"use client";

import { useLocale } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function ScoreTrend({ data, label }: { data: { date: string; score: number }[]; label: string }) {
  const rtl = useLocale() === "ar";
  return (
    <figure>
      <div className="h-56 w-full" dir="ltr" aria-hidden>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 224 }}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="date" reversed={rtl} stroke="var(--muted-foreground)" fontSize={12} />
            <YAxis domain={[0, 100]} orientation={rtl ? "right" : "left"} stroke="var(--muted-foreground)" fontSize={12} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }} />
            <Area dataKey="score" name={label} stroke="var(--primary)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} fill="var(--accent)" fillOpacity={0.25} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{label} : {data.map((d) => `${d.date} ${d.score}`).join(", ")}</figcaption>
    </figure>
  );
}
