
"use client";

import { useEffect, useState } from "react";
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
  razorpay_payment_id?: string | null;
  transaction_reference?: string | null;
  advance_payment_method?: string | null;
  courier_name?: string | null;
  tracking_id?: string | null;
  tracking_url?: string | null;
  status: string;
  created_at: string;
};

type ShippingDraft = {
  courier_name: string;
  tracking_id: string;
  tracking_url: string;
};

const statuses = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

export default function AdminOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [savingShippingId, setSavingShippingId] = useState<string | null>(null);
  const [shippingDrafts, setShippingDrafts] = useState<
    Record<string, ShippingDraft>
  >({});
  const [filter, setFilter] = useState("all");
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

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Unable to load orders: " + error.message);
    } else {
      const loadedOrders = (data || []) as Order[];
      setOrders(loadedOrders);

      setShippingDrafts((previous) => {
        const updated = { ...previous };

        loadedOrders.forEach((order) => {
          updated[order.id] = {
            courier_name:
              previous[order.id]?.courier_name ?? order.courier_name ?? "",
            tracking_id:
              previous[order.id]?.tracking_id ?? order.tracking_id ?? "",
            tracking_url:
              previous[order.id]?.tracking_url ?? order.tracking_url ?? "",
          };
        });

        return updated;
      });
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

  function updateShippingField(
    orderId: string,
    field: keyof ShippingDraft,
    value: string
  ) {
    setShippingDrafts((previous) => ({
      ...previous,
      [orderId]: {
        courier_name:
          previous[orderId]?.courier_name || "",
        tracking_id:
          previous[orderId]?.tracking_id || "",
        tracking_url:
          previous[orderId]?.tracking_url || "",
        [field]: value,
      },
    }));
  }

  async function saveShippingDetails(orderId: string) {
    const details = shippingDrafts[orderId];

    if (!details) return;

    const courierName = details.courier_name.trim();
    const trackingId = details.tracking_id.trim();
    const trackingUrl = details.tracking_url.trim();

    if (!courierName || !trackingId || !trackingUrl) {
      setMessage("Please enter courier name, tracking number and tracking URL.");
      return;
    }

    try {
      const parsedUrl = new URL(trackingUrl);

      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        setMessage("Please enter a valid tracking URL.");
        return;
      }
    } catch {
      setMessage("Please enter a valid tracking URL.");
      return;
    }

    setSavingShippingId(orderId);
    setMessage("");

    const { error } = await supabase
      .from("orders")
      .update({
        courier_name: courierName,
        tracking_id: trackingId,
        tracking_url: trackingUrl,
      })
      .eq("id", orderId);

    if (error) {
      setMessage("Unable to save shipping details: " + error.message);
    } else {
      setMessage("Shipping details saved successfully.");
      await fetchOrders();
    }

    setSavingShippingId(null);
  }

  const filteredOrders =
    filter === "all"
      ? orders
      : orders.filter((order) => order.status === filter);

  const formatPrice = (price: number | null | undefined) =>
    "₹" + Number(price || 0).toLocaleString("en-IN");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        Loading orders...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <h2 className="text-2xl font-semibold">Access denied</h2>
        <Link href="/admin/login" className="underline">
          Return to login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f6] text-black">
      <header className="bg-white border-b px-6 md:px-12 py-5 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-[0.25em]">RA-X</h1>
          <p className="text-xs text-gray-500 tracking-widest mt-1">
            ORDER MANAGEMENT
          </p>
        </div>

        <Link
          href="/admin"
          className="text-xs tracking-widest border border-black px-5 py-3 hover:bg-black hover:text-white transition"
        >
          BACK TO DASHBOARD
        </Link>
      </header>

      <section className="max-w-7xl mx-auto px-6 md:px-12 py-10">
        <div className="mb-8">
          <p className="text-xs tracking-[0.3em] text-gray-500">
            CUSTOMER ORDERS
          </p>
          <h2 className="text-3xl font-semibold mt-2">Orders</h2>
          <p className="text-sm text-gray-500 mt-2">
            Manage and track your customer orders.
          </p>
        </div>

        {message && (
          <div className="bg-white border p-4 mb-6 text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            ["All Orders", orders.length],
            ["Pending", orders.filter((o) => o.status === "pending").length],
            ["Confirmed", orders.filter((o) => o.status === "confirmed").length],
            ["Shipped", orders.filter((o) => o.status === "shipped").length],
            ["Delivered", orders.filter((o) => o.status === "delivered").length],
          ].map(([label, count]) => (
            <div key={label} className="bg-white border p-5">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-2xl font-semibold mt-2">{count}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h3 className="text-xl font-semibold">All Orders</h3>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-gray-300 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Orders</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-6">
          {filteredOrders.map((order) => {
            const paymentStatus = (order.payment_status || "pending").toLowerCase();

            const paymentLabel =
              paymentStatus === "paid"
                ? "Paid"
                : paymentStatus === "partially_paid"
                  ? "Partially Paid"
                  : paymentStatus === "failed"
                    ? "Failed"
                    : paymentStatus === "refunded"
                      ? "Refunded"
                      : "Pending";

            const paymentColor =
              paymentStatus === "paid"
                ? "bg-green-100 text-green-800"
                : paymentStatus === "partially_paid"
                  ? "bg-yellow-100 text-yellow-800"
                  : paymentStatus === "failed"
                    ? "bg-red-100 text-red-800"
                    : "bg-gray-100 text-gray-700";

            const shipping = shippingDrafts[order.id] || {
              courier_name: order.courier_name || "",
              tracking_id: order.tracking_id || "",
              tracking_url: order.tracking_url || "",
            };

            return (
              <article
                key={order.id}
                className="bg-white border border-gray-200 p-6 md:p-8"
              >
                <div className="flex flex-wrap justify-between gap-5 border-b pb-5">
                  <div>
                    <p className="text-xs tracking-widest text-gray-500">
                      ORDER ID
                    </p>
                    <div className="flex items-center gap-4 mt-2">
  <h3 className="font-semibold">
    #{order.id.slice(0, 8).toUpperCase()}
  </h3>

  <Link
    href={`/admin/orders/${order.id}`}
    className="text-xs font-semibold text-[#a88746] underline underline-offset-4"
  >
    VIEW DETAILS
  </Link>
</div>
                    <p className="text-xs text-gray-400 mt-2">
                      {new Date(order.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="min-w-48">
                    <label className="text-xs text-gray-500 tracking-widest">
                      ORDER STATUS
                    </label>
                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                      className="block w-full mt-2 border border-gray-300 bg-white p-3 text-sm capitalize disabled:opacity-50"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-8 py-6 border-b">
                  <div>
                    <h4 className="text-xs tracking-widest text-gray-500 mb-4">
                      CUSTOMER DETAILS
                    </h4>
                    <p className="font-medium">
                      {order.customer_name || "Customer"}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      {order.phone || "Phone not provided"}
                    </p>
                    <p className="text-sm text-gray-600 mt-3 leading-6">
                      {[
                        order.address,
                        order.city,
                        order.state,
                        order.postal_code,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Address not available"}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs tracking-widest text-gray-500 mb-4">
                      PAYMENT DETAILS
                    </h4>

                    <p className="text-sm">
                      Method: {order.payment_method || "COD"}
                    </p>

                    {order.advance_payment_method && (
                      <p className="text-sm text-gray-600 mt-2">
                        Advance method: {order.advance_payment_method}
                      </p>
                    )}

                    <div className="mt-3">
                      <span className={`inline-block px-3 py-1 text-xs font-semibold ${paymentColor}`}>
                        Payment: {paymentLabel}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-gray-500">Amount paid</span>
                        <span className="font-medium">
                          {formatPrice(order.amount_paid)}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-gray-500">Amount due</span>
                        <span className="font-medium">
                          {formatPrice(order.amount_due)}
                        </span>
                      </div>
                    </div>

                    {(order.razorpay_payment_id || order.transaction_reference) && (
                      <p className="text-xs text-gray-500 mt-4 break-all">
                        Payment reference:{" "}
                        {order.razorpay_payment_id || order.transaction_reference}
                      </p>
                    )}
                  </div>
                </div>

                <div className="py-6 border-b">
                  <h4 className="text-xs tracking-widest text-gray-500 mb-5">
                    SHIPPING & TRACKING
                  </h4>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">
                        Courier company
                      </label>
                      <input
                        type="text"
                        value={shipping.courier_name}
                        onChange={(e) =>
                          updateShippingField(order.id, "courier_name", e.target.value)
                        }
                        placeholder="e.g. Delhivery"
                        className="w-full border border-gray-300 bg-white p-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-gray-600 mb-2">
                        Tracking number
                      </label>
                      <input
                        type="text"
                        value={shipping.tracking_id}
                        onChange={(e) =>
                          updateShippingField(order.id, "tracking_id", e.target.value)
                        }
                        placeholder="Enter tracking number"
                        className="w-full border border-gray-300 bg-white p-3 text-sm"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm text-gray-600 mb-2">
                        Tracking URL
                      </label>
                      <input
                        type="url"
                        value={shipping.tracking_url}
                        onChange={(e) =>
                          updateShippingField(order.id, "tracking_url", e.target.value)
                        }
                        placeholder="https://courier-company.com/track"
                        className="w-full border border-gray-300 bg-white p-3 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => saveShippingDetails(order.id)}
                    disabled={savingShippingId === order.id}
                    className="mt-5 bg-black text-white px-6 py-3 text-xs tracking-widest hover:bg-gray-800 disabled:opacity-50"
                  >
                    {savingShippingId === order.id
                      ? "SAVING..."
                      : "SAVE SHIPPING DETAILS"}
                  </button>

                  {order.tracking_url && (
                    <p className="mt-4 text-sm">
                      <a
                        href={order.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Open saved tracking link
                      </a>
                    </p>
                  )}
                </div>

                <div className="py-6 border-b">
                  <h4 className="text-xs tracking-widest text-gray-500 mb-5">
                    ORDERED PRODUCTS
                  </h4>

                  <div className="space-y-4">
                    {(Array.isArray(order.items) ? order.items : []).map(
                      (item, index) => (
                        <div
                          key={`${item.product_id || item.id || item.name}-${index}`}
                          className="flex items-center gap-4"
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-16 h-20 object-cover bg-gray-100"
                            />
                          ) : (
                            <div className="w-16 h-20 bg-gray-100" />
                          )}

                          <div className="flex-1">
                            <p className="font-medium">{item.name}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              Size: {item.size || "N/A"} · Qty: {item.quantity}
                            </p>
                          </div>

                          <p className="font-medium">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div className="pt-6 max-w-sm ml-auto space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Subtotal</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-500">Delivery</span>
                    <span>{formatPrice(order.delivery)}</span>
                  </div>

                  <div className="flex justify-between border-t pt-4 font-semibold text-lg">
                    <span>Total</span>
                    <span>{formatPrice(order.total)}</span>
                  </div>
                </div>
              </article>
            );
          })}

          {filteredOrders.length === 0 && (
            <div className="bg-white border p-12 text-center text-gray-500">
              No orders found for this filter.
            </div>
          )}
        </div>

        <button
          onClick={fetchOrders}
          className="mt-8 text-xs tracking-widest underline"
        >
          REFRESH ORDERS
        </button>
      </section>
    </main>
  );
}

