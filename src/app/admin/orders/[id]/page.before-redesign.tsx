
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

type OrderItem = {
  id?: string;
  product_id?: string;
  name: string;
  price: number;
  size?: string;
  quantity: number;
  image?: string;
};

type Order = {
  id: string;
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

const statuses = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

export default function OrderDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const orderId =
    typeof params.id === "string" ? params.id : "";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [courier, setCourier] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");

  useEffect(() => {
    if (orderId) fetchOrder();
  }, [orderId]);

  async function fetchOrder() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (error || !data) {
      setMessage(error?.message || "Order not found.");
      setOrder(null);
    } else {
      const currentOrder = data as Order;
      setOrder(currentOrder);
      setCourier(currentOrder.courier_name || "");
      setTrackingId(currentOrder.tracking_id || "");
      setTrackingUrl(currentOrder.tracking_url || "");
    }

    setLoading(false);
  }

  async function updateStatus(status: string) {
    if (!order) return;

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", order.id);

    if (error) {
      setMessage("Unable to update status: " + error.message);
    } else {
      setOrder({ ...order, status });
      setMessage("Order status updated successfully.");
    }

    setSaving(false);
  }

  async function saveShipping() {
    if (!order) return;

    if (!courier.trim() || !trackingId.trim() || !trackingUrl.trim()) {
      setMessage("Please complete all shipping fields.");
      return;
    }

    try {
      const parsedUrl = new URL(trackingUrl.trim());

      if (
        parsedUrl.protocol !== "https:" &&
        parsedUrl.protocol !== "http:"
      ) {
        setMessage("Please enter a valid tracking URL.");
        return;
      }
    } catch {
      setMessage("Please enter a valid tracking URL.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("orders")
      .update({
        courier_name: courier.trim(),
        tracking_id: trackingId.trim(),
        tracking_url: trackingUrl.trim(),
      })
      .eq("id", order.id);

    if (error) {
      setMessage("Unable to save shipping details: " + error.message);
    } else {
      setOrder({
        ...order,
        courier_name: courier.trim(),
        tracking_id: trackingId.trim(),
        tracking_url: trackingUrl.trim(),
      });
      setMessage("Shipping details saved successfully.");
    }

    setSaving(false);
  }

  function formatPrice(value: number | null | undefined) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
  }

  function statusStyle(status: string) {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800";
      case "shipped":
        return "bg-blue-100 text-blue-800";
      case "confirmed":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f7f5] flex items-center justify-center">
        <p className="text-sm tracking-widest text-gray-500">
          LOADING ORDER...
        </p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="min-h-screen bg-[#f7f7f5] p-8">
        <Link href="/admin/orders" className="text-sm underline">
          Back to Orders
        </Link>
        <p className="mt-8 text-red-600">
          {message || "Order not found."}
        </p>
      </main>
    );
  }

  const paymentStatus = (
    order.payment_status || "pending"
  ).toLowerCase();

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#171717]">
      <header className="bg-white border-b border-gray-200 px-6 md:px-12 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[0.25em]">
              RA-X
            </h1>
            <p className="text-[10px] tracking-[0.3em] text-gray-500 mt-1">
              ORDER MANAGEMENT
            </p>
          </div>

          <Link
            href="/admin/orders"
            className="border border-black px-4 py-3 text-xs tracking-widest hover:bg-black hover:text-white transition"
          >
            BACK TO ORDERS
          </Link>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-6 md:px-12 py-9">
        <button
          onClick={() => router.push("/admin/orders")}
          className="text-sm text-gray-500 hover:text-black mb-6"
        >
          ← All Orders
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8">
          <div>
            <p className="text-xs tracking-[0.25em] text-gray-500">
              ORDER DETAILS
            </p>
            <h2 className="text-3xl font-semibold mt-2">
              #{order.id.slice(0, 8).toUpperCase()}
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              {new Date(order.created_at).toLocaleString("en-IN")}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs tracking-widest text-gray-500">
              ORDER STATUS
            </span>
            <select
              value={order.status}
              disabled={saving}
              onChange={(e) => updateStatus(e.target.value)}
              className="bg-white border border-gray-300 px-4 py-3 text-sm capitalize min-w-48"
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {message && (
          <div className="bg-white border border-gray-200 px-5 py-4 mb-6 text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white border border-gray-200 p-6 md:p-8">
              <h3 className="font-semibold text-lg mb-6">
                Customer Information
              </h3>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-gray-500 mb-2">CUSTOMER NAME</p>
                  <p className="font-medium">
                    {order.customer_name || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-2">PHONE NUMBER</p>
                  <p className="font-medium">
                    {order.phone || "Not available"}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-500 mb-2">
                    DELIVERY ADDRESS
                  </p>
                  <p className="text-sm leading-6 text-gray-700">
                    {[
                      order.address,
                      order.city,
                      order.state,
                      order.postal_code,
                    ].filter(Boolean).join(", ") || "Address not available"}
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-white border border-gray-200 p-6 md:p-8">
              <h3 className="font-semibold text-lg mb-6">
                Ordered Products
              </h3>

              <div className="space-y-5">
                {(Array.isArray(order.items) ? order.items : []).map(
                  (item, index) => (
                    <div
                      key={`${item.product_id || item.id || item.name}-${index}`}
                      className="flex items-center gap-4 border-b border-gray-100 pb-5"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-20 h-24 object-cover bg-gray-100"
                        />
                      ) : (
                        <div className="w-20 h-24 bg-gray-100" />
                      )}

                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-gray-500 mt-2">
                          Size: {item.size || "N/A"}
                        </p>
                        <p className="text-sm text-gray-500">
                          Quantity: {item.quantity}
                        </p>
                      </div>

                      <p className="font-semibold text-sm">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  )
                )}
              </div>
            </section>

            <section className="bg-white border border-gray-200 p-6 md:p-8">
              <h3 className="font-semibold text-lg mb-6">
                Shipping & Tracking
              </h3>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs text-gray-500 mb-2">
                    COURIER COMPANY
                  </label>
                  <input
                    value={courier}
                    onChange={(e) => setCourier(e.target.value)}
                    placeholder="e.g. Delhivery"
                    className="w-full border border-gray-300 px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-2">
                    TRACKING NUMBER
                  </label>
                  <input
                    value={trackingId}
                    onChange={(e) => setTrackingId(e.target.value)}
                    placeholder="Enter tracking number"
                    className="w-full border border-gray-300 px-4 py-3 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs text-gray-500 mb-2">
                    TRACKING URL
                  </label>
                  <input
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    placeholder="https://courier-company.com/track"
                    className="w-full border border-gray-300 px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <button
                onClick={saveShipping}
                disabled={saving}
                className="mt-5 bg-black text-white px-7 py-3 text-xs tracking-widest hover:bg-[#b28b45] transition disabled:opacity-50"
              >
                {saving ? "SAVING..." : "SAVE SHIPPING DETAILS"}
              </button>

              {order.tracking_url && (
                <p className="mt-5 text-sm">
                  <a
                    href={order.tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    Open tracking page →
                  </a>
                </p>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <section className="bg-white border border-gray-200 p-6">
              <h3 className="font-semibold text-lg mb-5">
                Payment Summary
              </h3>

              <div className="mb-5">
                <span className={`inline-block px-3 py-2 text-xs font-semibold capitalize ${statusStyle(paymentStatus)}`}>
                  {paymentStatus.replace("_", " ")}
                </span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">Payment method</span>
                  <span className="font-medium text-right">
                    {order.payment_method || "COD"}
                  </span>
                </div>

                {order.advance_payment_method && (
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">Advance method</span>
                    <span className="font-medium text-right">
                      {order.advance_payment_method}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-gray-500">Amount paid</span>
                  <span className="font-medium">
                    {formatPrice(order.amount_paid)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Amount due</span>
                  <span className="font-medium">
                    {formatPrice(order.amount_due)}
                  </span>
                </div>

                {(order.razorpay_payment_id || order.transaction_reference) && (
                  <div className="border-t pt-4">
                    <p className="text-xs text-gray-500 mb-2">
                      PAYMENT REFERENCE
                    </p>
                    <p className="text-xs break-all">
                      {order.razorpay_payment_id || order.transaction_reference}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="bg-white border border-gray-200 p-6">
              <h3 className="font-semibold text-lg mb-5">
                Order Total
              </h3>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Delivery</span>
                  <span>{formatPrice(order.delivery)}</span>
                </div>

                <div className="border-t pt-4 flex justify-between font-semibold text-lg">
                  <span>Total</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
            </section>

            <section className="bg-[#171717] text-white p-6">
              <p className="text-xs tracking-[0.25em] text-[#c6a15b]">
                RA-X
              </p>
              <h3 className="text-xl font-semibold mt-3">
                Order Overview
              </h3>
              <p className="text-sm text-gray-300 mt-3">
                Review customer, payment and shipping information for this order.
              </p>
              <div className="border-t border-gray-700 mt-5 pt-5">
                <p className="text-xs text-gray-400">CURRENT STATUS</p>
                <p className="font-semibold capitalize mt-2">
                  {order.status}
                </p>
              </div>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
