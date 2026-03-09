import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { SettingsForm } from "@/components/forms/settings-form";
import { CategoryManager } from "@/components/forms/category-manager";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BarChart3 } from "lucide-react";
import type { Metadata } from "next";
import type { Profile, ExpenseCategory } from "@/types/database.types";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single() as unknown as { data: Profile | null };

  if (!profile) redirect("/login");

  const { data: categories } = await supabase
    .from("expense_categories")
    .select("*")
    .eq("user_id", user.id)
    .order("type")
    .order("name")
    .returns<ExpenseCategory[]>();

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your business profile, categories, and invoice defaults.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile &amp; Invoice Defaults</CardTitle>
          <CardDescription>
            This information appears on generated invoices and PDFs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm profile={profile} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>
            Manage expense and income categories used in bills and reports.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryManager categories={categories ?? []} />
        </CardContent>
      </Card>

      {/* Quick link to tax estimates */}
      <Card>
        <CardHeader>
          <CardTitle>Tax Estimates</CardTitle>
          <CardDescription>
            View quarterly estimated tax obligations based on your revenue and deductible expenses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" render={<Link href="/dashboard/tax" />}>
            <BarChart3 className="mr-2 h-4 w-4" />
            View Tax Estimates
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
