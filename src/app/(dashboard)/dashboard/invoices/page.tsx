import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/currency";
import { Plus } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Invoices" };

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "secondary",
  sent: "outline",
  paid: "default",
  overdue: "destructive",
  void: "secondary",
};

const STATUSES = ["draft", "sent", "paid", "overdue", "void"];

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; client_id?: string; q?: string }>;
}) {
  const { status, client_id, q } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("invoices")
    .select("id, invoice_number, status, total_cents, currency, issue_date, due_date, clients(id, name)")
    .order("issue_date", { ascending: false });

  if (status) query = query.eq("status", status);
  if (client_id) query = query.eq("client_id", client_id);
  if (q) query = query.ilike("invoice_number", `%${q}%`);

  const { data: invoices } = await query;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Invoices</h1>
        <Button asChild>
          <Link href="/dashboard/invoices/new">
            <Plus className="h-4 w-4 mr-1" />
            New Invoice
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <form className="flex gap-2 flex-wrap items-center" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search invoice #…"
          className="border rounded px-3 py-1.5 text-sm w-48 bg-background"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          className="border rounded px-3 py-1.5 text-sm bg-background"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">{s}</option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">Filter</Button>
        {(status || q || client_id) && (
          <Link href="/dashboard/invoices" className="text-sm underline text-muted-foreground">
            Clear
          </Link>
        )}
      </form>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Issue Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices && invoices.length > 0 ? (
              invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>
                    <Link href={`/dashboard/invoices/${inv.id}`} className="hover:underline font-medium">
                      {inv.invoice_number}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {/* @ts-expect-error join */}
                    <Link href={`/dashboard/clients/${inv.clients?.id}`} className="hover:underline">
                      {/* @ts-expect-error join */}
                      {inv.clients?.name ?? "—"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(inv.issue_date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {inv.due_date ? new Date(inv.due_date).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[inv.status] ?? "outline"} className="capitalize">
                      {inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(inv.total_cents, inv.currency)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No invoices yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
