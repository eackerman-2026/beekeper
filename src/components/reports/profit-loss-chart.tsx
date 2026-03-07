"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { fromCents } from "@/lib/utils/currency";

interface DataPoint {
  month: string;
  revenue: number;
  expenses: number;
}

function formatTick(cents: number) {
  const val = fromCents(Math.abs(cents));
  if (val >= 1000) return `$${(val / 1000).toFixed(0)}k`;
  return `$${val.toFixed(0)}`;
}

export default function ProfitLossChart({ data }: { data: DataPoint[] }) {
  const chartData = data.map((d) => ({
    month: d.month,
    Revenue: parseFloat((d.revenue / 100).toFixed(2)),
    Expenses: parseFloat((d.expenses / 100).toFixed(2)),
    Profit: parseFloat(((d.revenue - d.expenses) / 100).toFixed(2)),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
        <YAxis tickFormatter={(v) => formatTick(v * 100)} tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value) => [`$${(Number(value) || 0).toFixed(2)}`, undefined]}
          labelStyle={{ fontWeight: 600 }}
        />
        <Legend />
        <Bar dataKey="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Expenses" fill="hsl(var(--destructive))" opacity={0.8} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
