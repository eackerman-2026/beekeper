import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import Link from "next/link";
import { Users, FolderKanban, FileText, Plus } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { count: clientCount },
    { count: projectCount },
    { data: openInvoices },
    { data: recentInvoices },
  ] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("projects").select("id", { count: "exact", head: true }).eq("status", "active").is("deleted_at", null),
    supabase.from("invoices").select("total_cents, currency").in("status", ["sent", "overdue"]),
    supabase
      .from("invoices")
      .select("id, invoice_number, status, total_cents, currency, clients(name)")
      .order("issue_date", { ascending: false })
      .limit(5),
  ]);

  // Sum outstanding by USD equivalent (display primary currency totals)
  const outstanding = (openInvoices ?? []).reduce((s, i) => s + i.total_cents, 0);
  const primaryCurrency = openInvoices?.[0]?.currency ?? "USD";

  return (
    <div className="space-y-8 max-w-4xl">
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-xl" />
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Active Clients</p>
              <Users className="h-4 w-4 text-primary/60" />
            </div>
            <p className="text-3xl font-bold mt-1">{clientCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-4 rounded-l-xl" />
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Active Projects</p>
              <FolderKanban className="h-4 w-4 text-chart-4/60" />
            </div>
            <p className="text-3xl font-bold mt-1">{projectCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-2 rounded-l-xl" />
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Outstanding AR</p>
              <FileText className="h-4 w-4 text-chart-2/60" />
            </div>
            <p className="text-3xl font-bold mt-1">
              {outstanding > 0
                ? formatCurrency(outstanding, primaryCurrency)
                : <span className="text-muted-foreground">—</span>}
            </p>
            {(openInvoices ?? []).length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                across {openInvoices!.length} invoice{openInvoices!.length !== 1 ? "s" : ""}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent invoices */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Recent Invoices</h2>
          <Link href="/dashboard/invoices" className="text-sm text-primary/80 hover:text-primary hover:underline transition-colors">
            View all →
          </Link>
        </div>
        <Card>
          <CardContent className="p-0 divide-y">
          {recentInvoices && recentInvoices.length > 0 ? (
            recentInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-accent/50 transition-colors">
                <div className="flex items-center gap-3">
                  <Link href={`/dashboard/invoices/${inv.id}`} className="font-medium hover:underline">
                    {inv.invoice_number}
                  </Link>
                  <span className="text-muted-foreground">
                    {inv.clients?.name}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={inv.status === "overdue" ? "destructive" : inv.status === "paid" ? "secondary" : "outline"} className="capitalize">
                    {inv.status}
                  </Badge>
                  <span className="font-semibold tabular-nums">{formatCurrency(inv.total_cents, inv.currency)}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-muted-foreground text-sm">
              No invoices yet.{" "}
              <Link href="/dashboard/invoices/new" className="text-primary underline">Create your first invoice →</Link>
            </div>
          )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/dashboard/clients/new", label: "Add Client" },
          { href: "/dashboard/projects/new", label: "New Project" },
          { href: "/dashboard/invoices/new", label: "New Invoice" },
          { href: "/dashboard/time/new", label: "Log Time" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-xl border border-border/80 bg-card px-4 py-3 text-sm font-medium text-center hover:bg-accent hover:border-primary/30 hover:shadow-sm transition-all duration-150 flex items-center justify-center gap-2"
          >
            <Plus className="h-3.5 w-3.5 text-primary/70 group-hover:text-primary transition-colors" />
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
