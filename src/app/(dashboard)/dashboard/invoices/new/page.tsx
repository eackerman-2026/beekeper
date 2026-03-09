import { createClient } from "@/lib/supabase/server";
import InvoiceBuilder from "@/components/forms/invoice-builder";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Invoice" };

export default async function NewInvoicePage() {
  const supabase = await createClient();
  const [{ data: clients }, { data: projects }] = await Promise.all([
    supabase.from("clients").select("id, name, currency").is("deleted_at", null).order("name"),
    supabase
      .from("projects")
      .select("id, name, client_id")
      .is("deleted_at", null)
      .eq("status", "active")
      .order("name"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">New Invoice</h1>
      <InvoiceBuilder clients={clients ?? []} projects={projects ?? []} />
    </div>
  );
}
