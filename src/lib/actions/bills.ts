"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { toCents } from "@/lib/utils/currency";

const billSchema = z.object({
  category_id: z.string().uuid("Select a category"),
  description: z.string().min(1, "Description required"),
  vendor: z.string().optional(),
  bill_date: z.string().min(1, "Date required"),
  due_date: z.string().optional().or(z.literal("")),
  amount: z.string().min(1, "Amount required"),
  currency: z.string().length(3).default("USD"),
  notes: z.string().optional(),
  project_id: z.string().uuid().optional().or(z.literal("")),
});

export async function createBillAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = billSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { amount, ...rest } = parsed.data;
  const amount_cents = toCents(parseFloat(amount));

  const { error } = await supabase.from("bills").insert({
    ...rest,
    user_id: user.id,
    amount_cents,
    project_id: rest.project_id || null,
    due_date: rest.due_date || null,
    status: "unpaid",
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/bills");
}

export async function updateBillAction(id: string, formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = billSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.errors[0].message };

  const supabase = await createClient();
  const { amount, ...rest } = parsed.data;
  const amount_cents = toCents(parseFloat(amount));

  const { error } = await supabase
    .from("bills")
    .update({
      ...rest,
      amount_cents,
      project_id: rest.project_id || null,
      due_date: rest.due_date || null,
    })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/bills");
  revalidatePath(`/dashboard/bills/${id}`);
}

export async function markBillPaidAction(id: string) {
  const supabase = await createClient();
  const { data: bill } = await supabase
    .from("bills")
    .select("amount_cents, currency")
    .eq("id", id)
    .single();

  if (!bill) return { error: "Bill not found" };

  const { error } = await supabase
    .from("bills")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { error: error.message };

  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from("payments").insert({
    user_id: user!.id,
    bill_id: id,
    amount_cents: bill.amount_cents,
    currency: bill.currency,
    payment_date: new Date().toISOString().split("T")[0],
    payment_method: "manual",
  });

  revalidatePath("/dashboard/bills");
  revalidatePath(`/dashboard/bills/${id}`);
}

export async function deleteBillAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("bills")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/bills");
}
