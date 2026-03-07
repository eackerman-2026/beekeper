"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { toCents } from "@/lib/utils/currency";

const lineItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.coerce.number().positive(),
  unit_price: z.string().min(1),
});

const invoiceSchema = z.object({
  client_id: z.string().uuid("Select a client"),
  project_id: z.string().uuid().optional().or(z.literal("")),
  invoice_number: z.string().min(1, "Invoice number required"),
  issue_date: z.string().min(1),
  due_date: z.string().optional().or(z.literal("")),
  currency: z.string().length(3).default("USD"),
  notes: z.string().optional(),
  // line items encoded as JSON string
  line_items: z.string().min(1, "At least one line item required"),
  // imported time entry IDs encoded as JSON
  time_entry_ids: z.string().optional(),
});

export async function createInvoiceAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = invoiceSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  let lineItems: { description: string; quantity: number; unit_price: string }[];
  try {
    lineItems = JSON.parse(parsed.data.line_items);
  } catch {
    return { error: "Invalid line items" };
  }

  const validatedItems = lineItems.map((li) => {
    const res = lineItemSchema.safeParse(li);
    if (!res.success) throw new Error(res.error.issues[0].message);
    return res.data;
  });

  const subtotal_cents = validatedItems.reduce(
    (s, li) => s + toCents(li.quantity * parseFloat(li.unit_price)),
    0
  );

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .insert({
      user_id: user.id,
      client_id: parsed.data.client_id,
      project_id: parsed.data.project_id || null,
      invoice_number: parsed.data.invoice_number,
      issue_date: parsed.data.issue_date,
      due_date: parsed.data.due_date || parsed.data.issue_date,
      currency: parsed.data.currency,
      notes: parsed.data.notes || null,
      subtotal_cents,
      tax_amount_cents: 0,
      total_cents: subtotal_cents,
      status: "draft",
    })
    .select("id")
    .single();

  if (invoiceError) return { error: invoiceError.message };

  const itemsPayload = validatedItems.map((li, idx) => ({
    invoice_id: invoice.id,
    description: li.description,
    quantity: li.quantity,
    unit_price_cents: toCents(parseFloat(li.unit_price)),
    amount_cents: toCents(li.quantity * parseFloat(li.unit_price)),
    sort_order: idx,
  }));

  const { error: itemsError } = await supabase.from("invoice_line_items").insert(itemsPayload);
  if (itemsError) return { error: itemsError.message };

  // Mark imported time entries as invoiced
  if (parsed.data.time_entry_ids) {
    try {
      const ids: string[] = JSON.parse(parsed.data.time_entry_ids);
      if (ids.length > 0) {
        await supabase
          .from("time_entries")
          .update({ status: "invoiced", invoice_id: invoice.id })
          .in("id", ids);
      }
    } catch {
      // non-fatal
    }
  }

  revalidatePath("/dashboard/invoices");
  return { id: invoice.id };
}

export async function updateInvoiceAction(id: string, formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = invoiceSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();

  let lineItems: { description: string; quantity: number; unit_price: string }[];
  try {
    lineItems = JSON.parse(parsed.data.line_items);
  } catch {
    return { error: "Invalid line items" };
  }

  const validatedItems = lineItems.map((li) => {
    const res = lineItemSchema.safeParse(li);
    if (!res.success) throw new Error(res.error.issues[0].message);
    return res.data;
  });

  const subtotal_cents = validatedItems.reduce(
    (s, li) => s + toCents(li.quantity * parseFloat(li.unit_price)),
    0
  );

  const { error: updateError } = await supabase
    .from("invoices")
    .update({
      client_id: parsed.data.client_id,
      project_id: parsed.data.project_id || null,
      invoice_number: parsed.data.invoice_number,
      issue_date: parsed.data.issue_date,
      due_date: parsed.data.due_date || parsed.data.issue_date,
      currency: parsed.data.currency,
      notes: parsed.data.notes || null,
      subtotal_cents,
      total_cents: subtotal_cents,
    })
    .eq("id", id);

  if (updateError) return { error: updateError.message };

  // Replace line items
  await supabase.from("invoice_line_items").delete().eq("invoice_id", id);

  const itemsPayload = validatedItems.map((li, idx) => ({
    invoice_id: id,
    description: li.description,
    quantity: li.quantity,
    unit_price_cents: toCents(parseFloat(li.unit_price)),
    amount_cents: toCents(li.quantity * parseFloat(li.unit_price)),
    sort_order: idx,
  }));

  const { error: itemsError } = await supabase.from("invoice_line_items").insert(itemsPayload);
  if (itemsError) return { error: itemsError.message };

  revalidatePath("/dashboard/invoices");
  revalidatePath(`/dashboard/invoices/${id}`);
}

export async function sendInvoiceAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("invoices")
    .update({ status: "sent" })
    .eq("id", id)
    .eq("status", "draft");
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/invoices/${id}`);
  revalidatePath("/dashboard/invoices");
}

export async function markInvoicePaidAction(id: string) {
  const supabase = await createClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("total_cents, currency")
    .eq("id", id)
    .single();

  if (!invoice) return { error: "Invoice not found" };

  const { error: updateError } = await supabase
    .from("invoices")
    .update({ status: "paid" })
    .eq("id", id);

  if (updateError) return { error: updateError.message };

  // Record payment
  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from("payments").insert({
    user_id: user!.id,
    invoice_id: id,
    amount_cents: invoice.total_cents,
    currency: invoice.currency,
    payment_date: new Date().toISOString().split("T")[0],
    method: "manual",
  });

  revalidatePath(`/dashboard/invoices/${id}`);
  revalidatePath("/dashboard/invoices");
}

export async function voidInvoiceAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("invoices").update({ status: "void" }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/invoices/${id}`);
  revalidatePath("/dashboard/invoices");
}
