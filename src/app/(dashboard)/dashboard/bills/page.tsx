import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { markBillPaidAction, deleteBillAction } from "@/lib/actions/bills";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/currency";
import { Plus, CheckCircle, Trash2, Pencil } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bills & Expenses" };

export default async function BillsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("bills")
    .select("id, description, vendor, bill_date, due_date, amount_cents, currency, status, expense_categories(name)")
    .is("deleted_at", null)
    .order("bill_date", { ascending: false });

  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("description", `%${q}%`);

  const { data: bills } = await query;

  const totalUnpaid = (bills ?? [])
    .filter((b) => b.status === "unpaid")
    .reduce((s, b) => s + b.amount_cents, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Bills & Expenses</h1>
          {totalUnpaid > 0 && (
            <p className="text-sm text-muted-foreground mt-0.5">
              Unpaid: {formatCurrency(totalUnpaid, (bills ?? []).find((b) => b.status === "unpaid")?.currency ?? "USD")}
            </p>
          )}
        </div>
        <Button asChild>
          <Link href="/dashboard/bills/new">
            <Plus className="h-4 w-4 mr-1" />
            Add Expense
          </Link>
        </Button>
      </div>

      <form className="flex gap-2 flex-wrap" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search description…"
          className="border rounded px-3 py-1.5 text-sm w-56 bg-background"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          className="border rounded px-3 py-1.5 text-sm bg-background"
        >
          <option value="">All statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
        </select>
        <Button type="submit" variant="outline" size="sm">Filter</Button>
        {(status || q) && (
          <Link href="/dashboard/bills" className="text-sm underline text-muted-foreground self-center">
            Clear
          </Link>
        )}
      </form>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills && bills.length > 0 ? (
              bills.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell className="font-medium max-w-xs truncate">{bill.description}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {/* @ts-expect-error join */}
                    {bill.expense_categories?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{bill.vendor ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                    {new Date(bill.bill_date).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={bill.status === "paid" ? "default" : "outline"}
                      className="capitalize"
                    >
                      {bill.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(bill.amount_cents, bill.currency)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 justify-end">
                      <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                        <Link href={`/dashboard/bills/${bill.id}/edit`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      {bill.status === "unpaid" && (
                        <form action={markBillPaidAction.bind(null, bill.id)}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-green-600 hover:text-green-700"
                            type="submit"
                            title="Mark paid"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                          </Button>
                        </form>
                      )}
                      <form action={deleteBillAction.bind(null, bill.id)}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          type="submit"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No bills or expenses yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
