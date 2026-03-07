import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, fromCents } from "@/lib/utils/currency";
import type { Invoice, Client, InvoiceLineItem } from "@/types/database.types";

type InvoiceWithDetails = Invoice & {
  clients: Pick<Client, "name" | "email" | "address"> | null;
  invoice_line_items: InvoiceLineItem[];
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, clients(name, email, address), invoice_line_items(*)")
    .eq("id", id)
    .returns<InvoiceWithDetails[]>()
    .single();

  if (!invoice) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const client = invoice.clients ?? {} as Partial<Pick<Client, "name" | "email" | "address">>;
  const lineItems = invoice.invoice_line_items ?? [];

  const sortedItems = lineItems.sort((a, b) => a.sort_order - b.sort_order);

  const rowsHtml = sortedItems
    .map(
      (li) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb">${escHtml(li.description)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right">${li.quantity}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right">${formatCurrency(li.unit_price_cents, invoice.currency)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600">${formatCurrency(li.amount_cents, invoice.currency)}</td>
    </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Invoice ${escHtml(invoice.invoice_number)}</title>
<style>
  body{font-family:system-ui,sans-serif;font-size:14px;color:#111827;margin:0;padding:40px}
  h1{font-size:28px;font-weight:700;margin:0 0 4px}
  .badge{display:inline-block;padding:2px 10px;border-radius:9999px;font-size:12px;font-weight:600;text-transform:capitalize;background:#f3f4f6;border:1px solid #e5e7eb}
  table{width:100%;border-collapse:collapse;margin-top:24px}
  th{padding:8px 12px;background:#f9fafb;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#6b7280;border-bottom:2px solid #e5e7eb}
  th:not(:first-child){text-align:right}
  .totals{margin-top:16px;display:flex;justify-content:flex-end}
  .totals table{width:240px}
  .total-row td{padding:4px 12px}
  .grand-total td{padding:8px 12px;font-weight:700;font-size:16px;border-top:2px solid #111827}
  @media print{body{padding:0}}
</style>
</head>
<body>
<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px">
  <div>
    <h1>Invoice</h1>
    <div class="badge">${escHtml(invoice.status)}</div>
  </div>
  <div style="text-align:right;font-size:13px;color:#4b5563">
    <p style="margin:0;font-size:18px;font-weight:700">${escHtml(invoice.invoice_number)}</p>
    <p style="margin:4px 0 0">Issue date: ${invoice.issue_date}</p>
    ${invoice.due_date ? `<p style="margin:4px 0 0">Due: ${invoice.due_date}</p>` : ""}
  </div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-bottom:32px">
  <div>
    <p style="margin:0 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af">Bill To</p>
    <p style="margin:0;font-weight:600">${escHtml(client.name ?? "")}</p>
    ${client.email ? `<p style="margin:4px 0 0;color:#6b7280">${escHtml(client.email)}</p>` : ""}
    ${client.address ? `<p style="margin:4px 0 0;color:#6b7280;white-space:pre-wrap">${escHtml(client.address)}</p>` : ""}
  </div>
</div>

<table>
  <thead>
    <tr>
      <th>Description</th>
      <th>Qty</th>
      <th>Unit Price</th>
      <th>Amount</th>
    </tr>
  </thead>
  <tbody>${rowsHtml}</tbody>
</table>

<div class="totals">
  <table>
    <tr class="total-row">
      <td style="color:#6b7280">Subtotal</td>
      <td style="text-align:right">${formatCurrency(invoice.subtotal_cents, invoice.currency)}</td>
    </tr>
    ${invoice.tax_amount_cents > 0 ? `<tr class="total-row"><td style="color:#6b7280">Tax</td><td style="text-align:right">${formatCurrency(invoice.tax_amount_cents, invoice.currency)}</td></tr>` : ""}
    <tr class="grand-total">
      <td>Total</td>
      <td style="text-align:right">${formatCurrency(invoice.total_cents, invoice.currency)}</td>
    </tr>
  </table>
</div>

${invoice.notes ? `<div style="margin-top:32px;padding:16px;background:#f9fafb;border-radius:8px;font-size:13px;color:#4b5563;white-space:pre-wrap">${escHtml(invoice.notes)}</div>` : ""}

<script>window.onload=function(){window.print()}</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
