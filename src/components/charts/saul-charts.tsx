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

const CHART_COLORS = ["#F5F7FA", "#B8C2CC", "#64748B", "#3B5275", "#1E304F"];

export function PortfolioAllocationChart({
  data,
}: {
  data: Array<{ name: string; value: number }>;
}) {
  const isClient = useIsClient();
  if (!isClient) return <div className="h-64 rounded-xl bg-[#17243A]/40 animate-pulse" />;

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-[#64748B]">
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
              backgroundColor: "#0B1426",
              borderColor: "#64748B",
              borderRadius: "12px",
              color: "#F5F7FA",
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
  if (!isClient) return <div className="h-64 rounded-xl bg-[#17243A]/40 animate-pulse" />;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#253652" />
          <XAxis
            dataKey="category"
            tick={{ fill: "#B8C2CC", fontSize: 11 }}
            axisLine={{ stroke: "#64748B" }}
          />
          <YAxis
            tick={{ fill: "#B8C2CC", fontSize: 11 }}
            axisLine={{ stroke: "#64748B" }}
            tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0B1426",
              borderColor: "#64748B",
              borderRadius: "12px",
              color: "#F5F7FA",
              fontSize: "12px",
            }}
            formatter={(val) => formatINR(Number(val ?? 0))}
          />
          <Bar dataKey="allocated" name="Approved Limit" fill="#1E304F" radius={[6, 6, 0, 0]} />
          <Bar dataKey="spent" name="Disbursed" fill="#B8C2CC" radius={[6, 6, 0, 0]} />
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
  if (!isClient) return <div className="h-64 rounded-xl bg-[#17243A]/40 animate-pulse" />;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id="saulPlatinum" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F5F7FA" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#F5F7FA" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="saulSlate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#64748B" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#64748B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#253652" />
          <XAxis dataKey="label" tick={{ fill: "#B8C2CC", fontSize: 11 }} />
          <YAxis
            tick={{ fill: "#B8C2CC", fontSize: 11 }}
            tickFormatter={(v) => `₹${Math.round(Number(v) / 100000)}L`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0B1426",
              borderColor: "#64748B",
              borderRadius: "12px",
              color: "#F5F7FA",
              fontSize: "12px",
            }}
            formatter={(val) => formatINR(Number(val ?? 0))}
          />
          <Area
            type="monotone"
            dataKey="deposited"
            name="Deposited"
            stroke="#F5F7FA"
            fill="url(#saulPlatinum)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="locked"
            name="Milestone Locked"
            stroke="#64748B"
            fill="url(#saulSlate)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
