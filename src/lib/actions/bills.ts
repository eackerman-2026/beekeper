"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { toCents } from "@/lib/utils/currency";

const billSchema = z.object({
  category_id: z.string().uuid("Select a category"),
  description: z.string().min(1, "Description required"),
  vendor_name: z.string().optional(),
  issue_date: z.string().min(1, "Date required"),
  due_date: z.string().optional().or(z.literal("")),
  amount: z.string().min(1, "Amount required"),
  currency: z.string().length(3).default("USD"),
});

export async function createBillAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = billSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { amount, ...rest } = parsed.data;
  const total_cents = toCents(parseFloat(amount));

  const { error } = await supabase.from("bills").insert({
    ...rest,
    user_id: user.id,
    total_cents,
    vendor_name: rest.vendor_name || "",
    due_date: rest.due_date || null,
    status: "unpaid",
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/bills");
}

export async function updateBillAction(id: string, formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = billSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { amount, ...rest } = parsed.data;
  const total_cents = toCents(parseFloat(amount));

  const { error } = await supabase
    .from("bills")
    .update({
      ...rest,
      total_cents,
      vendor_name: rest.vendor_name || "",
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
    .select("total_cents, currency")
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
    amount_cents: bill.total_cents,
    currency: bill.currency,
    payment_date: new Date().toISOString().split("T")[0],
    method: "manual",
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
