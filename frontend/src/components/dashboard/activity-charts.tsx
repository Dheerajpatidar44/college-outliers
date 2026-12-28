"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { WEEKLY_ACTIVITY, SKILL_MASTERY } from "@/data/mock-data";

export function WeeklyXpChart() {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={WEEKLY_ACTIVITY}
          margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
        >
          <defs>
            <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#62D6C8" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#62D6C8" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "var(--foreground)",
              boxShadow: "0 8px 24px rgba(16, 29, 53, 0.08)",
            }}
            formatter={(value) => [`${value} XP`, "Earned"]}
          />
          <Area
            type="monotone"
            dataKey="xp"
            stroke="#00867B"
            strokeWidth={2.5}
            fill="url(#xpGradient)"
            activeDot={{ r: 5, fill: "#101D35", strokeWidth: 2, stroke: "#62D6C8" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillMasteryChart() {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={SKILL_MASTERY}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="var(--border)"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            unit="%"
          />
          <YAxis
            type="category"
            dataKey="skill"
            axisLine={false}
            tickLine={false}
            width={82}
            tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "var(--foreground)",
            }}
            formatter={(value) => [`${value}%`, "Mastery"]}
          />
          <Bar
            dataKey="score"
            fill="#584BC6"
            radius={[0, 6, 6, 0]}
            barSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
