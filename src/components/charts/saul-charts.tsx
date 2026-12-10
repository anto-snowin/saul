"use client";

import React, { useSyncExternalStore } from "react";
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
import { formatINR } from "@/lib/utils";

const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

const CHART_COLORS = ["#10b981", "#a3e635", "#38bdf8", "#f59e0b", "#a855f7"];

export function PortfolioAllocationChart({
  data,
}: {
  data: Array<{ name: string; value: number }>;
}) {
  const isClient = useIsClient();
  if (!isClient) return <div className="h-64 rounded-xl bg-slate-900/50 animate-pulse" />;

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-slate-500">
        No active allocations to chart yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={56}
            outerRadius={86}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={CHART_COLORS[idx % CHART_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "#0c1320",
              borderColor: "#1e293b",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(val) => formatINR(Number(val ?? 0))}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BudgetUtilizationBarChart({
  data,
}: {
  data: Array<{ category: string; allocated: number; spent: number }>;
}) {
  const isClient = useIsClient();
  if (!isClient) return <div className="h-64 rounded-xl bg-slate-900/50 animate-pulse" />;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="category"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            axisLine={{ stroke: "#334155" }}
          />
          <YAxis
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            axisLine={{ stroke: "#334155" }}
            tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0c1320",
              borderColor: "#1e293b",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(val) => formatINR(Number(val ?? 0))}
          />
          <Bar dataKey="allocated" name="Approved Limit" fill="#1e293b" radius={[6, 6, 0, 0]} />
          <Bar dataKey="spent" name="Disbursed" fill="#10b981" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function VaultCapitalTimelineChart({
  data,
}: {
  data: Array<{ label: string; deposited: number; locked: number; disbursed: number }>;
}) {
  const isClient = useIsClient();
  if (!isClient) return <div className="h-64 rounded-xl bg-slate-900/50 animate-pulse" />;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id="saulEmerald" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="saulSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            tickFormatter={(v) => `₹${Math.round(Number(v) / 100000)}L`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0c1320",
              borderColor: "#1e293b",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(val) => formatINR(Number(val ?? 0))}
          />
          <Area
            type="monotone"
            dataKey="deposited"
            name="Deposited"
            stroke="#10b981"
            fill="url(#saulEmerald)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="locked"
            name="Milestone Locked"
            stroke="#38bdf8"
            fill="url(#saulSky)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

