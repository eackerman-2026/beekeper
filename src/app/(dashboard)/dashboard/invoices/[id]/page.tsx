import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  sendInvoiceAction,
  markInvoicePaidAction,
  voidInvoiceAction,
} from "@/lib/actions/invoices";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils/currency";
import { Pencil, FileDown } from "lucide-react";
import type { Metadata } from "next";
import type { Invoice, Client, InvoiceLineItem } from "@/types/database.types";

type InvoiceWithDetails = Invoice & {
  clients: Pick<Client, "id" | "name" | "email" | "address"> | null;
  invoice_line_items: InvoiceLineItem[];
};

export const metadata: Metadata = { title: "Invoice" };

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "secondary",
  sent: "outline",
  paid: "default",
  overdue: "destructive",
  void: "secondary",
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, clients(id, name, email, address), invoice_line_items(*)")
    .eq("id", id)
    .returns<InvoiceWithDetails[]>()
    .single();

  if (!invoice) notFound();

  const canEdit = invoice.status === "draft";
  const canSend = invoice.status === "draft";
  const canMarkPaid = invoice.status === "sent" || invoice.status === "overdue";
  const canVoid = invoice.status !== "void" && invoice.status !== "paid";

  const client = invoice.clients;
  const lineItems = invoice.invoice_line_items ?? [];

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{invoice.invoice_number}</h1>
            <Badge variant={statusVariant[invoice.status] ?? "outline"} className="capitalize">
              {invoice.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {client?.name ?? "Unknown client"}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {canEdit && (
            <Button variant="outline" size="sm" render={<Link href={`/dashboard/invoices/${id}/edit`} />}>
                <Pencil className="h-4 w-4 mr-1" />
                Edit
            </Button>
          )}
          <Button variant="outline" size="sm" render={<a href={`/dashboard/invoices/${id}/pdf`} target="_blank" rel="noopener noreferrer" />}>
              <FileDown className="h-4 w-4 mr-1" />
              PDF
          </Button>
          {canSend && (
            <form action={async () => { "use server"; await sendInvoiceAction(id); }}>
              <Button size="sm" type="submit">Mark as Sent</Button>
            </form>
          )}
          {canMarkPaid && (
            <form action={async () => { "use server"; await markInvoicePaidAction(id); }}>
              <Button size="sm" type="submit" className="bg-green-600 hover:bg-green-700">
                Mark Paid
              </Button>
            </form>
          )}
          {canVoid && (
            <form action={async () => { "use server"; await voidInvoiceAction(id); }}>
              <Button size="sm" variant="destructive" type="submit">Void</Button>
            </form>
          )}
        </div>
      </div>

      {/* Dates */}
      <Card>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pt-6">
        <div>
          <p className="text-primary/70 font-medium text-xs uppercase tracking-wide mb-1">Issue Date</p>
          <p className="font-semibold">{new Date(invoice.issue_date).toLocaleDateString()}</p>
        </div>
        {invoice.due_date && (
          <div>
            <p className="text-primary/70 font-medium text-xs uppercase tracking-wide mb-1">Due Date</p>
            <p className="font-semibold">{new Date(invoice.due_date).toLocaleDateString()}</p>
          </div>
        )}
        <div>
          <p className="text-primary/70 font-medium text-xs uppercase tracking-wide mb-1">Currency</p>
          <p className="font-semibold">{invoice.currency}</p>
        </div>
        </CardContent>
      </Card>

      {/* Bill to */}
      {client && (
        <Card>
          <CardHeader><CardTitle className="text-base">Bill To</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-0.5">
            <p className="font-medium">{client.name}</p>
            {client.email && <p className="text-muted-foreground">{client.email}</p>}
            {client.address && <p className="text-muted-foreground whitespace-pre-wrap">{client.address}</p>}
          </CardContent>
        </Card>
      )}

      {/* Line items */}
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Unit Price</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineItems
              .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
              .map((li: { id: string; description: string; quantity: number; unit_price_cents: number; amount_cents: number }) => (
                <TableRow key={li.id}>
                  <TableCell>{li.description}</TableCell>
                  <TableCell className="text-right">{li.quantity}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(li.unit_price_cents, invoice.currency)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(li.amount_cents, invoice.currency)}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {/* Totals */}
      <div className="flex justify-end">
        <div className="w-64 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-primary/70 font-medium">Subtotal</span>
            <span>{formatCurrency(invoice.subtotal_cents, invoice.currency)}</span>
          </div>
          {invoice.tax_amount_cents > 0 && (
            <div className="flex justify-between">
              <span className="text-primary/70 font-medium">Tax</span>
              <span>{formatCurrency(invoice.tax_amount_cents, invoice.currency)}</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between font-semibold text-base">
            <span>Total</span>
            <span>{formatCurrency(invoice.total_cents, invoice.currency)}</span>
          </div>
        </div>
      </div>

      {invoice.notes && (
        <Card>
          <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
          <CardContent className="text-sm whitespace-pre-wrap">{invoice.notes}</CardContent>
        </Card>
      )}
    </div>
  );
}
