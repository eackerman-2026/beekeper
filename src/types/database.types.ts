export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          business_name: string | null;
          business_email: string | null;
          business_phone: string | null;
          business_address: string | null;
          tax_id: string | null;
          logo_url: string | null;
          default_currency: string;
          invoice_prefix: string;
          next_invoice_number: number;
          invoice_payment_terms: string | null;
          invoice_notes: string | null;
          tax_rate: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          business_name?: string | null;
          business_email?: string | null;
          business_phone?: string | null;
          business_address?: string | null;
          tax_id?: string | null;
          logo_url?: string | null;
          default_currency?: string;
          invoice_prefix?: string;
          next_invoice_number?: number;
          invoice_payment_terms?: string | null;
          invoice_notes?: string | null;
          tax_rate?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          email: string | null;
          phone: string | null;
          address: string | null;
          currency: string;
          notes: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          currency?: string;
          notes?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["clients"]["Insert"]>;
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          client_id: string;
          name: string;
          description: string | null;
          status: "active" | "completed" | "archived";
          hourly_rate_cents: number | null;
          rate_currency: string;
          budget_cents: number | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          client_id: string;
          name: string;
          description?: string | null;
          status?: "active" | "completed" | "archived";
          hourly_rate_cents?: number | null;
          rate_currency?: string;
          budget_cents?: number | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>;
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          user_id: string;
          client_id: string;
          project_id: string | null;
          invoice_number: string;
          status: "draft" | "sent" | "paid" | "overdue" | "void";
          issue_date: string;
          due_date: string;
          currency: string;
          subtotal_cents: number;
          discount_cents: number;
          tax_rate: number;
          tax_amount_cents: number;
          total_cents: number;
          notes: string | null;
          sent_at: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          client_id: string;
          project_id?: string | null;
          invoice_number: string;
          status?: "draft" | "sent" | "paid" | "overdue" | "void";
          issue_date: string;
          due_date: string;
          currency: string;
          subtotal_cents?: number;
          discount_cents?: number;
          tax_rate?: number;
          tax_amount_cents?: number;
          total_cents?: number;
          notes?: string | null;
          sent_at?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["invoices"]["Insert"]>;
        Relationships: [];
      };
      invoice_line_items: {
        Row: {
          id: string;
          invoice_id: string;
          description: string;
          quantity: number;
          unit_price_cents: number;
          amount_cents: number;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          description: string;
          quantity?: number;
          unit_price_cents: number;
          amount_cents: number;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["invoice_line_items"]["Insert"]>;
        Relationships: [];
      };
      expense_categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: "income" | "expense";
          color: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type?: "income" | "expense";
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expense_categories"]["Insert"]>;
        Relationships: [];
      };
      bills: {
        Row: {
          id: string;
          user_id: string;
          vendor_name: string;
          category_id: string | null;
          description: string | null;
          status: "unpaid" | "paid" | "void";
          issue_date: string;
          due_date: string | null;
          currency: string;
          total_cents: number;
          paid_at: string | null;
          receipt_url: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          vendor_name: string;
          category_id?: string | null;
          description?: string | null;
          status?: "unpaid" | "paid" | "void";
          issue_date: string;
          due_date?: string | null;
          currency: string;
          total_cents: number;
          paid_at?: string | null;
          receipt_url?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bills"]["Insert"]>;
        Relationships: [];
      };
      time_entries: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          client_id: string | null;
          invoice_id: string | null;
          date: string;
          hours_decimal: number;
          rate_cents: number | null;
          rate_currency: string;
          description: string | null;
          billable: boolean;
          status: "unbilled" | "invoiced" | "non-billable";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          client_id?: string | null;
          invoice_id?: string | null;
          date: string;
          hours_decimal: number;
          rate_cents?: number | null;
          rate_currency?: string;
          description?: string | null;
          billable?: boolean;
          status?: "unbilled" | "invoiced" | "non-billable";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["time_entries"]["Insert"]>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          invoice_id: string | null;
          bill_id: string | null;
          amount_cents: number;
          currency: string;
          payment_date: string;
          method: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          invoice_id?: string | null;
          bill_id?: string | null;
          amount_cents: number;
          currency: string;
          payment_date: string;
          method?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}

// Convenience row types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
export type InvoiceLineItem = Database["public"]["Tables"]["invoice_line_items"]["Row"];
export type ExpenseCategory = Database["public"]["Tables"]["expense_categories"]["Row"];
export type Bill = Database["public"]["Tables"]["bills"]["Row"];
export type TimeEntry = Database["public"]["Tables"]["time_entries"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
