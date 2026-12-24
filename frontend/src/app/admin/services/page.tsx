"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi, formatCurrency } from "@/lib/api";
import type { SalonService, ServiceCategory } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";

interface FormState {
  id?: number;
  categoryId: number;
  name: string;
  description: string;
  price: string;
  durationMinutes: string;
  imageUrl: string;
  active: boolean;
  featured: boolean;
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<SalonService[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>({
    categoryId: 1,
    name: "",
    description: "",
    price: "",
    durationMinutes: "60",
    imageUrl: "",
    active: true,
    featured: false,
  });

  useEffect(() => {
    Promise.all([adminApi.getServices(), adminApi.getCategories()])
      .then(([svcs, cats]) => {
        setServices(svcs);
        setCategories(cats);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load services."))
      .finally(() => setLoading(false));
  }, []);

  function openCreate() {
    setForm({
      categoryId: categories[0]?.id ?? 1,
      name: "",
      description: "",
      price: "",
      durationMinutes: "60",
      imageUrl: "",
      active: true,
      featured: false,
    });
    setModalOpen(true);
  }

  function openEdit(svc: SalonService) {
    setForm({
      id: svc.id,
      categoryId: svc.categoryId,
      name: svc.name,
      description: svc.description,
      price: String(svc.price),
      durationMinutes: String(svc.durationMinutes),
      imageUrl: svc.imageUrl || "",
      active: svc.active,
      featured: svc.featured,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        categoryId: Number(form.categoryId),
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        durationMinutes: Number(form.durationMinutes),
        imageUrl: form.imageUrl.trim() || null,
        active: form.active,
        featured: form.featured,
      };

      if (form.id) {
        const updated = await adminApi.updateService(form.id, payload);
        setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        toast.success("Service updated.");
      } else {
        const created = await adminApi.createService(payload);
        setServices((prev) => [...prev, created]);
        toast.success("Service created.");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save service.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: number) {
    try {
      const updated = await adminApi.toggleService(id);
      setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      toast.success(updated.active ? "Service activated." : "Service deactivated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle service.");
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
              Services
            </h1>
            <p className="mt-1 text-sm text-warmgrey">
              Manage treatments, pricing, duration, and customer visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-md bg-burgundy px-4 py-2.5 text-sm font-medium text-surface hover:bg-burgundy-hover"
          >
            <Plus className="h-4 w-4" />
            Add Service
          </button>
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-lg bg-stone-200" />
        ) : error ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => (
              <div
                key={svc.id}
                className={`flex flex-col justify-between rounded-lg border bg-white p-5 ${
                  svc.active ? "border-stone-200" : "border-stone-200 opacity-65"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-sage">
                      {svc.categoryName}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        svc.active
                          ? "bg-sage-light text-sage"
                          : "bg-stone-100 text-warmgrey"
                      }`}
                    >
                      {svc.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-lg font-semibold text-charcoal">
                    {svc.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs text-warmgrey">
                    {svc.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                  <div className="text-sm">
                    <span className="font-semibold text-charcoal">
                      {formatCurrency(svc.price)}
                    </span>
                    <span className="text-xs text-warmgrey"> · {svc.durationMinutes} min</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="inline-flex items-center gap-1 rounded border border-stone-200 px-2.5 py-1 text-xs font-medium text-charcoal hover:bg-stone-100"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(svc.id)}
                      className="rounded border border-stone-200 px-2.5 py-1 text-xs font-medium text-warmgrey hover:bg-stone-100"
                    >
                      {svc.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-charcoal">
                {form.id ? "Edit Service" : "Add Service"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-warmgrey hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-charcoal">Category</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                  className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">Service Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">Description</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-charcoal">Price ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-charcoal">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    required
                    min="15"
                    step="15"
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex gap-6 pt-1 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  />
                  <span>Active (bookable online)</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-rose px-5 py-2 text-sm font-medium text-white hover:bg-rose-hover disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
