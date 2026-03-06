"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import BillForm from "@/components/forms/bill-form";
import { updateBillAction } from "@/lib/actions/bills";
import type { Bill, ExpenseCategory, Project } from "@/types/database.types";
import { toast } from "sonner";

export default function EditBillPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [bill, setBill] = useState<Bill | null>(null);
  const [categories, setCategories] = useState<Pick<ExpenseCategory, "id" | "name" | "is_tax_deductible">[]>([]);
  const [projects, setProjects] = useState<Pick<Project, "id" | "name">[]>([]);
  const [loading, setLoading] = useState(true);
  const [, startTransition] = useTransition();

  useEffect(() => {
    params.then(async ({ id }) => {
      const supabase = createClient();
      const [{ data: b }, { data: cats }, { data: projs }] = await Promise.all([
        supabase.from("bills").select("*").eq("id", id).single(),
        supabase.from("expense_categories").select("id, name, is_tax_deductible").order("name"),
        supabase.from("projects").select("id, name").eq("status", "active").is("deleted_at", null).order("name"),
      ]);
      if (!b) router.replace("/dashboard/bills");
      else setBill(b);
      setCategories(cats ?? []);
      setProjects(projs ?? []);
      setLoading(false);
    });
  }, [params, router]);

  if (loading) return <div className="text-muted-foreground text-sm">Loading…</div>;
  if (!bill) return null;

  async function handleSubmit(values: Record<string, string>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
    startTransition(async () => {
      const result = await updateBillAction(bill!.id, fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Expense updated");
        router.push("/dashboard/bills");
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Edit Expense</h1>
      <BillForm bill={bill} categories={categories} projects={projects} onSubmit={handleSubmit} />
    </div>
  );
}
