"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  FileText,
  Receipt,
  Clock,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  Hexagon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/clients", label: "Clients", icon: Users },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard/invoices", label: "Invoices", icon: FileText },
  { href: "/dashboard/bills", label: "Bills & Expenses", icon: Receipt },
  { href: "/dashboard/time", label: "Time", icon: Clock },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
];

interface MobileHeaderProps {
  userEmail: string;
  businessName: string;
}

export function MobileHeader({ businessName, userEmail }: MobileHeaderProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="md:hidden flex items-center justify-between h-14 border-b px-4 bg-background">
      <div className="flex items-center gap-2">
        <Hexagon className="h-5 w-5 text-primary" />
        <span className="font-semibold text-sm truncate">{businessName}</span>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-60 p-0 flex flex-col">
          <div className="flex items-center gap-2 px-4 h-14 border-b">
            <Hexagon className="h-6 w-6 text-primary" />
            <span className="font-semibold truncate text-sm">{businessName}</span>
          </div>
          <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <Separator />
          <div className="px-2 py-4 space-y-1">
            <Link
              href="/dashboard/settings"
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/dashboard/settings")
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Settings className="h-4 w-4 shrink-0" />
              Settings
            </Link>
            <form action={signout}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-3 text-muted-foreground px-3"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Sign out
              </Button>
            </form>
            <p className="px-3 pt-1 text-xs text-muted-foreground truncate">{userEmail}</p>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
