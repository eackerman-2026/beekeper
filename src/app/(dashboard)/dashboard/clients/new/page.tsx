import { createClientAction } from "@/lib/actions/clients";
import { ClientForm } from "@/components/forms/client-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Client" };

export default function NewClientPage() {
  async function handleCreate(data: Parameters<typeof createClientAction>[0]) {
    "use server";
    const fd = new FormData();
    Object.entries(data as Record<string, string>).forEach(([k, v]) => fd.set(k, v ?? ""));
    return createClientAction(fd);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold mb-6">New Client</h1>
      <Card>
        <CardHeader>
          <CardTitle>Client details</CardTitle>
        </CardHeader>
        <CardContent>
          <ClientForm onSubmit={handleCreate} />
        </CardContent>
      </Card>
    </div>
  );
}
