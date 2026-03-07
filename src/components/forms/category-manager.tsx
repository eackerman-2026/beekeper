"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from "@/lib/actions/categories";
import type { ExpenseCategory } from "@/types/database.types";

const DEFAULT_COLORS = [
  "#f97316", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b",
  "#6366f1", "#ec4899", "#14b8a6", "#a855f7", "#94a3b8",
  "#22c55e", "#84cc16", "#ef4444", "#f43f5e", "#06b6d4",
];

interface CategoryManagerProps {
  categories: ExpenseCategory[];
}

export function CategoryManager({ categories }: CategoryManagerProps) {
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  function handleSave(id: string | null, form: HTMLFormElement) {
    const fd = new FormData(form);
    startTransition(async () => {
      const result = id
        ? await updateCategoryAction(id, fd)
        : await createCategoryAction(fd);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(id ? "Category updated" : "Category added");
        setEditingId(null);
        setAddOpen(false);
      }
    });
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    startTransition(async () => {
      const result = await deleteCategoryAction(id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Category deleted");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div />
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger render={<Button variant="outline" size="sm" />}>
            <Plus className="h-4 w-4 mr-1" />
            Add Category
          </DialogTrigger>
          <DialogContent>
            <CategoryForm
              onSave={(form) => handleSave(null, form)}
              isPending={isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {expenseCategories.length > 0 && (
        <CategorySection
          title="Expense Categories"
          items={expenseCategories}
          editingId={editingId}
          isPending={isPending}
          onEdit={setEditingId}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}

      {incomeCategories.length > 0 && (
        <CategorySection
          title="Income Categories"
          items={incomeCategories}
          editingId={editingId}
          isPending={isPending}
          onEdit={setEditingId}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}

      {categories.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-6">
          No categories yet. Add one to get started.
        </p>
      )}
    </div>
  );
}

function CategorySection({
  title,
  items,
  editingId,
  isPending,
  onEdit,
  onSave,
  onDelete,
}: {
  title: string;
  items: ExpenseCategory[];
  editingId: string | null;
  isPending: boolean;
  onEdit: (id: string | null) => void;
  onSave: (id: string, form: HTMLFormElement) => void;
  onDelete: (id: string, name: string) => void;
}) {
  return (
    <div>
      <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">
        {title}
      </h4>
      <div className="rounded-md border divide-y">
        {items.map((cat) => (
          <div key={cat.id}>
            {editingId === cat.id ? (
              <div className="p-3">
                <CategoryForm
                  category={cat}
                  onSave={(form) => onSave(cat.id, form)}
                  onCancel={() => onEdit(null)}
                  isPending={isPending}
                  inline
                />
              </div>
            ) : (
              <div className="flex items-center justify-between px-3 py-2 group">
                <div className="flex items-center gap-2">
                  {cat.color && (
                    <span
                      className="inline-block h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                  )}
                  <span className="text-sm">{cat.name}</span>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onEdit(cat.id)}
                    disabled={isPending}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDelete(cat.id, cat.name)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function CategoryForm({
  category,
  onSave,
  onCancel,
  isPending,
  inline,
}: {
  category?: ExpenseCategory;
  onSave: (form: HTMLFormElement) => void;
  onCancel?: () => void;
  isPending: boolean;
  inline?: boolean;
}) {
  const [color, setColor] = useState(category?.color ?? DEFAULT_COLORS[0]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSave(e.currentTarget);
  }

  const content = (
    <form onSubmit={handleSubmit} className={inline ? "space-y-3" : ""}>
      {!inline && (
        <DialogHeader>
          <DialogTitle>{category ? "Edit Category" : "Add Category"}</DialogTitle>
        </DialogHeader>
      )}

      <div className={inline ? "flex items-end gap-2" : "space-y-4 py-2"}>
        <div className={inline ? "flex-1" : ""}>
          <label className="text-sm font-medium mb-1 block">Name</label>
          <Input
            name="name"
            defaultValue={category?.name ?? ""}
            placeholder="e.g. Office Supplies"
            required
          />
        </div>

        {!inline && (
          <div>
            <label className="text-sm font-medium mb-1 block">Type</label>
            <Select name="type" defaultValue={category?.type ?? "expense"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">Expense</SelectItem>
                <SelectItem value="income">Income</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className={inline ? "" : ""}>
          <label className="text-sm font-medium mb-1 block">Color</label>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`h-6 w-6 rounded-full border-2 transition-all ${
                  color === c ? "border-foreground scale-110" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
          <input type="hidden" name="color" value={color} />
        </div>

        {inline && <input type="hidden" name="type" value={category?.type ?? "expense"} />}

        {inline && (
          <div className="flex gap-1 shrink-0">
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? "Saving…" : "Save"}
            </Button>
            {onCancel && (
              <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        )}
      </div>

      {!inline && (
        <DialogFooter>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : category ? "Save Changes" : "Add Category"}
          </Button>
        </DialogFooter>
      )}
    </form>
  );

  return content;
}
