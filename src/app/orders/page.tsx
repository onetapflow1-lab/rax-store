
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

type OrderItem = {
  product_id?: string | number;
  name: string;
  price: number;
  size: string;
  quantity: number;
  image: string;
};

type Order = {
  id: string;
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  status: string;
  customer_name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  payment_method: string;
  payment_status?: string | null;
  amount_paid?: number | null;
  amount_due?: number | null;
  advance_required?: number | null;
  advance_payment_method?: string | null;
  created_at: string;
  courier_name?: string | null;
  tracking_id?: string | null;
  tracking_url?: string | null;
};

function formatPrice(price: number) {
  return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

function getStatusStyle(status: string) {
  switch ((status || "pending").toLowerCase()) {
    case "confirmed":
      return "bg-green-50 text-green-700 border-green-200";
    case "shipped":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "cancelled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

function getStatusLabel(status: string) {
  const value = (status || "pending").toLowerCase();

  const labels: Record<string, string> = {
    pending: "Order Placed",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  return labels[value] || value.replace(/_/g, " ");
}

function getSafeTrackingUrl(value?: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch {
    return null;
  }

  return null;
}

function getPaymentStatus(order: Order) {
  const storedStatus = (order.payment_status || "").toLowerCase();

  if (storedStatus) {
    if (storedStatus.includes("partial")) return "Partially Paid";
    if (storedStatus === "paid" || storedStatus === "captured" || storedStatus === "completed") {
      return "Paid";
    }
    if (storedStatus === "pending" || storedStatus === "unpaid" || storedStatus === "failed") {
      return storedStatus === "failed" ? "Payment Failed" : "Pending";
    }

    return storedStatus.replace(/_/g, " ");
  }

  const paid = Number(order.amount_paid || 0);
  const total = Number(order.total || 0);

  if (total > 0 && paid >= total) return "Paid";
  if (paid > 0) return "Partially Paid";

  return "Pending";
}

function getPaymentStatusStyle(status: string) {
  if (status === "Paid") {
    return "bg-green-50 text-green-700 border-green-200";
  }

  if (status === "Partially Paid") {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }

  if (status === "Payment Failed") {
    return "bg-red-50 text-red-700 border-red-200";
  }

  return "bg-amber-50 text-amber-700 border-amber-200";
}

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function refreshOrders() {
    setRefreshing(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const { data, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });

      if (orderError) {
        setError(orderError.message);
      } else {
        setOrders((data || []) as Order[]);
      }
    } catch {
      setError("Something went wrong while refreshing your orders.");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    async function fetchOrders() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        const { data, error: orderError } = await supabase
          .from("orders")
          .select("*")
          .eq("user_id", authData.user.id)
          .order("created_at", { ascending: false });

        if (orderError) {
          setError(orderError.message);
        } else {
          setOrders((data || []) as Order[]);
        }
      } catch {
        setError("Something went wrong while loading your orders.");
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f7f4]">
        <div className="text-center">
          <p className="text-3xl font-black tracking-[0.2em]">
            RA-X<span className="text-[#b99a5b]">.</span>
          </p>
          <p className="mt-4 text-xs tracking-[0.3em] text-gray-500">
            LOADING YOUR ORDERS
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f7f4] text-[#171717]">
      <header className="border-b border-[#e8e4dc] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 md:px-10">
          <Link href="/" className="text-3xl font-black tracking-tight">
            RA-X<span className="text-[#b99a5b]">.</span>
          </Link>

          <Link
            href="/shop"
            className="border-b border-black pb-1 text-xs font-bold tracking-[0.15em] transition hover:text-[#b99a5b]"
          >
            CONTINUE SHOPPING ↗
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-16">
        <section className="mb-12">
          <p className="mb-4 text-xs font-bold tracking-[0.3em] text-[#a4864b]">
            YOUR RA-X ACCOUNT / ORDERS
          </p>

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-4xl font-black tracking-tight md:text-6xl">
                MY ORDERS<span className="text-[#b99a5b]">.</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-gray-500">
                Every find, every purchase. Keep track of your RA-X
                pieces and their delivery journey.
              </p>
            </div>

            <div className="border border-[#e5dfd3] bg-white px-7 py-5">
              <p className="text-xs tracking-[0.2em] text-gray-500">
                TOTAL ORDERS
              </p>
              <p className="mt-2 text-4xl font-bold">
                {orders.length.toString().padStart(2, "0")}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <button
              onClick={refreshOrders}
              disabled={refreshing}
              className="border border-black bg-white px-6 py-3 text-xs font-bold tracking-[0.15em] transition hover:bg-black hover:text-white disabled:opacity-50"
            >
              {refreshing ? "REFRESHING..." : "↻ REFRESH ORDER STATUS"}
            </button>
          </div>
        </section>

        {error && (
          <div className="mb-8 border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            Unable to load orders: {error}
          </div>
        )}

        {!error && orders.length === 0 && (
          <section className="border border-[#e8e2d7] bg-white px-6 py-20 text-center md:py-28">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f8f7f4] text-3xl">
              ♡
            </div>

            <p className="mt-7 text-xs font-bold tracking-[0.3em] text-[#a4864b]">
              YOUR COLLECTION STARTS HERE
            </p>

            <h2 className="mt-4 text-3xl font-black md:text-4xl">
              NO ORDERS YET.
            </h2>

            <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-gray-500">
              You haven't placed an order yet. Discover unique
              thrift finds and give your wardrobe a new story.
            </p>

            <Link
              href="/shop"
              className="mt-9 inline-block bg-black px-10 py-4 text-xs font-bold tracking-[0.2em] text-white transition hover:bg-[#b99a5b]"
            >
              EXPLORE THE COLLECTION ↗
            </Link>
          </section>
        )}

        <div className="space-y-9">
          {orders.map((order) => {
            const trackingUrl = getSafeTrackingUrl(order.tracking_url);
            const paymentStatus = getPaymentStatus(order);
            const amountPaid = Number(order.amount_paid || 0);
            const amountDue =
              order.amount_due != null
                ? Number(order.amount_due)
                : Math.max(0, Number(order.total || 0) - amountPaid);

            return (
              <section
                key={order.id}
                className="overflow-hidden border border-[#e8e2d7] bg-white shadow-[0_5px_25px_rgba(0,0,0,0.025)]"
              >
                <div className="flex flex-col justify-between gap-5 border-b border-[#eeeae3] px-6 py-7 md:flex-row md:items-center md:px-9">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.25em] text-gray-400">
                      ORDER REFERENCE
                    </p>
                    <p className="mt-2 break-all text-sm font-bold">
                      #{order.id}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <span
                      className={`border px-4 py-2 text-[10px] font-bold uppercase tracking-[0.15em] ${getStatusStyle(order.status)}`}
                    >
                      ● {getStatusLabel(order.status)}
                    </span>

                    <p className="text-lg font-black">
                      {formatPrice(order.total)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-8 px-6 py-8 md:grid-cols-[1.5fr_1fr] md:px-9">
                  <div>
                    <div className="mb-6 flex items-center justify-between">
                      <h3 className="text-xs font-bold tracking-[0.2em]">
                        ITEMS IN YOUR ORDER
                      </h3>
                      <span className="text-xs text-gray-400">
                        {order.items?.length || 0} ITEM(S)
                      </span>
                    </div>

                    <div className="space-y-6">
                      {(order.items || []).map((item, index) => (
                        <div
                          key={`${item.product_id || item.name}-${index}`}
                          className="flex gap-5 border-b border-[#f0ede7] pb-6 last:border-0"
                        >
                          <div className="h-28 w-24 shrink-0 overflow-hidden bg-[#f5f3ef]">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-gray-400">
                                RA-X
                              </div>
                            )}
                          </div>

                          <div className="flex flex-1 flex-col justify-center">
                            <h4 className="text-sm font-bold uppercase tracking-wide">
                              {item.name}
                            </h4>

                            <p className="mt-2 text-xs text-gray-500">
                              Size: {item.size || "N/A"}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Quantity: {item.quantity}
                            </p>

                            <p className="mt-3 text-sm font-bold">
                              {formatPrice(Number(item.price) * item.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-7">
                    <div className="bg-[#f8f7f4] p-6">
                      <div className="mb-5 flex items-center gap-3">
                        <span className="text-xl">⌖</span>
                        <h3 className="text-xs font-bold tracking-[0.2em]">
                          DELIVERY ADDRESS
                        </h3>
                      </div>

                      <p className="text-sm font-bold">
                        {order.customer_name}
                      </p>

                      <p className="mt-2 text-sm leading-6 text-gray-500">
                        {order.address}
                        <br />
                        {order.city}, {order.state}
                        <br />
                        PIN: {order.postal_code}
                      </p>

                      <p className="mt-4 border-t border-[#e7e2d8] pt-4 text-xs text-gray-500">
                        PHONE: {order.phone}
                      </p>
                    </div>

                    <div className="border border-[#eeeae3] p-6">
                      <h3 className="mb-5 text-xs font-bold tracking-[0.2em]">
                        ORDER SUMMARY
                      </h3>

                      <div className="space-y-4 text-sm">
                        <div className="flex justify-between text-gray-500">
                          <span>Subtotal</span>
                          <span>{formatPrice(order.subtotal)}</span>
                        </div>

                        <div className="flex justify-between text-gray-500">
                          <span>Delivery</span>
                          <span>
                            {Number(order.delivery) === 0
                              ? "FREE"
                              : formatPrice(order.delivery)}
                          </span>
                        </div>

                        <div className="border-t border-[#eeeae3] pt-5">
                          <div className="flex justify-between text-base font-black">
                            <span>ORDER TOTAL</span>
                            <span>{formatPrice(order.total)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* PAYMENT STATUS */}
                    <div className="border border-[#eeeae3] p-6">
                      <div className="mb-5 flex items-center justify-between gap-3">
                        <h3 className="text-xs font-bold tracking-[0.2em]">
                          PAYMENT DETAILS
                        </h3>

                        <span
                          className={`border px-3 py-2 text-[10px] font-bold uppercase tracking-wider ${getPaymentStatusStyle(paymentStatus)}`}
                        >
                          {paymentStatus}
                        </span>
                      </div>

                      <div className="space-y-4 text-sm">
                        <div className="flex justify-between gap-3 text-gray-500">
                          <span>Payment method</span>
                          <span className="text-right font-semibold text-[#171717]">
                            {order.payment_method || "Cash on Delivery"}
                          </span>
                        </div>

                        {order.advance_payment_method && (
                          <div className="flex justify-between gap-3 text-gray-500">
                            <span>Advance payment method</span>
                            <span className="text-right font-semibold text-[#171717]">
                              {order.advance_payment_method}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between gap-3 text-gray-500">
                          <span>Amount paid</span>
                          <span className="font-bold text-green-700">
                            {formatPrice(amountPaid)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3 text-gray-500">
                          <span>Remaining amount due</span>
                          <span className="font-bold text-[#171717]">
                            {formatPrice(amountDue)}
                          </span>
                        </div>

                        {order.payment_method === "COD" &&
  Number(order.advance_required || 0) > 0 && (
    <div className="flex justify-between gap-3 border-t border-[#eeeae3] pt-4 text-gray-500">
      <span>Required COD advance</span>
      <span className="font-semibold text-[#171717]">
        {formatPrice(Number(order.advance_required))}
      </span>
    </div>
  )}
                      </div>

                      <p className="mt-5 border-t border-[#eeeae3] pt-4 text-xs leading-5 text-gray-400">
                        Payment information reflects the latest details
                        recorded for this order.
                      </p>
                    </div>
                  </div>
                </div>

                {/* SHIPPING & TRACKING */}
                <div className="border-t border-[#eeeae3] px-6 py-7 md:px-9">
                  <div className="mb-5 flex items-center gap-3">
                    <span className="text-xl">↗</span>
                    <h3 className="text-xs font-bold tracking-[0.2em]">
                      SHIPPING & TRACKING
                    </h3>
                  </div>

                  {order.courier_name || order.tracking_id || trackingUrl ? (
                    <div className="grid gap-5 bg-[#f8f7f4] p-6 sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400">
                          COURIER COMPANY
                        </p>
                        <p className="mt-2 text-sm font-bold">
                          {order.courier_name || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400">
                          TRACKING NUMBER
                        </p>
                        <p className="mt-2 break-all text-sm font-bold">
                          {order.tracking_id || "Not provided"}
                        </p>
                      </div>

                      {trackingUrl && (
                        <div className="sm:col-span-2">
                          <a
                            href={trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block bg-black px-7 py-4 text-xs font-bold tracking-[0.15em] text-white transition hover:bg-[#b99a5b]"
                          >
                            TRACK YOUR ORDER ↗
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="bg-[#f8f7f4] p-6 text-sm leading-6 text-gray-500">
                      Your shipping and tracking details will appear here
                      once they have been added by RA-X.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eeeae3] bg-[#fcfbf9] px-6 py-5 md:px-9">
                  <p className="text-[10px] font-semibold tracking-[0.15em] text-gray-400">
                    THANK YOU FOR CHOOSING RA-X.
                  </p>

                  <Link
                    href="/shop"
                    className="text-xs font-bold tracking-[0.12em] transition hover:text-[#b99a5b]"
                  >
                    SHOP MORE ↗
                  </Link>
                </div>
              </section>
            );
          })}
        </div>

        <footer className="mt-20 border-t border-[#e5dfd3] py-9 text-center">
          <p className="text-2xl font-black tracking-tight">
            RA-X<span className="text-[#b99a5b]">.</span>
          </p>
          <p className="mt-3 text-[10px] tracking-[0.3em] text-gray-400">
            THRIFT. REDEFINED.
          </p>
          <p className="mt-2 text-xs text-gray-400">
            © 2026 RA-X. ALL RIGHTS RESERVED.
          </p>
        </footer>
      </div>
    </main>
  );
}
