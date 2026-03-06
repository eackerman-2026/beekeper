"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUPPORTED_CURRENCIES, fromCents } from "@/lib/utils/currency";
import type { Bill, ExpenseCategory, Project } from "@/types/database.types";

const schema = z.object({
  category_id: z.string().uuid("Select a category"),
  description: z.string().min(1, "Description required"),
  vendor: z.string().optional(),
  bill_date: z.string().min(1, "Date required"),
  due_date: z.string().optional(),
  amount: z.string().min(1, "Amount required"),
  currency: z.string().length(3),
  notes: z.string().optional(),
  project_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface BillFormProps {
  bill?: Bill;
  categories: Pick<ExpenseCategory, "id" | "name" | "is_tax_deductible">[];
  projects: Pick<Project, "id" | "name">[];
  onSubmit: (values: Record<string, string>) => void;
}

export default function BillForm({ bill, categories, projects, onSubmit }: BillFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      category_id: bill?.category_id ?? "",
      description: bill?.description ?? "",
      vendor: bill?.vendor ?? "",
      bill_date: bill?.bill_date ?? new Date().toISOString().split("T")[0],
      due_date: bill?.due_date ?? "",
      amount: bill?.amount_cents ? String(fromCents(bill.amount_cents)) : "",
      currency: bill?.currency ?? "USD",
      notes: bill?.notes ?? "",
      project_id: bill?.project_id ?? "",
    },
  });

  function handleSubmit(values: FormValues) {
    const out: Record<string, string> = {};
    Object.entries(values).forEach(([k, v]) => {
      if (v !== undefined && v !== null) out[k] = String(v);
    });
    onSubmit(out);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Input placeholder="Cloud hosting, Office supplies…" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}{c.is_tax_deductible ? " ✓" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="vendor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vendor (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="AWS, Office Depot…" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" min="0" placeholder="0.00" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Currency</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="bill_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bill Date</FormLabel>
                <FormControl><Input type="date" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="due_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Due Date (optional)</FormLabel>
                <FormControl><Input type="date" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {projects.length > 0 && (
          <FormField
            control={form.control}
            name="project_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Link to Project (optional)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? ""}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder="— none —" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="">— none —</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl><Textarea rows={2} {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-3 pt-2">
          <Button type="submit">{bill ? "Save Changes" : "Add Expense"}</Button>
        </div>
      </form>
    </Form>
  );
}
