"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import ProjectForm from "@/components/forms/project-form";
import { updateProjectAction } from "@/lib/actions/projects";
import type { Project, Client } from "@/types/database.types";
import { toast } from "sonner";

export default function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [clients, setClients] = useState<Pick<Client, "id" | "name" | "currency">[]>([]);
  const [loading, setLoading] = useState(true);
  const [, startTransition] = useTransition();

  useEffect(() => {
    params.then(async ({ id }) => {
      const supabase = createClient();
      const [{ data: p }, { data: c }] = await Promise.all([
        supabase.from("projects").select("*").eq("id", id).returns<Project[]>().single(),
        supabase.from("clients").select("id, name, currency").is("deleted_at", null).order("name"),
      ]);
      if (!p) {
        router.replace("/dashboard/projects");
      } else {
        setProject(p);
        setClients(c ?? []);
      }
      setLoading(false);
    });
  }, [params, router]);

  if (loading) return <div className="text-muted-foreground text-sm">Loading…</div>;
  if (!project) return null;

  async function handleSubmit(values: Record<string, string>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
    startTransition(async () => {
      const result = await updateProjectAction(project!.id, fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Project updated");
        router.push(`/dashboard/projects/${project!.id}`);
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit Project</h1>
      <ProjectForm project={project} clients={clients} onSubmit={handleSubmit} />
    </div>
  );
}
