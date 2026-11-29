"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

type Order = {
  id: string;
  total: number;
  status: string;
  created_at: string;
};

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState("");
  const [productCount, setProductCount] = useState(0);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/admin/login");
      return;
    }

    setEmail(user.email || "");

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError || !admin) {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setAuthorized(true);

    const { data: products, error: productError } = await supabase
      .from("products")
      .select("id");

    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .select("id, total, status, created_at")
      .order("created_at", { ascending: false });

    if (productError || orderError) {
      setError("Unable to load store information. Please refresh.");
    } else {
      setProductCount(products?.length || 0);
      setOrders(orderData || []);
    }

    setLoading(false);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
  }

  const totalSales = orders
    .filter((order) => order.status === "confirmed" || order.status === "delivered")
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  ).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-sm tracking-widest text-gray-500">
          VERIFYING ADMIN ACCESS...
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
        <h1 className="text-3xl font-bold tracking-widest">RA-X</h1>
        <p className="mt-5 text-gray-600">
          You do not have permission to access this page.
        </p>
        <Link href="/admin/login" className="mt-6 underline">
          Return to Login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f6] text-black">
      <header className="bg-white border-b border-gray-200 px-6 md:px-12 py-5 flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-[0.25em]">RA-X</h1>
          <p className="text-xs text-gray-500 tracking-widest mt-1">
            ADMINISTRATION
          </p>
        </div>

        <div className="flex items-center gap-5">
          <span className="text-sm text-gray-500">{email}</span>
          <button
            onClick={logout}
            className="border border-black px-5 py-2 text-xs tracking-widest hover:bg-black hover:text-white transition"
          >
            LOGOUT
          </button>
        </div>
      </header>

      <section className="px-6 md:px-12 py-10 max-w-7xl mx-auto">
        <div className="mb-10">
          <p className="text-xs tracking-[0.3em] text-gray-500">
            STORE MANAGEMENT
          </p>
          <h2 className="text-3xl md:text-4xl font-semibold mt-3">
            Welcome to RA-X Admin
          </h2>
          <p className="text-gray-500 mt-2">
            Manage your store, products and customer orders.
          </p>
        </div>

        {error && (
          <p className="bg-red-50 text-red-700 p-4 mb-6 text-sm">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-white p-7 border border-gray-100">
            <p className="text-xs tracking-widest text-gray-500">
              TOTAL PRODUCTS
            </p>
            <p className="text-4xl font-semibold mt-4">{productCount}</p>
          </div>

          <div className="bg-white p-7 border border-gray-100">
            <p className="text-xs tracking-widest text-gray-500">
              TOTAL ORDERS
            </p>
            <p className="text-4xl font-semibold mt-4">{orders.length}</p>
          </div>

          <div className="bg-white p-7 border border-gray-100">
            <p className="text-xs tracking-widest text-gray-500">
              PENDING ORDERS
            </p>
            <p className="text-4xl font-semibold mt-4">{pendingOrders}</p>
          </div>

          <div className="bg-white p-7 border border-gray-100 sm:col-span-2 lg:col-span-3">
            <p className="text-xs tracking-widest text-gray-500">
              CONFIRMED / DELIVERED ORDER VALUE
            </p>
            <p className="text-4xl font-semibold mt-4">
              ₹{totalSales.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Calculated from confirmed and delivered orders.
            </p>
          </div>
        </div>

        <div className="mt-12">
          <h3 className="text-xl font-semibold mb-6">Manage Your Store</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <Link
  href="/admin/settings"
  className="bg-white border border-gray-200 p-7 hover:border-black transition"
>
  <h4 className="text-lg font-semibold">Store Settings</h4>
  <p className="text-sm text-gray-500 mt-2">
    Manage store details, delivery charges and free delivery limits.
  </p>
  <p className="text-xs tracking-widest mt-6">MANAGE SETTINGS →</p>
</Link>
            <Link
              href="/admin/products"
              className="bg-white border border-gray-200 p-7 hover:border-black transition"
            >
              <h4 className="text-lg font-semibold">Product Management</h4>
              <p className="text-sm text-gray-500 mt-2">
                Add products, edit details, update prices and manage stock.
              </p>
              <p className="text-xs tracking-widest mt-6">MANAGE PRODUCTS →</p>
            </Link>

            <Link
              href="/admin/orders"
              className="bg-white border border-gray-200 p-7 hover:border-black transition"
            >
              <h4 className="text-lg font-semibold">Order Management</h4>
              <p className="text-sm text-gray-500 mt-2">
                View customer orders and manage their order statuses.
              </p>
              <p className="text-xs tracking-widest mt-6">MANAGE ORDERS →</p>
            </Link>
          </div>
        </div>

        <div className="mt-12">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-xl font-semibold">Recent Orders</h3>
            <Link
              href="/admin/orders"
              className="text-xs tracking-widest underline"
            >
              VIEW ALL
            </Link>
          </div>

          <div className="bg-white border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500 text-xs">
                <tr>
                  <th className="p-4">ORDER ID</th>
                  <th className="p-4">DATE</th>
                  <th className="p-4">AMOUNT</th>
                  <th className="p-4">STATUS</th>
                </tr>
              </thead>

              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="border-t border-gray-100">
                    <td className="p-4">{order.id.slice(0, 8).toUpperCase()}</td>
                    <td className="p-4">
                      {new Date(order.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="p-4">
                      ₹{Number(order.total).toLocaleString("en-IN")}
                    </td>
                    <td className="p-4 capitalize">{order.status}</td>
                  </tr>
                ))}

                {orders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-400">
                      No orders received yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <button
          onClick={checkAdmin}
          className="mt-8 text-xs tracking-widest underline"
        >
          REFRESH DASHBOARD
        </button>
      </section>
    </main>
  );
}