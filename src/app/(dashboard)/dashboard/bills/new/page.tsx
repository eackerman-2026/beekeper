"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import BillForm from "@/components/forms/bill-form";
import { createBillAction } from "@/lib/actions/bills";
import type { ExpenseCategory, Project } from "@/types/database.types";
import { toast } from "sonner";

export default function NewBillPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Pick<ExpenseCategory, "id" | "name" | "is_tax_deductible">[]>([]);
  const [projects, setProjects] = useState<Pick<Project, "id" | "name">[]>([]);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("expense_categories").select("id, name, is_tax_deductible").order("name"),
      supabase.from("projects").select("id, name").eq("status", "active").is("deleted_at", null).order("name"),
    ]).then(([{ data: cats }, { data: projs }]) => {
      setCategories(cats ?? []);
      setProjects(projs ?? []);
    });
  }, []);

  async function handleSubmit(values: Record<string, string>) {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
    startTransition(async () => {
      const result = await createBillAction(fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Expense added");
        router.push("/dashboard/bills");
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Add Expense</h1>
      <BillForm categories={categories} projects={projects} onSubmit={handleSubmit} />
    </div>
  );
}
