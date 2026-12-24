"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api";
import type { SalonService, StaffMember } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";

interface StaffFormState {
  id?: number;
  fullName: string;
  specialty: string;
  bio: string;
  avatarUrl: string;
  active: boolean;
  serviceIds: number[];
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [services, setServices] = useState<SalonService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<StaffFormState>({
    fullName: "",
    specialty: "",
    bio: "",
    avatarUrl: "",
    active: true,
    serviceIds: [],
  });

  useEffect(() => {
    Promise.all([adminApi.getStaff(), adminApi.getServices()])
      .then(([staffList, svcList]) => {
        setStaff(staffList);
        setServices(svcList);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load staff."))
      .finally(() => setLoading(false));
  }, []);

  function openCreate() {
    setForm({
      fullName: "",
      specialty: "",
      bio: "",
      avatarUrl: "",
      active: true,
      serviceIds: [],
    });
    setModalOpen(true);
  }

  function openEdit(member: StaffMember) {
    setForm({
      id: member.id,
      fullName: member.fullName,
      specialty: member.specialty,
      bio: member.bio || "",
      avatarUrl: member.avatarUrl || "",
      active: member.active,
      serviceIds: member.serviceIds || [],
    });
    setModalOpen(true);
  }

  function toggleServiceSelection(serviceId: number) {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(serviceId)
        ? prev.serviceIds.filter((id) => id !== serviceId)
        : [...prev.serviceIds, serviceId],
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        specialty: form.specialty.trim(),
        bio: form.bio.trim() || null,
        avatarUrl: form.avatarUrl.trim() || null,
        active: form.active,
        serviceIds: form.serviceIds,
      };
      if (form.id) {
        const updated = await adminApi.updateStaff(form.id, payload);
        setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        toast.success("Specialist updated.");
      } else {
        const created = await adminApi.createStaff(payload);
        setStaff((prev) => [...prev, created]);
        toast.success("Specialist added.");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save specialist.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: number) {
    try {
      const updated = await adminApi.toggleStaff(id);
      setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      toast.success(updated.active ? "Specialist activated." : "Specialist deactivated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update specialist status.");
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
              Specialists &amp; Staff
            </h1>
            <p className="mt-1 text-sm text-warmgrey">
              Manage stylists, specialists, and the services each member performs.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-md bg-burgundy px-4 py-2.5 text-sm font-medium text-surface hover:bg-burgundy-hover"
          >
            <Plus className="h-4 w-4" />
            Add Specialist
          </button>
        </div>

        {loading ? (
          <div className="h-56 animate-pulse rounded-lg bg-stone-200" />
        ) : error ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((member) => (
              <div
                key={member.id}
                className={`flex flex-col justify-between rounded-lg border bg-white p-5 ${
                  member.active ? "border-stone-200" : "border-stone-200 opacity-65"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-light text-sm font-semibold text-rose">
                      {member.fullName.charAt(0)}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        member.active
                          ? "bg-sage-light text-sage"
                          : "bg-stone-100 text-warmgrey"
                      }`}
                    >
                      {member.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <h2 className="mt-3 font-serif text-lg font-semibold text-charcoal">
                    {member.fullName}
                  </h2>
                  <p className="text-xs font-medium text-sage">{member.specialty}</p>
                  {member.bio && (
                    <p className="mt-2 line-clamp-2 text-xs text-warmgrey">{member.bio}</p>
                  )}
                  <p className="mt-3 text-[11px] text-warmgrey">
                    Assigned services: {member.serviceIds?.length || 0}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-end gap-2 border-t border-stone-100 pt-4">
                  <button
                    type="button"
                    onClick={() => openEdit(member)}
                    className="inline-flex items-center gap-1 rounded border border-stone-200 px-2.5 py-1 text-xs font-medium text-charcoal hover:bg-stone-100"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggle(member.id)}
                    className="rounded border border-stone-200 px-2.5 py-1 text-xs font-medium text-warmgrey hover:bg-stone-100"
                  >
                    {member.active ? "Deactivate" : "Activate"}
                  </button>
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
                {form.id ? "Edit Specialist" : "Add Specialist"}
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
                <label className="block text-xs font-medium text-charcoal">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">Specialty / Title</label>
                <input
                  type="text"
                  required
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  placeholder="e.g. Senior Hair Stylist"
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">Bio (Optional)</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-charcoal">
                  Assigned Services
                </span>
                <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto rounded-md border border-stone-200 p-3">
                  {services.map((svc) => (
                    <label
                      key={svc.id}
                      className="flex items-center gap-2 text-xs text-charcoal"
                    >
                      <input
                        type="checkbox"
                        checked={form.serviceIds.includes(svc.id)}
                        onChange={() => toggleServiceSelection(svc.id)}
                      />
                      <span>
                        {svc.name}{" "}
                        <span className="text-warmgrey">({svc.categoryName})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                <span>Active (bookable online)</span>
              </label>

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
                  {saving ? "Saving..." : "Save Specialist"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
