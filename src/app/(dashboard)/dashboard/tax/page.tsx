import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tax Estimates" };

const QUARTERS = [
  { label: "Q1", months: [1, 2, 3], dueLabel: "April 15" },
  { label: "Q2", months: [4, 5, 6], dueLabel: "June 15" },
  { label: "Q3", months: [7, 8, 9], dueLabel: "September 15" },
  { label: "Q4", months: [10, 11, 12], dueLabel: "January 15" },
];

const DEFAULT_TAX_RATE = 0.3; // 30% fallback

export default async function TaxPage() {
  const supabase = await createClient();
  const currentYear = new Date().getFullYear();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("tax_rate")
    .eq("id", user?.id ?? "")
    .single();

  const { data: paidInvoices } = await supabase
    .from("invoices")
    .select("issue_date, total_cents, currency")
    .eq("status", "paid")
    .gte("issue_date", `${currentYear}-01-01`)
    .lte("issue_date", `${currentYear}-12-31`);

  // Fetch deductible category IDs separately to avoid join typing issues
  const { data: deductibleCategories } = await supabase
    .from("expense_categories")
    .select("id")
    .eq("is_tax_deductible", true);

  const deductibleCatIds = new Set((deductibleCategories ?? []).map((c) => c.id));

  const { data: allBills } = await supabase
    .from("bills")
    .select("issue_date, total_cents, currency, category_id")
    .gte("issue_date", `${currentYear}-01-01`)
    .lte("issue_date", `${currentYear}-12-31`)
    .is("deleted_at", null);

  const deductibleBills = (allBills ?? []).filter(
    (b) => b.category_id && deductibleCatIds.has(b.category_id)
  );

  const configuredRate =
    profile?.tax_rate != null ? Number(profile.tax_rate) / 100 : DEFAULT_TAX_RATE;
  const displayRate = (configuredRate * 100).toFixed(0);

  // Build quarterly data
  const quarterData = QUARTERS.map((q) => {
    const revenue = (paidInvoices ?? [])
      .filter((inv) => {
        const month = new Date(inv.issue_date).getMonth() + 1;
        return q.months.includes(month);
      })
      .reduce((s, inv) => s + inv.total_cents, 0);

    const deductions = deductibleBills
      .filter((bill) => {
        const month = new Date(bill.issue_date).getMonth() + 1;
        return q.months.includes(month);
      })
      .reduce((s, bill) => s + bill.total_cents, 0);

    const netIncome = Math.max(0, revenue - deductions);
    const estimatedTax = Math.round(netIncome * configuredRate);

    return {
      ...q,
      revenue,
      deductions,
      netIncome,
      estimatedTax,
    };
  });

  const ytdRevenue = quarterData.reduce((s, q) => s + q.revenue, 0);
  const ytdDeductions = quarterData.reduce((s, q) => s + q.deductions, 0);
  const ytdNet = Math.max(0, ytdRevenue - ytdDeductions);
  const ytdTax = Math.round(ytdNet * configuredRate);

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tax Estimates</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Estimated quarterly tax obligations based on paid invoices and deductible expenses in {currentYear}.
          Uses a {displayRate}% effective rate — adjust in{" "}
          <a href="/dashboard/settings" className="underline underline-offset-2">
            Settings
          </a>
          . Consult a tax professional for exact figures.
        </p>
      </div>

      {/* YTD Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-4 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">YTD Revenue</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(ytdRevenue, "USD")}</p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-2 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">YTD Deductions</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(ytdDeductions, "USD")}</p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Net Income</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(ytdNet, "USD")}</p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden border-primary/50">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-1 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Est. Tax Owed</p>
            <p className="text-xl font-bold mt-1 text-primary">{formatCurrency(ytdTax, "USD")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Quarterly breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Quarterly Breakdown — {currentYear}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quarter</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Deductions</TableHead>
                  <TableHead className="text-right">Net Income</TableHead>
                  <TableHead className="text-right">Est. Tax</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quarterData.map((q) => (
                  <TableRow key={q.label}>
                    <TableCell className="font-medium">{q.label}</TableCell>
                    <TableCell className="text-muted-foreground">{q.dueLabel}</TableCell>
                    <TableCell className="text-right">{formatCurrency(q.revenue, "USD")}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      ({formatCurrency(q.deductions, "USD")})
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(q.netIncome, "USD")}</TableCell>
                    <TableCell className="text-right font-semibold text-primary">
                      {formatCurrency(q.estimatedTax, "USD")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        * All amounts shown in USD equivalents. Multi-currency invoices/bills are summed at face value — exchange rate conversion not applied.
        Mark expense categories as tax-deductible in Bills &amp; Expenses to include them in deductions.
      </p>
    </div>
  );
}
