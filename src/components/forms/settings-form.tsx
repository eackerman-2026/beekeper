"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { updateProfileAction } from "@/lib/actions/settings";
import { SUPPORTED_CURRENCIES } from "@/lib/utils/currency";
import {
  Form,
  FormControl,
  FormDescription,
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
import type { Profile } from "@/types/database.types";

const schema = z.object({
  business_name: z.string().max(200).optional(),
  business_email: z.string().email({ message: "Invalid email" }).optional().or(z.literal("")),
  business_phone: z.string().max(50).optional(),
  business_address: z.string().max(500).optional(),
  invoice_prefix: z.string().min(1).max(10).regex(/^[A-Z0-9-]+$/, {
    message: "Only uppercase letters, numbers, hyphens",
  }),
  default_currency: z.string().length(3),
  invoice_payment_terms: z.string().max(200).optional(),
  tax_rate: z
    .string()
    .optional()
    .refine((v) => !v || (!isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100), {
      message: "Must be 0–100",
    }),
});

type FormData = z.infer<typeof schema>;

interface Props {
  profile: Profile;
}

export function SettingsForm({ profile }: Props) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      business_name: profile.business_name ?? "",
      business_email: profile.business_email ?? "",
      business_phone: profile.business_phone ?? "",
      business_address: profile.business_address ?? "",
      invoice_prefix: profile.invoice_prefix ?? "INV",
      default_currency: profile.default_currency ?? "USD",
      invoice_payment_terms: profile.invoice_payment_terms ?? "",
      tax_rate: profile.tax_rate != null ? String(profile.tax_rate) : "",
    },
  });

  function onSubmit(values: FormData) {
    startTransition(async () => {
      const fd = new FormData();
      for (const [k, v] of Object.entries(values)) {
        if (v != null) fd.set(k, v);
      }
      const result = await updateProfileAction(fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Settings saved");
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Business Profile */}
        <div className="space-y-4">
          <h3 className="font-medium text-sm uppercase tracking-wide text-muted-foreground">
            Business Profile
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="business_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Business Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Acme Freelancing LLC" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="business_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Business Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="you@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="business_phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="+1 555 000 0000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="business_address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="123 Main St, City, State ZIP" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Invoice Defaults */}
        <div className="space-y-4">
          <h3 className="font-medium text-sm uppercase tracking-wide text-muted-foreground">
            Invoice Defaults
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="invoice_prefix"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Invoice Prefix</FormLabel>
                  <FormControl>
                    <Input placeholder="INV" {...field} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
                  </FormControl>
                  <FormDescription>e.g. INV → INV-202501-001</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="default_currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Default Currency</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SUPPORTED_CURRENCIES.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                            {c.code} — {c.label}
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
              name="tax_rate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Effective Tax Rate %</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="100" step="0.1" placeholder="30" {...field} />
                  </FormControl>
                  <FormDescription>Used for tax estimates</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
            <FormField
              control={form.control}
              name="invoice_payment_terms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Default Payment Terms</FormLabel>
                  <FormControl>
                    <Input placeholder="Net 30" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save Settings"}
        </Button>
      </form>
    </Form>
  );
}
