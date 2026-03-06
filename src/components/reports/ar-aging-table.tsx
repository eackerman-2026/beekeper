import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";

interface Invoice {
  id: string;
  invoice_number: string;
  total_cents: number;
  currency: string;
  due_date: string | null;
  issue_date: string;
  status: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clients: any;
}

interface ArAgingTableProps {
  buckets: {
    current: Invoice[] | null;
    "1-30": Invoice[] | null;
    "31-60": Invoice[] | null;
    "60+": Invoice[] | null;
  };
}

const BUCKET_LABELS: Record<string, string> = {
  current: "Current (not yet due)",
  "1-30": "1–30 days overdue",
  "31-60": "31–60 days overdue",
  "60+": "60+ days overdue",
};

const BUCKET_BADGE: Record<string, "default" | "outline" | "secondary" | "destructive"> = {
  current: "outline",
  "1-30": "secondary",
  "31-60": "secondary",
  "60+": "destructive",
};

export default function ArAgingTable({ buckets }: ArAgingTableProps) {
  const allEmpty = Object.values(buckets).every((b) => !b || b.length === 0);

  if (allEmpty) {
    return (
      <p className="text-center text-muted-foreground py-6 text-sm">
        No outstanding invoices.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {(Object.entries(buckets) as [string, Invoice[] | null][]).map(([bucket, invoices]) => {
        if (!invoices || invoices.length === 0) return null;
        const total = invoices.reduce((s, i) => s + i.total_cents, 0);
        const primaryCurrency = invoices[0]?.currency ?? "USD";

        return (
          <div key={bucket}>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={BUCKET_BADGE[bucket]}>{BUCKET_LABELS[bucket]}</Badge>
              <span className="text-sm text-muted-foreground">
                {invoices.length} invoice{invoices.length !== 1 ? "s" : ""} · {formatCurrency(total, primaryCurrency)}
              </span>
            </div>
            <div className="rounded-md border divide-y text-sm">
              {invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <Link href={`/dashboard/invoices/${inv.id}`} className="font-medium hover:underline">
                      {inv.invoice_number}
                    </Link>
                    <span className="text-muted-foreground ml-2">{inv.clients?.name ?? ""}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {inv.due_date && (
                      <span className="text-muted-foreground">
                        Due {new Date(inv.due_date).toLocaleDateString()}
                      </span>
                    )}
                    <span className="font-medium">{formatCurrency(inv.total_cents, inv.currency)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
