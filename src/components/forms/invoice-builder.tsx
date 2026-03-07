"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { SUPPORTED_CURRENCIES, formatCurrency, fromCents, toCents } from "@/lib/utils/currency";
import { createInvoiceAction, updateInvoiceAction } from "@/lib/actions/invoices";
import { toast } from "sonner";
import { Plus, Trash2, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Invoice, InvoiceLineItem, Client, Project, TimeEntry } from "@/types/database.types";

const lineItemSchema = z.object({
  description: z.string().min(1, "Description required"),
  quantity: z.coerce.number().positive("Must be > 0"),
  unit_price: z.string().min(1, "Price required"),
});

const schema = z.object({
  client_id: z.string().uuid("Select a client"),
  project_id: z.string().optional(),
  invoice_number: z.string().min(1, "Required"),
  issue_date: z.string().min(1, "Required"),
  due_date: z.string().optional(),
  currency: z.string().length(3),
  notes: z.string().optional(),
  line_items: z.array(lineItemSchema).min(1, "Add at least one item"),
});

type FormValues = z.infer<typeof schema>;

interface InvoiceBuilderProps {
  invoice?: Invoice & { invoice_line_items?: InvoiceLineItem[] };
  clients: Pick<Client, "id" | "name" | "currency">[];
  projects?: Pick<Project, "id" | "name" | "client_id">[];
}

export default function InvoiceBuilder({ invoice, clients, projects = [] }: InvoiceBuilderProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [selectedClientId, setSelectedClientId] = useState(invoice?.client_id ?? "");
  const [unbilledEntries, setUnbilledEntries] = useState<TimeEntry[]>([]);
  const [selectedEntryIds, setSelectedEntryIds] = useState<string[]>([]);
  const [importOpen, setImportOpen] = useState(false);

  const clientProjects = projects.filter((p) => p.client_id === selectedClientId);

  const defaultItems = invoice?.invoice_line_items?.map((li) => ({
    description: li.description,
    quantity: li.quantity,
    unit_price: String(fromCents(li.unit_price_cents)),
  })) ?? [{ description: "", quantity: 1, unit_price: "" }];

  const form = useForm<FormValues, unknown, FormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      client_id: invoice?.client_id ?? "",
      project_id: invoice?.project_id ?? "",
      invoice_number: invoice?.invoice_number ?? generateInvoiceNumber(),
      issue_date: invoice?.issue_date ?? new Date().toISOString().split("T")[0],
      due_date: invoice?.due_date ?? "",
      currency: invoice?.currency ?? "USD",
      notes: invoice?.notes ?? "",
      line_items: defaultItems,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "line_items",
  });

  const watchItems = form.watch("line_items");
  const watchCurrency = form.watch("currency");

  const subtotal = watchItems.reduce((s, li) => {
    const qty = Number(li.quantity) || 0;
    const price = parseFloat(li.unit_price) || 0;
    return s + toCents(qty * price);
  }, 0);

  // Load unbilled time entries when client changes
  useEffect(() => {
    if (!selectedClientId) return;
    const supabase = createClient();
    supabase
      .from("time_entries")
      .select("*")
      .eq("status", "unbilled")
      .returns<TimeEntry[]>()
      .then(({ data }) => setUnbilledEntries(data ?? []));
  }, [selectedClientId]);

  function handleClientChange(clientId: string) {
    setSelectedClientId(clientId);
    const client = clients.find((c) => c.id === clientId);
    if (client) form.setValue("currency", client.currency);
    form.setValue("project_id", "");
  }

  function handleImportTime() {
    const entries = unbilledEntries.filter((e) => selectedEntryIds.includes(e.id));
    entries.forEach((e) => {
      const hours = e.hours_decimal;
      const rate = e.rate_cents ? fromCents(e.rate_cents) : 0;
      const description = e.description ?? `Time entry ${e.date}`;
      append({
        description: `${description} (${e.date})`,
        quantity: parseFloat(hours.toFixed(2)),
        unit_price: String(rate),
      });
    });
    setImportOpen(false);
    setSelectedEntryIds([]);
  }

  async function handleSubmit(values: FormValues) {
    const fd = new FormData();
    fd.append("client_id", values.client_id);
    if (values.project_id) fd.append("project_id", values.project_id);
    fd.append("invoice_number", values.invoice_number);
    fd.append("issue_date", values.issue_date);
    if (values.due_date) fd.append("due_date", values.due_date);
    fd.append("currency", values.currency);
    if (values.notes) fd.append("notes", values.notes);
    fd.append("line_items", JSON.stringify(values.line_items));
    if (selectedEntryIds.length) fd.append("time_entry_ids", JSON.stringify(selectedEntryIds));

    startTransition(async () => {
      const result = invoice
        ? await updateInvoiceAction(invoice.id, fd)
        : await createInvoiceAction(fd);

      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(invoice ? "Invoice updated" : "Invoice created");
        const newId = (result as { id?: string })?.id ?? invoice?.id;
        router.push(`/dashboard/invoices/${newId}`);
        router.refresh();
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8 max-w-3xl">
        {/* Header fields */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="client_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client</FormLabel>
                <Select
                  onValueChange={(v) => { if (v != null) { field.onChange(v); handleClientChange(v); } }}
                  defaultValue={field.value ?? ""}
                >
                  <FormControl><SelectTrigger><SelectValue placeholder="Select client">{(v) => clients.find((c) => c.id === v)?.name ?? "Select client"}</SelectValue></SelectTrigger></FormControl>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="project_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project (optional)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? ""}>
                  <FormControl><SelectTrigger><SelectValue placeholder="— none —">{(v) => clientProjects.find((p) => p.id === v)?.name ?? "— none —"}</SelectValue></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="">— none —</SelectItem>
                    {clientProjects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="invoice_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice Number</FormLabel>
                <FormControl><Input {...field} /></FormControl>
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
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.code} — {c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="issue_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Issue Date</FormLabel>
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
                <FormLabel>Due Date</FormLabel>
                <FormControl><Input type="date" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Line items */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-medium">Line Items</h2>
            <div className="flex gap-2">
              {unbilledEntries.length > 0 && (
                <Dialog open={importOpen} onOpenChange={setImportOpen}>
                  <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>
                      <Clock className="h-4 w-4 mr-1" />
                      Import Time
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Import Unbilled Time</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {unbilledEntries.map((e) => (
                        <label key={e.id} className="flex items-start gap-3 p-3 border rounded cursor-pointer hover:bg-muted">
                          <Checkbox
                            checked={selectedEntryIds.includes(e.id)}
                            onCheckedChange={(checked) => {
                              setSelectedEntryIds((prev) =>
                                checked ? [...prev, e.id] : prev.filter((x) => x !== e.id)
                              );
                            }}
                          />
                          <div className="text-sm">
                            <p className="font-medium">{e.description ?? "No description"}</p>
                            <p className="text-muted-foreground">
                              {e.date} · {e.hours_decimal.toFixed(1)}h
                              {e.rate_cents ? ` · ${formatCurrency(e.rate_cents, e.rate_currency)}/hr` : ""}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                    <Button
                      type="button"
                      onClick={handleImportTime}
                      disabled={selectedEntryIds.length === 0}
                    >
                      Import {selectedEntryIds.length > 0 ? `(${selectedEntryIds.length})` : ""}
                    </Button>
                  </DialogContent>
                </Dialog>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ description: "", quantity: 1, unit_price: "" })}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Item
              </Button>
            </div>
          </div>

          <div className="rounded-md border">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-xs text-muted-foreground border-b">
              <span className="col-span-6">Description</span>
              <span className="col-span-2 text-right">Qty</span>
              <span className="col-span-2 text-right">Unit Price</span>
              <span className="col-span-1 text-right">Amount</span>
              <span className="col-span-1" />
            </div>
            {fields.map((field, idx) => {
              const qty = Number(form.watch(`line_items.${idx}.quantity`)) || 0;
              const price = parseFloat(form.watch(`line_items.${idx}.unit_price`)) || 0;
              const amount = toCents(qty * price);
              return (
                <div key={field.id} className="grid grid-cols-12 gap-2 px-3 py-2 border-b last:border-b-0 items-center">
                  <div className="col-span-6">
                    <FormField
                      control={form.control}
                      name={`line_items.${idx}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input placeholder="Description" className="h-8 text-sm" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name={`line_items.${idx}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              className="h-8 text-sm text-right"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name={`line_items.${idx}.unit_price`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              className="h-8 text-sm text-right"
                              placeholder="0.00"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-1 text-right text-sm font-medium">
                    {formatCurrency(amount, watchCurrency)}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground"
                      onClick={() => remove(idx)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div className="flex justify-end mt-4">
            <div className="w-56 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal, watchCurrency)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-base">
                <span>Total</span>
                <span>{formatCurrency(subtotal, watchCurrency)}</span>
              </div>
            </div>
          </div>
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes / Payment Terms</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder="Payment due within 30 days…" {...field} />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex gap-3">
          <Button type="submit">
            {invoice ? "Save Invoice" : "Create Invoice"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}

function generateInvoiceNumber(): string {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(Math.random() * 900) + 100;
  return `INV-${y}${m}-${rand}`;
}
