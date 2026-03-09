import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { archiveClientAction, restoreClientAction } from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/currency";
import type { Client } from "@/types/database.types";
import { Pencil, Archive, RotateCcw, Plus } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Client" };

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "secondary",
  sent: "outline",
  paid: "default",
  overdue: "destructive",
  void: "secondary",
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .returns<Client[]>()
    .single();

  if (!client) notFound();

  const [{ data: projects }, { data: invoices }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, status, hourly_rate_cents, rate_currency")
      .eq("client_id", id)
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("invoices")
      .select("id, invoice_number, status, total_cents, currency, issue_date, due_date")
      .eq("client_id", id)
      .order("issue_date", { ascending: false })
      .limit(10),
  ]);

  const isArchived = !!client.deleted_at;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{client.name}</h1>
            {isArchived && <Badge variant="secondary">Archived</Badge>}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {client.email ?? ""} {client.phone ? `· ${client.phone}` : ""}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" render={<Link href={`/dashboard/clients/${id}/edit`} />}>
              <Pencil className="h-4 w-4 mr-1" />
              Edit
          </Button>
          {isArchived ? (
            <form action={async () => { "use server"; await restoreClientAction(id); }}>
              <Button variant="outline" size="sm" type="submit">
                <RotateCcw className="h-4 w-4 mr-1" />
                Restore
              </Button>
            </form>
          ) : (
            <form action={async () => { "use server"; await archiveClientAction(id); }}>
              <Button variant="outline" size="sm" type="submit">
                <Archive className="h-4 w-4 mr-1" />
                Archive
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Info card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-primary/70 font-medium text-xs uppercase tracking-wide mb-1">Currency</p>
            <p className="font-semibold">{client.currency}</p>
          </div>
          {client.address && (
            <div className="col-span-2">
              <p className="text-primary/70 font-medium text-xs uppercase tracking-wide mb-1">Address</p>
              <p className="font-semibold whitespace-pre-wrap">{client.address}</p>
            </div>
          )}
          {client.notes && (
            <div className="col-span-3">
              <p className="text-primary/70 font-medium text-xs uppercase tracking-wide mb-1">Notes</p>
              <p className="font-semibold whitespace-pre-wrap">{client.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Projects */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Projects</h2>
          <Button size="sm" render={<Link href={`/dashboard/projects/new?client_id=${id}`} />}>
              <Plus className="h-4 w-4 mr-1" />
              New Project
          </Button>
        </div>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects && projects.length > 0 ? (
                projects.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link href={`/dashboard/projects/${p.id}`} className="hover:underline font-medium">
                        {p.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{p.status}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.hourly_rate_cents
                        ? `${formatCurrency(p.hourly_rate_cents, p.rate_currency)}/hr`
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                    No projects yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Recent invoices */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Invoices</h2>
          <Button size="sm" variant="outline" render={<Link href={`/dashboard/invoices?client_id=${id}`} />}>View all</Button>
        </div>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Date</TableHead>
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
                      {new Date(inv.issue_date).toLocaleDateString()}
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
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                    No invoices yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
