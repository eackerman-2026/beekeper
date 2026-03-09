"use client";

import { notFound } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { ClientForm } from "@/components/forms/client-form";
import { updateClientAction } from "@/lib/actions/clients";
import type { Client } from "@/types/database.types";
import { toast } from "sonner";

export default function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [, startTransition] = useTransition();

  useEffect(() => {
    params.then(async ({ id }) => {
      const supabase = createClient();
      const { data } = await supabase.from("clients").select("*").eq("id", id).returns<Client[]>().single();
      if (!data) {
        router.replace("/dashboard/clients");
      } else {
        setClient(data);
      }
      setLoading(false);
    });
  }, [params, router]);

  if (loading) return <div className="text-muted-foreground text-sm">Loading…</div>;
  if (!client) return null;

  async function handleSubmit(values: Record<string, unknown>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => { if (v != null) fd.append(k, String(v)); });
    startTransition(async () => {
      const result = await updateClientAction(client!.id, fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Client updated");
        router.push(`/dashboard/clients/${client!.id}`);
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit Client</h1>
      <ClientForm client={client} onSubmit={handleSubmit as Parameters<typeof ClientForm>[0]["onSubmit"]} />
    </div>
  );
}
