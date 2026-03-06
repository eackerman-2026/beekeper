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

export const metadata: Metadata = { title: "Projects" };

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  completed: "secondary",
  on_hold: "outline",
  cancelled: "destructive",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; archived?: string }>;
}) {
  const { q, archived } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select("id, name, status, hourly_rate_cents, rate_currency, clients(name)")
    .order("name");

  if (archived === "1") {
    query = query.not("deleted_at", "is", null);
  } else {
    query = query.is("deleted_at", null);
  }

  if (q) {
    query = query.ilike("name", `%${q}%`);
  }

  const { data: projects } = await query;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <Button asChild>
          <Link href="/dashboard/projects/new">
            <Plus className="h-4 w-4 mr-1" />
            New Project
          </Link>
        </Button>
      </div>

      <form className="flex gap-2 flex-wrap" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search projects…"
          className="border rounded px-3 py-1.5 text-sm w-56 bg-background"
        />
        <Button type="submit" variant="outline" size="sm">Search</Button>
        {archived === "1" ? (
          <Link href="/dashboard/projects" className="text-sm self-center underline text-muted-foreground">
            Show active
          </Link>
        ) : (
          <Link href="?archived=1" className="text-sm self-center underline text-muted-foreground">
            Show archived
          </Link>
        )}
      </form>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Client</TableHead>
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
                  <TableCell className="text-muted-foreground">
                    {/* @ts-expect-error supabase join type */}
                    {p.clients?.name ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[p.status] ?? "outline"} className="capitalize">
                      {p.status.replace("_", " ")}
                    </Badge>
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
                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                  {archived === "1" ? "No archived projects." : "No projects yet. Create one to get started."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
