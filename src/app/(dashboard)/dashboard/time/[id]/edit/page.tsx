"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import TimeEntryForm from "@/components/forms/time-entry-form";
import { updateTimeEntryAction } from "@/lib/actions/time-entries";
import type { TimeEntry, Project } from "@/types/database.types";
import { toast } from "sonner";

export default function EditTimeEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [entry, setEntry] = useState<TimeEntry | null>(null);
  const [projects, setProjects] = useState<Pick<Project, "id" | "name" | "hourly_rate_cents" | "rate_currency">[]>([]);
  const [loading, setLoading] = useState(true);
  const [, startTransition] = useTransition();

  useEffect(() => {
    params.then(async ({ id }) => {
      const supabase = createClient();
      const [{ data: e }, { data: p }] = await Promise.all([
        supabase.from("time_entries").select("*").eq("id", id).returns<TimeEntry[]>().single(),
        supabase
          .from("projects")
          .select("id, name, hourly_rate_cents, rate_currency")
          .eq("status", "active")
          .is("deleted_at", null)
          .order("name"),
      ]);
      if (!e) {
        router.replace("/dashboard/time");
      } else {
        setEntry(e);
        setProjects(p ?? []);
      }
      setLoading(false);
    });
  }, [params, router]);

  if (loading) return <div className="text-muted-foreground text-sm">Loading…</div>;
  if (!entry) return null;

  async function handleSubmit(values: Record<string, string>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
    startTransition(async () => {
      const result = await updateTimeEntryAction(entry!.id, fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Time entry updated");
        router.push("/dashboard/time");
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit Time Entry</h1>
      <TimeEntryForm entry={entry} projects={projects} onSubmit={handleSubmit} />
    </div>
  );
}
