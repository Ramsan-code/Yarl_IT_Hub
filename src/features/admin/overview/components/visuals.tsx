"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "../../shared/ui";

export function StatCard({
  label,
  value,
  current,
  prior,
  storage,
}: {
  label: string;
  value: number;
  current: number;
  prior: number;
  storage: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const format = (n: number) =>
    storage
      ? `${(n / 1_048_576).toFixed(1)} MB`
      : Math.round(n).toLocaleString();
  useEffect(() => {
    if (reduce) return;
    const animation = animate(0, Math.max(0, value), {
      duration: 0.6,
      onUpdate: (n) => {
        if (ref.current)
          ref.current.textContent = storage
            ? `${(n / 1_048_576).toFixed(1)} MB`
            : Math.round(n).toLocaleString();
      },
    });
    return () => animation.stop();
  }, [reduce, storage, value]);
  const change = prior
    ? `${Math.round(((current - prior) / prior) * 100)}%`
    : current
      ? "New activity"
      : "No change";
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="admin-card p-5"
    >
      <h2 className="text-sm text-[var(--admin-muted)]">{label}</h2>
      <strong className="mt-3 block text-3xl tabular-nums">
        <span ref={ref}>{format(value)}</span>
      </strong>
      <p className="mt-2 text-xs text-[var(--admin-muted)]">
        {change} vs previous period
      </p>
    </motion.article>
  );
}

const colors = ["#2f8b6b", "#da784b", "#547fbd", "#9c70ba", "#b19848"];
export function DashboardChart({
  title,
  data,
  kind,
}: {
  title: string;
  data: { name: string; value: number }[];
  kind: "bar" | "area" | "pie" | "horizontal";
}) {
  const animateChart = !useReducedMotion();
  return (
    <section className="admin-card min-w-0 p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {!data.some((row) => row.value > 0) ? (
        <EmptyState>No activity in this period.</EmptyState>
      ) : (
        <>
          <div className="h-60" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              {kind === "pie" ? (
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={87}
                    isAnimationActive={animateChart}
                  >
                    {data.map((row, i) => (
                      <Cell key={row.name} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              ) : kind === "area" ? (
                <AreaChart data={data}>
                  <CartesianGrid stroke="var(--admin-line)" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Area
                    dataKey="value"
                    stroke={colors[0]}
                    fill={colors[0]}
                    fillOpacity={0.22}
                    isAnimationActive={animateChart}
                  />
                </AreaChart>
              ) : kind === "horizontal" ? (
                <BarChart data={data} layout="vertical">
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" width={110} dataKey="name" />
                  <Tooltip />
                  <Bar
                    dataKey="value"
                    fill={colors[0]}
                    isAnimationActive={animateChart}
                  />
                </BarChart>
              ) : (
                <BarChart data={data}>
                  <CartesianGrid stroke="var(--admin-line)" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="value"
                    fill={colors[0]}
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={animateChart}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
          <details className="mt-2 text-xs">
            <summary>Chart values</summary>
            <ul className="mt-2 space-y-1">
              {data.map((row) => (
                <li key={row.name}>
                  {row.name} · {row.value}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
