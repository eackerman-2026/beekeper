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
import type { TimeEntry, Project } from "@/types/database.types";

const schema = z.object({
  project_id: z.string().uuid("Select a project"),
  description: z.string().optional(),
  entry_date: z.string().min(1, "Date is required"),
  hours: z.string().min(1, "Hours required"),
  minutes: z.string(),
  hourly_rate: z.string().optional(),
  currency: z.string().length(3),
  status: z.enum(["unbilled", "non_billable"]),
});

type FormValues = z.infer<typeof schema>;

interface TimeEntryFormProps {
  entry?: TimeEntry;
  projects: Pick<Project, "id" | "name" | "hourly_rate_cents" | "rate_currency">[];
  defaultProjectId?: string;
  onSubmit: (values: Record<string, string>) => void;
}

export default function TimeEntryForm({
  entry,
  projects,
  defaultProjectId,
  onSubmit,
}: TimeEntryFormProps) {
  const durationHours = entry ? Math.floor((entry.duration_minutes ?? 0) / 60) : 0;
  const durationMins = entry ? (entry.duration_minutes ?? 0) % 60 : 0;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      project_id: entry?.project_id ?? defaultProjectId ?? "",
      description: entry?.description ?? "",
      entry_date: entry?.entry_date ?? new Date().toISOString().split("T")[0],
      hours: entry ? String(durationHours) : "",
      minutes: entry ? String(durationMins) : "0",
      hourly_rate: entry?.hourly_rate_cents ? String(fromCents(entry.hourly_rate_cents)) : "",
      currency: entry?.currency ?? "USD",
      status: (entry?.status as "unbilled" | "non_billable") ?? "unbilled",
    },
  });

  const selectedProjectId = form.watch("project_id");

  function handleProjectChange(pid: string) {
    form.setValue("project_id", pid);
    const proj = projects.find((p) => p.id === pid);
    if (proj?.hourly_rate_cents) {
      form.setValue("hourly_rate", String(fromCents(proj.hourly_rate_cents)));
      form.setValue("currency", proj.rate_currency);
    }
  }

  function handleSubmit(values: FormValues) {
    const hours = parseInt(values.hours || "0", 10);
    const mins = parseInt(values.minutes || "0", 10);
    const duration_minutes = String(hours * 60 + mins);
    const out: Record<string, string> = {
      project_id: values.project_id,
      entry_date: values.entry_date,
      duration_minutes,
      currency: values.currency,
      status: values.status,
    };
    if (values.description) out.description = values.description;
    if (values.hourly_rate) out.hourly_rate = values.hourly_rate;
    onSubmit(out);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
        <FormField
          control={form.control}
          name="project_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project</FormLabel>
              <Select
                onValueChange={(v) => { field.onChange(v); handleProjectChange(v); }}
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="entry_date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="hours"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hours</FormLabel>
                <FormControl>
                  <Input type="number" min="0" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="minutes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Minutes</FormLabel>
                <FormControl>
                  <Input type="number" min="0" max="59" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="What did you work on?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="hourly_rate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hourly Rate (override)</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" min="0" placeholder="Project default" {...field} />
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
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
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
        </div>

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Billable</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="unbilled">Billable</SelectItem>
                  <SelectItem value="non_billable">Non-billable</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-3 pt-2">
          <Button type="submit">
            {entry ? "Save Changes" : "Log Time"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
