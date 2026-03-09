import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { archiveProjectAction } from "@/lib/actions/projects";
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
import { Pencil, Archive, Plus } from "lucide-react";
import type { Metadata } from "next";
import type { Project, Client } from "@/types/database.types";

type ProjectWithClient = Project & { clients: Pick<Client, "id" | "name"> | null };

export const metadata: Metadata = { title: "Project" };

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("*, clients(id, name)")
    .eq("id", id)
    .returns<ProjectWithClient[]>()
    .single();

  if (!project) notFound();

  const [{ data: timeEntries }, { data: invoices }] = await Promise.all([
    supabase
      .from("time_entries")
      .select("id, description, hours_decimal, status, rate_cents, rate_currency, date")
      .eq("project_id", id)
      .order("date", { ascending: false })
      .limit(10),
    supabase
      .from("invoices")
      .select("id, invoice_number, status, total_cents, currency, issue_date")
      .eq("project_id", id)
      .order("issue_date", { ascending: false })
      .limit(5),
  ]);

  const totalHours = (timeEntries ?? []).reduce((s, e) => s + e.hours_decimal, 0);
  const isArchived = !!project.deleted_at;

  const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    draft: "secondary",
    sent: "outline",
    paid: "default",
    overdue: "destructive",
    void: "secondary",
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
            {isArchived && <Badge variant="secondary">Archived</Badge>}
            <Badge variant="outline" className="capitalize">{project.status.replace("_", " ")}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Client: <Link href={`/dashboard/clients/${project.clients?.id}`} className="hover:underline">{project.clients?.name ?? "—"}</Link>
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" render={<Link href={`/dashboard/projects/${id}/edit`} />}>
              <Pencil className="h-4 w-4 mr-1" />
              Edit
          </Button>
          {!isArchived && (
            <form action={async () => { "use server"; await archiveProjectAction(id); }}>
              <Button variant="outline" size="sm" type="submit">
                <Archive className="h-4 w-4 mr-1" />
                Archive
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Hourly Rate</p>
            <p className="text-2xl font-bold mt-1">
              {project.hourly_rate_cents
                ? formatCurrency(project.hourly_rate_cents, project.rate_currency)
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-4 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Budget</p>
            <p className="text-2xl font-bold mt-1">
              {project.budget_cents
                ? formatCurrency(project.budget_cents, project.rate_currency)
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-chart-2 rounded-l-xl" />
          <CardContent className="pt-6">
            <p className="text-xs text-primary/70 uppercase tracking-wide font-semibold">Logged Time</p>
            <p className="text-2xl font-bold mt-1">
              {totalHours.toFixed(1)}h
            </p>
          </CardContent>
        </Card>
      </div>

      {project.description && (
        <Card>
          <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
          <CardContent className="text-sm whitespace-pre-wrap">{project.description}</CardContent>
        </Card>
      )}

      {/* Recent time entries */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Time Entries</h2>
          <Button size="sm" render={<Link href={`/dashboard/time/new?project_id=${id}`} />}>
              <Plus className="h-4 w-4 mr-1" />
              Log Time
          </Button>
        </div>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {timeEntries && timeEntries.length > 0 ? (
                timeEntries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(e.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{e.description ?? "—"}</TableCell>
                    <TableCell>
                      {e.hours_decimal.toFixed(1)}h
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{e.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                    No time entries yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Invoices */}
      {invoices && invoices.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Invoices</h2>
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
                {invoices.map((inv) => (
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
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
