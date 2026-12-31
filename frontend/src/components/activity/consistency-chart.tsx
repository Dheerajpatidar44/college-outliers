"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  HelpCircle,
  Loader2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { ActivityPointDto, ActivityRange } from "@/types/auth";
import { useApp } from "@/components/providers/app-provider";

const RANGE_OPTIONS: { value: ActivityRange; label: string; subtitle: string; avgUnit: string }[] = [
  { value: "weekly", label: "Weekly (7 Days)", subtitle: "XP earned each day over the last 7 days", avgUnit: "/ day" },
  { value: "monthly", label: "Monthly (30 Days)", subtitle: "Daily learning momentum over the last 30 days", avgUnit: "/ day" },
  { value: "90d", label: "Last 3 Months", subtitle: "Weekly totals across the past 12 weeks", avgUnit: "/ week" },
  { value: "all", label: "All Time", subtitle: "Monthly progress across your learning journey", avgUnit: "/ month" },
];

interface TooltipPayloadEntry {
  payload?: ActivityPointDto;
}

function CustomChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const point = payload[0].payload;

  return (
    <div className="min-w-[175px] rounded-xl border border-white/10 bg-[#05192D] px-3.5 py-3 text-white shadow-xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
        {point.date_label || point.day}
      </p>
      <p className="mt-1 font-headline text-[19px] font-bold leading-tight text-[#03EF62] tabular-nums">
        {point.points > 0 ? `+${point.points.toLocaleString()}` : "0"}{" "}
        <span className="text-[12px] font-semibold text-[#CBD5E1]">XP</span>
      </p>
      <div className="mt-2 flex items-center gap-3 border-t border-white/10 pt-2 text-[11.5px] font-medium text-[#CBD5E1]">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <BookOpen className="h-3 w-3 text-[#03EF62]" />
          {point.lessons ?? 0} {(point.lessons ?? 0) === 1 ? "lesson" : "lessons"}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <HelpCircle className="h-3 w-3 text-indigo-300" />
          {point.quizzes ?? 0} {(point.quizzes ?? 0) === 1 ? "quiz" : "quizzes"}
        </span>
      </div>
    </div>
  );
}

export function ConsistencyChart({
  data,
  range,
  onRangeChange,
  fetching,
  periodPoints,
  activeDays,
  totalDays,
  bestLabel,
  bestPoints,
  avgPoints,
}: {
  data: ActivityPointDto[];
  range: ActivityRange;
  onRangeChange: (next: ActivityRange) => void;
  fetching: boolean;
  periodPoints: number;
  activeDays: number;
  totalDays: number;
  bestLabel: string;
  bestPoints: number;
  avgPoints: number;
}) {
  const { user } = useApp();
  const darkMode = user.darkMode;
  const [chartType, setChartType] = useState<"bar" | "area">("bar");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const meta = useMemo(
    () => RANGE_OPTIONS.find((r) => r.value === range) ?? RANGE_OPTIONS[0],
    [range]
  );

  const xInterval = range === "monthly" ? 4 : range === "90d" ? 1 : 0;
  const gridColor = darkMode ? "rgba(148, 163, 184, 0.14)" : "#E8EEF4";
  const axisTextColor = darkMode ? "#94A3B8" : "#64748B";
  const primaryBarColor = darkMode ? "#1E3A5F" : "#05192D";
  const emptyBarColor = darkMode ? "rgba(51, 65, 85, 0.45)" : "#E2E8F0";

  const yMax = useMemo(() => {
    const peak = Math.max(...data.map((d) => d.points), 0);
    if (peak <= 0) return 100;
    const step = peak >= 500 ? 100 : peak >= 100 ? 50 : 20;
    return Math.ceil((peak * 1.15) / step) * step;
  }, [data]);

  const stats = [
    {
      label: "Period Total",
      value: `${periodPoints.toLocaleString()} XP`,
      icon: Sparkles,
      accent: "text-[#059669] dark:text-[#03EF62]",
    },
    {
      label: range === "all" ? "Best Month" : range === "90d" ? "Best Week" : "Best Day",
      value: bestPoints > 0 ? `${bestLabel} · ${bestPoints.toLocaleString()} XP` : "—",
      icon: TrendingUp,
      accent: "text-[#584BC6] dark:text-indigo-300",
    },
    {
      label: "Average",
      value: `${avgPoints.toLocaleString()} XP ${meta.avgUnit}`,
      icon: Activity,
      accent: "text-[#05192D] dark:text-slate-200",
    },
    {
      label: "Active Days",
      value: `${activeDays} / ${totalDays}`,
      icon: CalendarDays,
      accent: "text-[#EA580C] dark:text-amber-400",
    },
  ];

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
      {/* Header + Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
              Learning Consistency
            </h2>
            {fetching && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#059669] dark:text-[#03EF62]" />
            )}
          </div>
          <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-slate-400">
            {meta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Chart Type Toggle */}
          <div className="inline-flex rounded-[7px] border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              aria-label="Bar chart"
              title="Bar chart"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[5px] transition cursor-pointer ${
                chartType === "bar"
                  ? "bg-white text-[#05192D] shadow-sm dark:bg-slate-700 dark:text-[#03EF62]"
                  : "text-[#64748B] hover:text-[#05192D] dark:hover:text-white"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setChartType("area")}
              aria-label="Area chart"
              title="Area chart"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[5px] transition cursor-pointer ${
                chartType === "area"
                  ? "bg-white text-[#05192D] shadow-sm dark:bg-slate-700 dark:text-[#03EF62]"
                  : "text-[#64748B] hover:text-[#05192D] dark:hover:text-white"
              }`}
            >
              <TrendingUp className="h-4 w-4" />
            </button>
          </div>

          {/* Range Filter Dropdown */}
          <select
            aria-label="Select activity timeframe"
            value={range}
            onChange={(e) => onRangeChange(e.target.value as ActivityRange)}
            className="h-9 rounded-[7px] border border-[#CBD5E1] bg-white px-3 text-[12.5px] font-semibold text-[#05192D] outline-none transition hover:border-[#94A3B8] focus:border-[#05192D] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#03EF62] cursor-pointer"
          >
            {RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Mini Insights */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-lg border border-[#EDF2F7] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                  {stat.label}
                </span>
                <Icon className={`h-3.5 w-3.5 shrink-0 ${stat.accent}`} />
              </div>
              <p className="mt-1 truncate font-headline text-[15px] font-bold text-[#05192D] tabular-nums dark:text-white">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Chart Area */}
      <div
        className={`relative mt-4 h-[220px] w-full transition-opacity duration-200 sm:mt-5 sm:h-[260px] ${
          fetching ? "opacity-55" : "opacity-100"
        }`}
      >
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "bar" ? (
            <BarChart
              data={data}
              margin={{ top: 12, right: 8, left: -16, bottom: 0 }}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke={gridColor}
              />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                interval={xInterval}
                tick={{ fill: axisTextColor, fontSize: 11.5, fontWeight: 600 }}
                dy={8}
              />
              <YAxis
                domain={[0, yMax]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 500 }}
                width={48}
              />
              <Tooltip
                cursor={{
                  fill: darkMode
                    ? "rgba(3, 239, 98, 0.08)"
                    : "rgba(5, 25, 45, 0.04)",
                  radius: 8,
                }}
                content={<CustomChartTooltip />}
              />
              <Bar
                dataKey="points"
                radius={[7, 7, 2, 2]}
                maxBarSize={range === "monthly" ? 18 : 44}
                animationDuration={550}
                onMouseEnter={(_, idx) => setHoveredIndex(idx)}
              >
                {data.map((entry, idx) => {
                  const isHovered = hoveredIndex === idx;
                  const dim = hoveredIndex !== null && !isHovered;
                  const fill = isHovered
                    ? "#03EF62"
                    : entry.points > 0
                      ? primaryBarColor
                      : emptyBarColor;
                  return (
                    <Cell
                      key={`cell-${idx}`}
                      fill={fill}
                      fillOpacity={dim ? 0.45 : 1}
                      style={{ transition: "fill 160ms ease, fill-opacity 160ms ease" }}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          ) : (
            <AreaChart
              data={data}
              margin={{ top: 12, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="coActivityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#03EF62" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#03EF62" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke={gridColor}
              />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                interval={xInterval}
                tick={{ fill: axisTextColor, fontSize: 11.5, fontWeight: 600 }}
                dy={8}
              />
              <YAxis
                domain={[0, yMax]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 500 }}
                width={48}
              />
              <Tooltip
                cursor={{ stroke: "#03EF62", strokeWidth: 1.5, strokeDasharray: "4 4" }}
                content={<CustomChartTooltip />}
              />
              <Area
                type="monotone"
                dataKey="points"
                stroke="#059669"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#coActivityFill)"
                animationDuration={600}
                dot={{ r: range === "monthly" ? 0 : 3.5, fill: "#05192D", strokeWidth: 0 }}
                activeDot={{
                  r: 6,
                  fill: "#03EF62",
                  stroke: "#05192D",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Subtle zero-period hint */}
      {periodPoints === 0 && !fetching && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-[12.5px] text-[#64748B] dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
          <span>No XP earned in this period yet. Complete a lesson or quiz to light up your chart!</span>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 font-bold text-[#05192D] hover:underline dark:text-[#03EF62]"
          >
            Start a lesson
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </section>
  );
}
