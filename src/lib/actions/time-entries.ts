"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { toCents } from "@/lib/utils/currency";

const timeEntrySchema = z.object({
  project_id: z.string().uuid("Select a project"),
  description: z.string().optional(),
  entry_date: z.string().min(1, "Date is required"),
  duration_minutes: z.coerce.number().int().positive("Duration must be positive"),
  hourly_rate: z.string().optional(),
  currency: z.string().length(3).default("USD"),
  status: z.enum(["unbilled", "non_billable"]).default("unbilled"),
});

export async function createTimeEntryAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = timeEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { hourly_rate, currency, ...rest } = parsed.data;
  const hourly_rate_cents = hourly_rate && hourly_rate !== "" ? toCents(parseFloat(hourly_rate)) : null;

  const { error } = await supabase.from("time_entries").insert({
    ...rest,
    user_id: user.id,
    hourly_rate_cents,
    currency,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/time");
}

export async function updateTimeEntryAction(id: string, formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = timeEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const supabase = await createClient();
  const { hourly_rate, currency, ...rest } = parsed.data;
  const hourly_rate_cents = hourly_rate && hourly_rate !== "" ? toCents(parseFloat(hourly_rate)) : null;

  const { error } = await supabase
    .from("time_entries")
    .update({ ...rest, hourly_rate_cents, currency })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/time");
}

export async function deleteTimeEntryAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("time_entries").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/time");
}

export async function markTimeEntriesInvoicedAction(ids: string[], invoiceId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("time_entries")
    .update({ status: "invoiced", invoice_id: invoiceId })
    .in("id", ids);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/time");
}
