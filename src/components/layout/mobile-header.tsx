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
    <header className="md:hidden flex items-center justify-between h-14 border-b border-sidebar-border px-4 bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center size-7 rounded-lg bg-sidebar-primary">
          <Hexagon className="h-3.5 w-3.5 text-sidebar-primary-foreground" />
        </div>
        <span className="font-semibold text-sm truncate text-sidebar-foreground">{businessName}</span>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="ghost" size="icon" className="text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent" />}>
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open menu</span>
        </SheetTrigger>
        <SheetContent side="left" className="w-60 p-0 flex flex-col bg-sidebar text-sidebar-foreground border-sidebar-border">
          <div className="flex items-center gap-2.5 px-4 h-14 border-b border-sidebar-border">
            <div className="flex items-center justify-center size-8 rounded-lg bg-sidebar-primary">
              <Hexagon className="h-4.5 w-4.5 text-sidebar-primary-foreground" />
            </div>
            <span className="font-semibold truncate text-sm text-sidebar-foreground">{businessName}</span>
          </div>
          <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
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
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-sidebar-border" />
          <div className="px-2 py-4 space-y-0.5">
            <Link
              href="/dashboard/settings"
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                pathname.startsWith("/dashboard/settings")
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
                className="w-full justify-start gap-3 text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent px-3"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Sign out
              </Button>
            </form>
            <p className="px-3 pt-1 text-xs text-sidebar-foreground/50 truncate">{userEmail}</p>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
