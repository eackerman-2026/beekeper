"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateProfileAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const patch: Record<string, string | number | null> = {};

  const fields = [
    "business_name",
    "business_email",
    "business_phone",
    "business_address",
    "invoice_prefix",
    "invoice_payment_terms",
  ] as const;

  for (const f of fields) {
    const v = formData.get(f);
    if (typeof v === "string") patch[f] = v.trim() || null;
  }

  const defaultCurrency = formData.get("default_currency");
  if (typeof defaultCurrency === "string" && defaultCurrency)
    patch["default_currency"] = defaultCurrency;

  const taxRateStr = formData.get("tax_rate");
  if (typeof taxRateStr === "string" && taxRateStr !== "") {
    const taxRate = parseFloat(taxRateStr);
    if (!isNaN(taxRate) && taxRate >= 0 && taxRate <= 100) {
      patch["tax_rate"] = taxRate;
    }
  } else {
    patch["tax_rate"] = null;
  }

  const { error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  return { success: true };
}
