"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import BillForm from "@/components/forms/bill-form";
import { createBillAction } from "@/lib/actions/bills";
import type { ExpenseCategory } from "@/types/database.types";
import { toast } from "sonner";

export default function NewBillPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Pick<ExpenseCategory, "id" | "name">[]>([]);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    supabase.from("expense_categories").select("id, name").order("name")
      .then(({ data: cats }) => {
        setCategories(cats ?? []);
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
      <h1 className="text-2xl font-bold tracking-tight">Add Expense</h1>
      <BillForm categories={categories} onSubmit={handleSubmit} />
    </div>
  );
}
