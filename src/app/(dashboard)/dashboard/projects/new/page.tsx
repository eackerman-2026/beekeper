"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import ProjectForm from "@/components/forms/project-form";
import { createProjectAction } from "@/lib/actions/projects";
import type { Client } from "@/types/database.types";
import { toast } from "sonner";

function NewProjectInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultClientId = searchParams.get("client_id") ?? undefined;
  const [clients, setClients] = useState<Pick<Client, "id" | "name" | "currency">[]>([]);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("clients")
      .select("id, name, currency")
      .is("deleted_at", null)
      .order("name")
      .then(({ data }) => setClients(data ?? []));
  }, []);

  async function handleSubmit(values: Record<string, string>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
    startTransition(async () => {
      const result = await createProjectAction(fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Project created");
        router.push("/dashboard/projects");
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">New Project</h1>
      <ProjectForm clients={clients} defaultClientId={defaultClientId} onSubmit={handleSubmit} />
    </div>
  );
}

export default function NewProjectPage() {
  return (
    <Suspense>
      <NewProjectInner />
    </Suspense>
  );
}
