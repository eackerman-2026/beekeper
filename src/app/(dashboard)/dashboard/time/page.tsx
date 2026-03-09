import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { deleteTimeEntryAction } from "@/lib/actions/time-entries";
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
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Time Tracking" };

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  unbilled: "outline",
  invoiced: "default",
  "non-billable": "secondary",
};

export default async function TimePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; project_id?: string }>;
}) {
  const { q, project_id } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("time_entries")
    .select("id, description, hours_decimal, status, rate_cents, rate_currency, date, projects(id, name)")
    .order("date", { ascending: false });

  if (q) query = query.ilike("description", `%${q}%`);
  if (project_id) query = query.eq("project_id", project_id);

  const [{ data: entries }, { data: projects }] = await Promise.all([
    query,
    supabase
      .from("projects")
      .select("id, name")
      .eq("status", "active")
      .is("deleted_at", null)
      .order("name"),
  ]);

  const totalHours = (entries ?? []).reduce((s, e) => s + e.hours_decimal, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Time Tracking</h1>
          {entries && entries.length > 0 && (
            <p className="text-sm text-muted-foreground mt-0.5">
              {totalHours.toFixed(1)}h shown
            </p>
          )}
        </div>
        <Button render={<Link href="/dashboard/time/new" />}>
            <Plus className="h-4 w-4 mr-1" />
            Log Time
        </Button>
      </div>

      <form className="flex gap-2 flex-wrap" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search description…"
          className="border rounded px-3 py-1.5 text-sm w-56 bg-background"
        />
        <select
          name="project_id"
          defaultValue={project_id ?? ""}
          className="border rounded px-3 py-1.5 text-sm bg-background"
        >
          <option value="">All projects</option>
          {projects?.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">Filter</Button>
        {(q || project_id) && (
          <Link href="/dashboard/time" className="text-sm self-center underline text-muted-foreground">
            Clear
          </Link>
        )}
      </form>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries && entries.length > 0 ? (
              entries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(e.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-sm">
                    {e.projects ? (
                      <Link href={`/dashboard/projects/${e.projects.id}`} className="hover:underline">
                        {e.projects.name}
                      </Link>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-sm max-w-xs truncate">{e.description ?? "—"}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {e.hours_decimal.toFixed(1)}h
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {e.rate_cents
                      ? `${formatCurrency(e.rate_cents, e.rate_currency)}/hr`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[e.status] ?? "outline"} className="capitalize text-xs">
                      {e.status.replace("-", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" render={<Link href={`/dashboard/time/${e.id}/edit`} />}>
                          <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <form action={async () => { "use server"; await deleteTimeEntryAction(e.id); }}>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" type="submit">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No time entries yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
