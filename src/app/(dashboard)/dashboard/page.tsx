import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/currency";
import Link from "next/link";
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
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Active Clients</p>
            <p className="text-3xl font-semibold mt-1">{clientCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Active Projects</p>
            <p className="text-3xl font-semibold mt-1">{projectCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2">
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Outstanding AR</p>
            <p className="text-3xl font-semibold mt-1">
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
          <h2 className="font-medium text-lg">Recent Invoices</h2>
          <Link href="/dashboard/invoices" className="text-sm text-muted-foreground hover:underline">
            View all →
          </Link>
        </div>
        <div className="rounded-md border divide-y">
          {recentInvoices && recentInvoices.length > 0 ? (
            recentInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <Link href={`/dashboard/invoices/${inv.id}`} className="font-medium hover:underline">
                    {inv.invoice_number}
                  </Link>
                  <span className="text-muted-foreground ml-2">
                    {/* @ts-expect-error supabase join */}
                    {inv.clients?.name}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="capitalize text-muted-foreground">{inv.status}</span>
                  <span className="font-medium">{formatCurrency(inv.total_cents, inv.currency)}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-muted-foreground text-sm">
              No invoices yet.{" "}
              <Link href="/dashboard/invoices/new" className="underline">Create your first invoice →</Link>
            </div>
          )}
        </div>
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
            className="rounded-md border px-4 py-3 text-sm font-medium text-center hover:bg-muted transition-colors"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
