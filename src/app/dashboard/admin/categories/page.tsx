"use client";

import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { ImageUploader } from "@/components/dashboard/ImageUploader";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { apiFetch, categoriesApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import type { Category } from "@/types/marketplace";

function AdminCategoriesContent() {
  const {
    data: categoriesData,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<Category[]>(
    "admin:categories",
    () =>
      apiFetch<Category[]>("/api/categories/admin", { auth: true })
        .catch(() => categoriesApi.getAll())
        .then((res) => res.data ?? []),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load categories");
      },
    }
  );
  const categories = categoriesData ?? [];

  const reloadCategories = async () => {
    invalidateDashboardCache("admin:categories");
    invalidateDashboardCache("admin:analytics");
    await refetch({ force: true, silent: true });
  };

  // Create form
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImage, setEditImage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const handleCreate = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setCreating(true);
      await categoriesApi.create({
        name: name.trim(),
        slug: slug.trim() || undefined,
        icon: icon.trim() || undefined,
        description: description.trim() || undefined,
        image: image.trim() || undefined,
      });
      toast.success("Category created.");
      setName("");
      setSlug("");
      setIcon("");
      setDescription("");
      setImage("");
      await reloadCategories();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create category"
      );
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat._id);
    setEditName(cat.name);
    setEditSlug(cat.slug || "");
    setEditDescription(cat.description || "");
    setEditImage(cat.image || "");
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) {
      toast.error("Category name cannot be empty.");
      return;
    }

    try {
      setBusyId(id);
      await categoriesApi.update(id, {
        name: editName.trim(),
        slug: editSlug.trim() || undefined,
        description: editDescription.trim() || undefined,
        image: editImage.trim(),
      });
      toast.success("Category updated.");
      setEditingId(null);
      await reloadCategories();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update category"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (cat: Category) => {
    try {
      setBusyId(cat._id);
      await categoriesApi.update(cat._id, { isActive: !cat.isActive });
      toast.success(
        cat.isActive ? "Category deactivated." : "Category activated."
      );
      await reloadCategories();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update category"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;

    try {
      setBusyId(target._id);
      await categoriesApi.remove(target._id);
      toast.success("Category deleted.");
      await reloadCategories();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Cannot delete category with existing listings."
      );
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Categories
        </h1>
        <p className="text-sm text-muted-foreground">
          Create, edit, deactivate, or delete marketplace categories.
        </p>
      </div>

      {/* Create Form */}
      <form
        onSubmit={(e) => void handleCreate(e)}
        className="space-y-3 rounded-2xl border border-border bg-background p-5"
      >
        <h2 className="text-sm font-semibold text-foreground">
          Add New Category
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name *"
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (optional)"
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <input
            type="text"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="Icon name (optional)"
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <Button
            type="submit"
            size="sm"
            disabled={creating}
            className="h-9 bg-[#1b7a53] text-white hover:bg-[#145e40]"
          >
            {creating ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <Plus className="mr-1.5 size-3.5" />
            )}
            Create Category
          </Button>
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (optional)"
          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="category-image-url"
              className="shrink-0 text-xs font-medium text-foreground"
            >
              Category Image (optional)
            </label>
            <input
              id="category-image-url"
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://... (or upload below)"
              className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <ImageUploader
            images={image ? [image] : []}
            onChange={(urls) => setImage(urls[0] || "")}
            maxImages={1}
          />
        </div>
      </form>

      {/* Categories List */}
      {loading ? (
        <div className="flex min-h-[25vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-2.5">
          {categories.map((cat) => {
            const isEditing = editingId === cat._id;
            const isBusy = busyId === cat._id;

            return (
              <div
                key={cat._id}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {isEditing ? (
                  <div className="flex flex-1 flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={editSlug}
                        onChange={(e) => setEditSlug(e.target.value)}
                        placeholder="slug"
                        className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="description"
                        className="h-8 min-w-[180px] flex-1 rounded-lg border border-border bg-background px-2.5 text-xs"
                      />
                      <input
                        type="url"
                        value={editImage}
                        onChange={(e) => setEditImage(e.target.value)}
                        placeholder="image URL (optional)"
                        className="h-8 min-w-[180px] flex-1 rounded-lg border border-border bg-background px-2.5 text-xs"
                      />
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleSaveEdit(cat._id)}
                        className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                      >
                        Save
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Cancel editing"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                    <ImageUploader
                      images={editImage ? [editImage] : []}
                      onChange={(urls) => setEditImage(urls[0] || "")}
                      maxImages={1}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex min-w-0 items-center gap-3">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="size-10 shrink-0 rounded-lg border border-border object-cover"
                        />
                      ) : (
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-muted text-xs font-semibold uppercase text-muted-foreground">
                          {cat.name.charAt(0)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-foreground">
                            {cat.name}
                          </p>
                          {cat.slug && (
                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                              {cat.slug}
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              cat.isActive
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                            }`}
                          >
                            {cat.isActive ? "Active" : "Inactive"}
                          </span>
                          {typeof cat.listingCount === "number" && (
                            <span className="text-xs text-muted-foreground">
                              {cat.listingCount} listings
                            </span>
                          )}
                        </div>
                        {cat.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleToggleActive(cat)}
                      >
                        {cat.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        aria-label="Edit category"
                        onClick={() => startEdit(cat)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        aria-label="Delete category"
                        onClick={() => setDeleteTarget(cat)}
                        className="text-rose-600 hover:bg-rose-500/10"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={`Permanently delete "${deleteTarget?.name ?? "this category"}"? Categories that still have listings cannot be deleted.`}
        confirmLabel="Delete Category"
        variant="destructive"
        loading={Boolean(deleteTarget && busyId === deleteTarget._id)}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!busyId) setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminCategoriesContent />
    </ProtectedRoute>
  );
}
