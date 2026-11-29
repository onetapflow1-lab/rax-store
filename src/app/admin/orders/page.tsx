
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

type OrderItem = {
  product_id?: string;
  id?: string;
  name: string;
  price: number;
  size?: string;
  quantity: number;
  image?: string;
};

type Order = {
  id: string;
  user_id: string;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  payment_method: string;
  payment_status?: string | null;
  amount_paid?: number | null;
  amount_due?: number | null;
  status: string;
  created_at: string;
};

const statuses = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

const paymentOptions = [
  "paid",
  "partially_paid",
  "pending",
  "failed",
  "refunded",
];

const formatPrice = (price: number | null | undefined) =>
  "₹" + Number(price || 0).toLocaleString("en-IN");

function paymentLabel(status: string) {
  const labels: Record<string, string> = {
    paid: "Paid",
    partially_paid: "Partially paid",
    pending: "Pending",
    failed: "Failed",
    refunded: "Refunded",
  };

  return labels[status] || "Pending";
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-800 border-amber-200",
    confirmed: "bg-blue-50 text-blue-800 border-blue-200",
    shipped: "bg-purple-50 text-purple-800 border-purple-200",
    delivered: "bg-green-50 text-green-800 border-green-200",
    cancelled: "bg-red-50 text-red-800 border-red-200",
  };

  return styles[status] || "bg-gray-100 text-gray-700 border-gray-200";
}

function paymentStyle(status: string) {
  const styles: Record<string, string> = {
    paid: "bg-green-50 text-green-800 border-green-200",
    partially_paid: "bg-amber-50 text-amber-800 border-amber-200",
    pending: "bg-gray-100 text-gray-700 border-gray-200",
    failed: "bg-red-50 text-red-800 border-red-200",
    refunded: "bg-purple-50 text-purple-800 border-purple-200",
  };

  return styles[status] || "bg-gray-100 text-gray-700 border-gray-200";
}

export default function AdminOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [message, setMessage] = useState("");

  useEffect(() => {
    verifyAdmin();
  }, []);

  async function verifyAdmin() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/admin/login");
      return;
    }

    const { data: admin, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !admin) {
      setLoading(false);
      return;
    }

    setAuthorized(true);
    await fetchOrders();
  }

  async function fetchOrders() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Unable to load orders: " + error.message);
    } else {
      setOrders((data || []) as Order[]);
    }

    setLoading(false);
  }

  async function updateStatus(orderId: string, status: string) {
    setUpdatingId(orderId);
    setMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (error) {
      setMessage("Unable to update order: " + error.message);
    } else {
      setMessage("Order status updated successfully.");
      await fetchOrders();
    }

    setUpdatingId(null);
  }

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        (order.customer_name || "").toLowerCase().includes(query) ||
        (order.phone || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (order.status || "pending").toLowerCase() === statusFilter;

      const paymentStatus = (
        order.payment_status || "pending"
      ).toLowerCase();

      const matchesPayment =
        paymentFilter === "all" ||
        paymentStatus === paymentFilter;

      const orderDate = new Date(order.created_at);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "today" &&
          orderDate >= today) ||
        (dateFilter === "7days" &&
          orderDate >= new Date(Date.now() - 7 * 86400000)) ||
        (dateFilter === "30days" &&
          orderDate >= new Date(Date.now() - 30 * 86400000));

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPayment &&
        matchesDate
      );
    });
  }, [orders, search, statusFilter, paymentFilter, dateFilter]);

  const stats = [
    {
      label: "Total orders",
      value: orders.length,
      filter: "all",
    },
    {
      label: "Pending",
      value: orders.filter((o) => o.status === "pending").length,
      filter: "pending",
    },
    {
      label: "Confirmed",
      value: orders.filter((o) => o.status === "confirmed").length,
      filter: "confirmed",
    },
    {
      label: "Shipped",
      value: orders.filter((o) => o.status === "shipped").length,
      filter: "shipped",
    },
    {
      label: "Delivered",
      value: orders.filter((o) => o.status === "delivered").length,
      filter: "delivered",
    },
    {
      label: "Cancelled",
      value: orders.filter((o) => o.status === "cancelled").length,
      filter: "cancelled",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#171416] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#EAE1D5] text-3xl font-serif tracking-widest">
            RA-X
          </p>
          <p className="text-[#A99A91] text-xs tracking-[0.3em] mt-3">
            LOADING ARCHIVE...
          </p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#171416] text-[#EAE1D5] flex flex-col items-center justify-center gap-5">
        <h2 className="text-3xl font-serif">Access denied</h2>
        <Link
          href="/admin/login"
          className="bg-[#542B35] px-7 py-3 rounded-lg text-sm"
        >
          Return to login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#EAE1D5] text-[#171416] font-sans">
      {/* TOP NAVIGATION */}
      <header className="bg-[#171416] text-[#EAE1D5] border-b border-white/10">
        <div className="max-w-[1500px] mx-auto px-5 md:px-10 py-5 flex items-center justify-between">
          <div>
            <Link
              href="/admin"
              className="text-3xl font-serif font-bold tracking-[0.12em]"
            >
              RA-X<span className="text-[#A66D76]">.</span>
            </Link>
            <p className="text-[9px] text-[#A99A91] tracking-[0.35em] mt-1">
              THE DARK ARCHIVE
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-[10px] tracking-[0.2em] text-[#A99A91]">
              ADMINISTRATION
            </span>
            <Link
              href="/admin"
              className="border border-[#75646A] hover:bg-[#542B35] hover:border-[#542B35] px-4 md:px-6 py-3 rounded-lg text-[10px] tracking-[0.15em] transition-all"
            >
              DASHBOARD
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="bg-[#171416] text-[#EAE1D5]">
        <div className="max-w-[1500px] mx-auto px-5 md:px-10 pt-12 pb-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-7">
            <div>
              <p className="text-[#B17D85] text-[10px] tracking-[0.35em] mb-4">
                RA-X / ADMIN / OPERATIONS
              </p>
              <h1 className="text-5xl md:text-7xl font-serif font-medium tracking-tight">
                Order <span className="italic text-[#B17D85]">Archive.</span>
              </h1>
              <p className="text-[#A99A91] text-sm mt-4 max-w-xl leading-6">
                Every order, every detail. Manage your customer experience
                from one place.
              </p>
            </div>

            <button
              onClick={fetchOrders}
              className="bg-[#542B35] hover:bg-[#70404B] text-white px-7 py-4 rounded-lg text-[10px] font-semibold tracking-[0.2em] transition-all shadow-lg shadow-black/20"
            >
              ↻ &nbsp; REFRESH ORDERS
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1500px] mx-auto px-5 md:px-10 py-9 md:py-12">
        {/* STATISTICS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4 mb-10">
          {stats.map((stat, index) => (
            <button
              key={stat.label}
              onClick={() => setStatusFilter(stat.filter)}
              className={`text-left p-5 md:p-6 rounded-xl border transition-all hover:-translate-y-1 hover:shadow-lg ${
                statusFilter === stat.filter
                  ? "bg-[#542B35] text-white border-[#542B35] shadow-md"
                  : "bg-[#F5F0E8] border-[#D7CCC0] hover:border-[#542B35]"
              }`}
            >
              <p
                className={`text-[9px] uppercase tracking-[0.18em] ${
                  statusFilter === stat.filter
                    ? "text-[#E6C6CB]"
                    : "text-[#85766E]"
                }`}
              >
                {stat.label}
              </p>
              <p className="text-3xl md:text-4xl font-serif mt-3">
                {stat.value}
              </p>
              <div
                className={`mt-4 h-[2px] w-9 ${
                  statusFilter === stat.filter
                    ? "bg-[#D5A8B0]"
                    : index === 0
                      ? "bg-[#542B35]"
                      : "bg-[#B9AAA0]"
                }`}
              />
            </button>
          ))}
        </div>

        {/* PAGE HEADING */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[#8A7770] text-[9px] tracking-[0.3em]">
              CUSTOMER ACTIVITY
            </p>
            <h2 className="text-3xl md:text-4xl font-serif mt-2">
              All Orders
            </h2>
          </div>

          <p className="text-xs text-[#85766E]">
            SHOWING{" "}
            <span className="font-bold text-[#542B35]">
              {filteredOrders.length}
            </span>{" "}
            OF {orders.length} ORDERS
          </p>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="mb-6 p-4 bg-[#F5F0E8] border border-[#D7CCC0] rounded-lg text-sm">
            {message}
          </div>
        )}

        {/* SEARCH AND FILTERS */}
        <div className="bg-[#F5F0E8] border border-[#D7CCC0] rounded-2xl p-4 md:p-6 mb-7 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] tracking-[0.2em] text-[#85766E] mb-2">
                SEARCH ORDERS
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A7770]">
                  ⌕
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Order ID, customer name or phone..."
                  className="w-full bg-white border border-[#D7CCC0] rounded-lg pl-11 pr-4 py-4 text-sm outline-none focus:border-[#542B35] focus:ring-2 focus:ring-[#542B35]/10 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[9px] tracking-[0.2em] text-[#85766E] mb-2">
                  ORDER STATUS
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-white border border-[#D7CCC0] rounded-lg px-3 py-4 text-xs outline-none focus:border-[#542B35]"
                >
                  <option value="all">All statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] tracking-[0.2em] text-[#85766E] mb-2">
                  PAYMENT
                </label>
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="w-full bg-white border border-[#D7CCC0] rounded-lg px-3 py-4 text-xs outline-none focus:border-[#542B35]"
                >
                  <option value="all">All payments</option>
                  {paymentOptions.map((status) => (
                    <option key={status} value={status}>
                      {paymentLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] tracking-[0.2em] text-[#85766E] mb-2">
                  DATE
                </label>
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full bg-white border border-[#D7CCC0] rounded-lg px-3 py-4 text-xs outline-none focus:border-[#542B35]"
                >
                  <option value="all">All time</option>
                  <option value="today">Today</option>
                  <option value="7days">Last 7 days</option>
                  <option value="30days">Last 30 days</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center mt-5 pt-4 border-t border-[#D7CCC0]">
            <p className="text-[10px] text-[#85766E]">
              FILTER YOUR ORDER ARCHIVE
            </p>
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPaymentFilter("all");
                setDateFilter("all");
              }}
              className="text-[10px] font-semibold tracking-[0.15em] text-[#542B35] hover:underline underline-offset-4"
            >
              CLEAR FILTERS ×
            </button>
          </div>
        </div>

        {/* ORDER TABLE */}
        <div className="bg-[#F5F0E8] border border-[#D7CCC0] rounded-2xl overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-5 md:px-7 py-5 border-b border-[#D7CCC0]">
            <div>
              <p className="text-[9px] tracking-[0.25em] text-[#8A7770]">
                RA-X COLLECTION
              </p>
              <h3 className="font-serif text-2xl mt-1">Order records</h3>
            </div>
            <span className="text-[10px] tracking-widest text-[#85766E]">
              LIVE DATA
            </span>
          </div>

          {filteredOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead>
                  <tr className="bg-[#EAE1D5] text-[9px] uppercase tracking-[0.18em] text-[#85766E]">
                    <th className="px-6 py-4 font-semibold">Order</th>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Total</th>
                    <th className="px-6 py-4 font-semibold">Payment</th>
                    <th className="px-6 py-4 font-semibold">Order status</th>
                    <th className="px-6 py-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#DED3C8]">
                  {filteredOrders.map((order) => {
                    const orderStatus = (
                      order.status || "pending"
                    ).toLowerCase();

                    const paymentStatus = (
                      order.payment_status || "pending"
                    ).toLowerCase();

                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-white/70 transition-colors"
                      >
                        <td className="px-6 py-5">
                          <p className="font-semibold text-sm">
                            #{order.id.slice(0, 8).toUpperCase()}
                          </p>
                          <p className="text-[10px] text-[#96877E] mt-1">
                            {(order.items || []).length} product(s)
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-semibold text-sm">
                            {order.customer_name || "Customer"}
                          </p>
                          <p className="text-xs text-[#8A7770] mt-1">
                            {order.phone || "No phone provided"}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <p className="text-xs font-medium">
                            {new Date(order.created_at).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </p>
                          <p className="text-[10px] text-[#96877E] mt-1">
                            {new Date(order.created_at).toLocaleTimeString(
                              "en-IN",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-semibold text-sm">
                            {formatPrice(order.total)}
                          </p>
                          <p className="text-[10px] text-[#96877E] mt-1">
                            {order.payment_method || "COD"}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex border rounded-full px-3 py-1.5 text-[9px] font-semibold ${paymentStyle(paymentStatus)}`}
                          >
                            {paymentLabel(paymentStatus)}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <select
                            value={orderStatus}
                            disabled={updatingId === order.id}
                            onChange={(e) =>
                              updateStatus(order.id, e.target.value)
                            }
                            className={`max-w-[145px] border rounded-full px-3 py-2 text-[10px] font-semibold capitalize outline-none cursor-pointer disabled:opacity-50 ${statusStyle(orderStatus)}`}
                          >
                            {statuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-6 py-5 text-right">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="inline-flex items-center justify-center bg-[#542B35] hover:bg-[#713F4B] text-white px-5 py-3 rounded-lg text-[9px] font-semibold tracking-[0.15em] transition-all shadow-sm hover:shadow-md"
                          >
                            VIEW DETAILS →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-20 text-center">
              <p className="text-4xl font-serif text-[#A99A91]">RA-X</p>
              <h3 className="font-serif text-2xl mt-4">No orders found</h3>
              <p className="text-sm text-[#8A7770] mt-2">
                Try changing your search or filters.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPaymentFilter("all");
                  setDateFilter("all");
                }}
                className="mt-6 bg-[#542B35] hover:bg-[#713F4B] text-white px-6 py-3 rounded-lg text-[10px] tracking-widest transition-all"
              >
                RESET FILTERS
              </button>
            </div>
          )}
        </div>

        <footer className="flex flex-col sm:flex-row justify-between gap-3 mt-8 text-[9px] tracking-[0.2em] text-[#8A7770]">
          <p>RA-X — SECOND HAND. FIRST CHOICE.</p>
          <p>THE DARK ARCHIVE · ORDER MANAGEMENT</p>
        </footer>
      </section>
    </main>
  );
}
