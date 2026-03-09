import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import InvoiceBuilder from "@/components/forms/invoice-builder";
import type { Metadata } from "next";
import type { Invoice, InvoiceLineItem } from "@/types/database.types";

type InvoiceWithLineItems = Invoice & { invoice_line_items: InvoiceLineItem[] };

export const metadata: Metadata = { title: "Edit Invoice" };

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: invoice }, { data: clients }, { data: projects }] = await Promise.all([
    supabase
      .from("invoices")
      .select("*, invoice_line_items(*)")
      .eq("id", id)
      .returns<InvoiceWithLineItems[]>()
      .single(),
    supabase.from("clients").select("id, name, currency").is("deleted_at", null).order("name"),
    supabase
      .from("projects")
      .select("id, name, client_id")
      .is("deleted_at", null)
      .order("name"),
  ]);

  if (!invoice || invoice.status !== "draft") notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit Invoice</h1>
      <InvoiceBuilder
        invoice={invoice}
        clients={clients ?? []}
        projects={projects ?? []}
      />
    </div>
  );
}
