"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import TimeEntryForm from "@/components/forms/time-entry-form";
import { createTimeEntryAction } from "@/lib/actions/time-entries";
import type { Project } from "@/types/database.types";
import { toast } from "sonner";

function NewTimeEntryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultProjectId = searchParams.get("project_id") ?? undefined;
  const [projects, setProjects] = useState<Pick<Project, "id" | "name" | "hourly_rate_cents" | "rate_currency">[]>([]);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("projects")
      .select("id, name, hourly_rate_cents, rate_currency")
      .eq("status", "active")
      .is("deleted_at", null)
      .order("name")
      .then(({ data }) => setProjects(data ?? []));
  }, []);

  async function handleSubmit(values: Record<string, string>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
    startTransition(async () => {
      const result = await createTimeEntryAction(fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Time logged");
        router.push("/dashboard/time");
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Log Time</h1>
      <TimeEntryForm projects={projects} defaultProjectId={defaultProjectId} onSubmit={handleSubmit} />
    </div>
  );
}

export default function NewTimeEntryPage() {
  return (
    <Suspense>
      <NewTimeEntryInner />
    </Suspense>
  );
}
