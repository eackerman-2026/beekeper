import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ProfitLossChart from "@/components/reports/profit-loss-chart";
import ArAgingTable from "@/components/reports/ar-aging-table";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reports" };

function getMonthRange(monthsBack: number) {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - monthsBack);
  start.setDate(1);
  return {
    start: start.toISOString().split("T")[0],
    end: end.toISOString().split("T")[0],
  };
}

export default async function ReportsPage() {
  const supabase = await createClient();
  const { start, end } = getMonthRange(11); // last 12 months

  const [
    { data: invoices },
    { data: bills },
    { data: openInvoices },
  ] = await Promise.all([
    supabase
      .from("invoices")
      .select("issue_date, total_cents, currency, status")
      .gte("issue_date", start)
      .lte("issue_date", end)
      .in("status", ["paid"]),
    supabase
      .from("bills")
      .select("issue_date, total_cents, currency")
      .gte("issue_date", start)
      .lte("issue_date", end)
      .is("deleted_at", null),
    supabase
      .from("invoices")
      .select("id, invoice_number, total_cents, currency, due_date, issue_date, status, clients(name)")
      .in("status", ["sent", "overdue"])
      .order("due_date", { ascending: true }),
  ]);

  // Build monthly P&L data (USD only simplified)
  const monthlyData: Record<string, { month: string; revenue: number; expenses: number }> = {};

  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("default", { month: "short", year: "2-digit" });
    monthlyData[key] = { month: label, revenue: 0, expenses: 0 };
  }

  (invoices ?? []).forEach((inv) => {
    const key = inv.issue_date.substring(0, 7);
    if (monthlyData[key]) {
      monthlyData[key].revenue += inv.total_cents;
    }
  });

  (bills ?? []).forEach((bill) => {
    const key = bill.issue_date.substring(0, 7);
    if (monthlyData[key]) {
      monthlyData[key].expenses += bill.total_cents;
    }
  });

  const chartData = Object.values(monthlyData);

  const totalRevenue = chartData.reduce((s, d) => s + d.revenue, 0);
  const totalExpenses = chartData.reduce((s, d) => s + d.expenses, 0);
  const netProfit = totalRevenue - totalExpenses;

  // AR aging buckets (days overdue)
  const today = new Date();
  const agingBuckets = {
    current: [] as typeof openInvoices,
    "1-30": [] as typeof openInvoices,
    "31-60": [] as typeof openInvoices,
    "60+": [] as typeof openInvoices,
  };

  (openInvoices ?? []).forEach((inv) => {
    if (!inv.due_date) {
      agingBuckets.current!.push(inv);
      return;
    }
    const daysOverdue = Math.floor(
      (today.getTime() - new Date(inv.due_date).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysOverdue <= 0) agingBuckets.current!.push(inv);
    else if (daysOverdue <= 30) agingBuckets["1-30"]!.push(inv);
    else if (daysOverdue <= 60) agingBuckets["31-60"]!.push(inv);
    else agingBuckets["60+"]!.push(inv);
  });

  return (
    <div className="space-y-8 max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight">Reports</h1>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-4 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Revenue (12 mo)</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(totalRevenue, "USD")}</p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-2 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Expenses (12 mo)</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(totalExpenses, "USD")}</p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Net Profit (12 mo)</p>
            <p className={`text-2xl font-bold mt-1 ${netProfit < 0 ? "text-destructive" : ""}`}>
              {formatCurrency(netProfit, "USD")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* P&L Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Profit & Loss — Last 12 Months</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfitLossChart data={chartData} />
        </CardContent>
      </Card>

      {/* AR Aging */}
      <Card>
        <CardHeader>
          <CardTitle>AR Aging — Outstanding Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          <ArAgingTable buckets={agingBuckets} />
        </CardContent>
      </Card>
    </div>
  );
}
