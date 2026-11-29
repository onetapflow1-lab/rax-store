
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

type StoreSettings = {
  store_name: string;
  support_email: string;
  support_phone: string;
  delivery_charge: number;
  free_delivery_threshold: number;
  instagram_url: string;
};

const defaultSettings: StoreSettings = {
  store_name: "RA-X",
  support_email: "",
  support_phone: "",
  delivery_charge: 99,
  free_delivery_threshold: 1499,
  instagram_url: "",
};

export default function AdminSettingsPage() {
  const router = useRouter();

  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.replace("/admin/login");
      return;
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (adminError || !admin) {
      router.replace("/");
      return;
    }

    const { data, error: settingsError } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (settingsError) {
      setError(settingsError.message);
    } else if (data) {
      setSettings({
        store_name: data.store_name ?? "RA-X",
        support_email: data.support_email ?? "",
        support_phone: data.support_phone ?? "",
        delivery_charge: Number(data.delivery_charge ?? 99),
        free_delivery_threshold: Number(
          data.free_delivery_threshold ?? 1499
        ),
        instagram_url: data.instagram_url ?? "",
      });
    }

    setLoading(false);
  }

  function updateField(
    field: keyof StoreSettings,
    value: string
  ) {
    setSettings((previous) => ({
      ...previous,
      [field]:
        field === "delivery_charge" ||
        field === "free_delivery_threshold"
          ? Number(value)
          : value,
    }));
  }

  async function saveSettings() {
    setSaving(true);
    setMessage("");
    setError("");

    if (
      settings.delivery_charge < 0 ||
      settings.free_delivery_threshold < 0
    ) {
      setError("Delivery amounts cannot be negative.");
      setSaving(false);
      return;
    }

    const { error: saveError } = await supabase
      .from("store_settings")
      .update({
        ...settings,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (saveError) {
      setError(saveError.message);
    } else {
      setMessage("Store settings saved successfully!");
    }

    setSaving(false);
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-black";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading settings...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/admin"
          className="text-sm font-medium text-gray-500 transition hover:text-black"
        >
          ← Back to Dashboard
        </Link>

        <div className="mb-8 mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
            RA-X Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Store Settings
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage your store information and delivery preferences.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Store Information</h2>
            <p className="mb-6 mt-1 text-sm text-gray-500">
              Basic details about your RA-X store.
            </p>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Store Name
                </label>
                <input
                  className={inputClass}
                  value={settings.store_name}
                  onChange={(e) =>
                    updateField("store_name", e.target.value)
                  }
                  placeholder="RA-X"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Support Email
                </label>
                <input
                  type="email"
                  className={inputClass}
                  value={settings.support_email}
                  onChange={(e) =>
                    updateField("support_email", e.target.value)
                  }
                  placeholder="support@example.com"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Support Phone
                </label>
                <input
                  type="tel"
                  className={inputClass}
                  value={settings.support_phone}
                  onChange={(e) =>
                    updateField("support_phone", e.target.value)
                  }
                  placeholder="Enter support phone number"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Instagram URL
                </label>
                <input
                  type="url"
                  className={inputClass}
                  value={settings.instagram_url}
                  onChange={(e) =>
                    updateField("instagram_url", e.target.value)
                  }
                  placeholder="https://instagram.com/yourstore"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Delivery Settings</h2>
            <p className="mb-6 mt-1 text-sm text-gray-500">
              Set the delivery charges and free delivery limit.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Delivery Charge (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={settings.delivery_charge}
                  onChange={(e) =>
                    updateField("delivery_charge", e.target.value)
                  }
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Free Delivery Above (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={settings.free_delivery_threshold}
                  onChange={(e) =>
                    updateField(
                      "free_delivery_threshold",
                      e.target.value
                    )
                  }
                />
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
              Current settings: ₹{settings.delivery_charge} delivery
              charge, free delivery on orders of ₹
              {settings.free_delivery_threshold} or more.
            </div>
          </section>

          <div className="flex justify-end">
            <button
              onClick={saveSettings}
              disabled={saving}
              className="rounded-xl bg-black px-8 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
