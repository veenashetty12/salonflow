"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminApi, authApi } from "@/lib/api";
import type { SalonSettings } from "@/lib/types";
import { AdminShell } from "@/components/AdminShell";

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [holidaysInput, setHolidaysInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((s) => {
        setSettings(s);
        setHolidaysInput(s.holidays.join(", "));
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const holidays = holidaysInput
        .split(",")
        .map((d) => d.trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
      const updated = await adminApi.updateSettings({ ...settings, holidays });
      setSettings(updated);
      setHolidaysInput(updated.holidays.join(", "));
      toast.success("Salon settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Admin password updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to update password.");
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
            Salon Settings
          </h1>
          <p className="mt-1 text-sm text-warmgrey">
            Configure business contact details, operating hours, and holiday closures.
          </p>
        </div>

        {loading || !settings ? (
          <div className="h-64 animate-pulse rounded-lg bg-stone-200" />
        ) : (
          <form
            onSubmit={handleSave}
            className="space-y-6 rounded-lg border border-stone-200 bg-white p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-charcoal">Salon Name</label>
                <input
                  type="text"
                  required
                  value={settings.salonName}
                  onChange={(e) => setSettings({ ...settings, salonName: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal">Hero Tagline</label>
                <input
                  type="text"
                  required
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal">Description</label>
              <textarea
                rows={2}
                required
                value={settings.description}
                onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-charcoal">Phone</label>
                <input
                  type="text"
                  required
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal">Email</label>
                <input
                  type="email"
                  required
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">Address</label>
                <input
                  type="text"
                  required
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal">Currency</label>
                <select
                  value={settings.currencyCode || "USD"}
                  onChange={(e) => setSettings({ ...settings, currencyCode: e.target.value })}
                  className="mt-1 w-full max-w-xs rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="INR">INR (₹) — Indian Rupee</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                </select>
              </div>

            <div>
              <h2 className="text-sm font-semibold text-charcoal">Operating Hours</h2>
              <div className="mt-3 space-y-2">
                {DAYS.map((day) => {
                  const current = settings.openingHours[day] ?? {
                    open: "09:00",
                    close: "18:00",
                    closed: false,
                  };
                  return (
                    <div
                      key={day}
                      className="flex flex-wrap items-center justify-between gap-3 rounded border border-stone-100 px-3 py-2 text-sm"
                    >
                      <span className="w-28 font-medium text-charcoal">
                        {day.charAt(0) + day.slice(1).toLowerCase()}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          disabled={current.closed}
                          value={current.open}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              openingHours: {
                                ...settings.openingHours,
                                [day]: { ...current, open: e.target.value },
                              },
                            })
                          }
                          className="rounded border border-stone-300 px-2 py-1 text-xs disabled:opacity-40"
                        />
                        <span className="text-xs text-warmgrey">to</span>
                        <input
                          type="time"
                          disabled={current.closed}
                          value={current.close}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              openingHours: {
                                ...settings.openingHours,
                                [day]: { ...current, close: e.target.value },
                              },
                            })
                          }
                          className="rounded border border-stone-300 px-2 py-1 text-xs disabled:opacity-40"
                        />
                        <label className="ml-2 inline-flex items-center gap-1.5 text-xs text-warmgrey">
                          <input
                            type="checkbox"
                            checked={current.closed}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                openingHours: {
                                  ...settings.openingHours,
                                  [day]: { ...current, closed: e.target.checked },
                                },
                              })
                            }
                          />
                          Closed
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal">
                Holiday Dates (comma-separated YYYY-MM-DD)
              </label>
              <input
                type="text"
                value={holidaysInput}
                onChange={(e) => setHolidaysInput(e.target.value)}
                placeholder="2026-12-25, 2027-01-01"
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-burgundy px-6 py-2.5 text-sm font-medium text-surface hover:bg-burgundy-hover disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>
        )}

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-lg border border-stone-200 bg-white p-6"
        >
          <div>
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              Admin Security
            </h2>
            <p className="text-xs text-warmgrey">
              Update your admin account password (minimum 8 characters).
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-charcoal">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={changingPassword}
              className="rounded-md border border-stone-300 bg-white px-5 py-2 text-sm font-medium text-charcoal hover:bg-stone-100 disabled:opacity-60"
            >
              {changingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
