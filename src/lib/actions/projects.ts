"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const projectSchema = z.object({
  client_id: z.string().uuid("Invalid client"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  status: z.enum(["active", "completed", "archived"]).default("active"),
  hourly_rate: z.string().optional(),
  rate_currency: z.string().default("USD"),
  budget: z.string().optional(),
});

export async function createProjectAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { error } = await supabase.from("projects").insert({
    user_id: user.id,
    client_id: parsed.data.client_id,
    name: parsed.data.name,
    description: parsed.data.description || null,
    status: parsed.data.status,
    hourly_rate_cents: parsed.data.hourly_rate
      ? Math.round(parseFloat(parsed.data.hourly_rate) * 100)
      : null,
    rate_currency: parsed.data.rate_currency,
    budget_cents: parsed.data.budget
      ? Math.round(parseFloat(parsed.data.budget) * 100)
      : null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/projects");
  redirect("/dashboard/projects");
}

export async function updateProjectAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { error } = await supabase
    .from("projects")
    .update({
      client_id: parsed.data.client_id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      status: parsed.data.status,
      hourly_rate_cents: parsed.data.hourly_rate
        ? Math.round(parseFloat(parsed.data.hourly_rate) * 100)
        : null,
      rate_currency: parsed.data.rate_currency,
      budget_cents: parsed.data.budget
        ? Math.round(parseFloat(parsed.data.budget) * 100)
        : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${id}`);
  redirect(`/dashboard/projects/${id}`);
}

export async function archiveProjectAction(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("projects")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/projects");
  redirect("/dashboard/projects");
}
