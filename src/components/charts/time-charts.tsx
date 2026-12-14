"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatNumber } from "@/lib/format";

export type ChartSeries = { key: string; label: string; color: string };
export type ChartPoint = { year: number } & Record<string, number | undefined>;

// Cores do tema escuro (globals.css): texto terciário, linha e a superfície do cartão.
const AXIS = { fontSize: 12, fill: "#85888e" };
const GRID = "#2a2c30";
const AXIS_LINE = "#45474b";
const SURFACE = "#1f2125";
const INK = "#dbdee3";

function millions(value: number, digits = 1): string {
  return formatNumber(value / 1_000_000, digits);
}

type TooltipProps = {
  active?: boolean;
  label?: number | string;
  payload?: { dataKey?: string | number; value?: number }[];
  series: ChartSeries[];
  showTotal?: boolean;
};

function ChartTooltip({ active, label, payload, series, showTotal }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const rows = series
    .map((item) => ({ ...item, value: payload.find((entry) => entry.dataKey === item.key)?.value }))
    .filter((row): row is ChartSeries & { value: number } => typeof row.value === "number");
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-sm shadow-pop">
      <p className="font-semibold text-ink">{label}</p>
      <ul className="mt-1 flex flex-col gap-0.5">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center gap-2 text-ink-2">
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: row.color }} />
            {row.label}
            <span className="ml-auto pl-4 font-medium text-ink">{millions(row.value, 2)} mi</span>
          </li>
        ))}
        {showTotal && rows.length > 1 ? (
          <li className="mt-1 flex border-t border-line pt-1 text-ink-2">
            Total<span className="ml-auto pl-4 font-medium text-ink">{millions(total, 2)} mi</span>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

/**
 * Linhas ao longo do tempo, em milhões. O eixo X é numérico: anos sem dado
 * ocupam o espaço que lhes cabe, em vez de serem espremidos lado a lado.
 */
export function TrendChart({ data, series }: { data: ChartPoint[]; series: ChartSeries[] }) {
  const years = data.map((point) => point.year);
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="year"
            type="number"
            domain={[Math.min(...years), Math.max(...years)]}
            ticks={years}
            tick={AXIS}
            tickLine={false}
            axisLine={{ stroke: AXIS_LINE }}
            padding={{ left: 12, right: 12 }}
          />
          <YAxis
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            width={36}
            domain={[0, "auto"]}
            tickFormatter={(value: number) => millions(value, 0)}
          />
          <Tooltip
            cursor={{ stroke: "#85888e", strokeDasharray: "3 3" }}
            content={<ChartTooltip series={series} />}
            isAnimationActive={false}
          />
          {series.map((item) => (
            <Line
              key={item.key}
              dataKey={item.key}
              name={item.label}
              type="linear"
              stroke={item.color}
              strokeWidth={2}
              dot={{ r: 4, fill: item.color, stroke: SURFACE, strokeWidth: 2 }}
              activeDot={{ r: 6, stroke: SURFACE, strokeWidth: 2 }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras empilhadas por ano, em milhões, com o total escrito no topo. */
export function StackedBars({ data, series }: { data: ChartPoint[]; series: ChartSeries[] }) {
  const withTotal = data.map((point) => ({
    ...point,
    __total: series.reduce((sum, item) => sum + (point[item.key] ?? 0), 0),
  }));
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={withTotal} margin={{ top: 24, right: 8, bottom: 0, left: 0 }} barCategoryGap="28%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="year" tick={AXIS} tickLine={false} axisLine={{ stroke: AXIS_LINE }} />
          <YAxis
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            width={36}
            tickFormatter={(value: number) => millions(value, 0)}
          />
          <Tooltip
            cursor={{ fill: "#282a2f" }}
            content={<ChartTooltip series={series} showTotal />}
            isAnimationActive={false}
          />
          {series.map((item, index) => {
            const top = index === series.length - 1;
            return (
              <Bar
                key={item.key}
                dataKey={item.key}
                name={item.label}
                stackId="total"
                fill={item.color}
                stroke={SURFACE}
                strokeWidth={2}
                radius={top ? [4, 4, 0, 0] : 0}
                maxBarSize={72}
                isAnimationActive={false}
              >
                {top ? (
                  <LabelList
                    dataKey="__total"
                    position="top"
                    offset={8}
                    fill={INK}
                    fontSize={12}
                    fontWeight={600}
                    formatter={(value: unknown) => (typeof value === "number" ? millions(value) : "")}
                  />
                ) : null}
              </Bar>
            );
          })}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
