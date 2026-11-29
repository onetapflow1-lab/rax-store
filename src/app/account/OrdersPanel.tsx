"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type OrderItem = {
  id?: string | number;
  product_id?: string | number;
  name: string;
  price: number;
  size?: string;
  quantity: number;
  image?: string;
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
  created_at: string;
};

export default function OrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrders() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setError("Please log in to view your orders.");
        setLoading(false);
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

      setLoading(false);
    }

    fetchOrders();
  }, []);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const statusStyle = (status: string) => {
    const value = status.toLowerCase();

    if (value === "confirmed" || value === "delivered") {
      return "bg-green-50 text-green-700";
    }

    if (value === "cancelled" || value === "rejected") {
      return "bg-red-50 text-red-700";
    }

    return "bg-amber-50 text-amber-800";
  };

  if (loading) {
    return (
      <div className="bg-white p-10 text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-gray-500">
          RA-X / ORDERS
        </p>
        <p className="mt-5 text-sm text-gray-500">
          Loading your orders...
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-7">
      <div className="border-b border-gray-200 pb-6">
        <p className="text-xs font-semibold tracking-[0.25em] text-[#a58a58]">
          YOUR PURCHASES
        </p>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-black">
              My Orders
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Every piece you've chosen from RA-X.
            </p>
          </div>

          <span className="text-sm text-gray-500">
            {orders.length} {orders.length === 1 ? "ORDER" : "ORDERS"}
          </span>
        </div>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      )}

      {!error && orders.length === 0 && (
        <div className="border border-gray-200 bg-white px-6 py-16 text-center">
          <div className="text-4xl">◇</div>
          <h3 className="mt-5 text-xl font-semibold text-black">
            Your story starts here.
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
            You haven't placed an order yet. Discover unique thrift pieces
            and find something that feels like you.
          </p>

          <a
            href="/shop"
            className="mt-7 inline-flex bg-black px-9 py-4 text-xs font-semibold tracking-[0.16em] text-white transition hover:bg-[#a58a58]"
          >
            EXPLORE THE COLLECTION ↗
          </a>
        </div>
      )}

      <div className="space-y-6">
        {orders.map((order) => (
          <article
            key={order.id}
            className="border border-gray-200 bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 bg-[#faf9f6] px-5 py-5 md:px-7">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-gray-400">
                  ORDER NUMBER
                </p>
                <p className="mt-2 break-all text-sm font-semibold text-black">
                  #{order.id.slice(0, 8).toUpperCase()}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Placed on {formatDate(order.created_at)}
                </p>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-gray-400">
                  ORDER STATUS
                </p>
                <span
                  className={`inline-block px-4 py-2 text-[10px] font-bold tracking-[0.12em] ${statusStyle(
                    order.status
                  )}`}
                >
                  {order.status.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="space-y-5 p-5 md:p-7">
              {order.items?.map((item, index) => (
                <div
                  key={`${item.product_id ?? item.id ?? index}-${index}`}
                  className="flex items-center gap-4"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden bg-[#f3f1ec]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl text-gray-400">
                        RA-X
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-black">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Size: {item.size || "Not specified"} · Qty:{" "}
                      {item.quantity}
                    </p>
                    <p className="mt-2 text-sm font-medium text-black">
                      ₹{Number(item.price) * item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 border-t border-gray-100 px-5 py-6 md:grid-cols-2 md:px-7">
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#a58a58]">
                  DELIVERY ADDRESS
                </p>
                <p className="mt-3 text-sm font-semibold text-black">
                  {order.customer_name}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {order.phone}
                </p>
                <p className="mt-1 text-sm leading-6 text-gray-500">
                  {order.address}, {order.city}, {order.state} -{" "}
                  {order.postal_code}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#a58a58]">
                  PAYMENT SUMMARY
                </p>

                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span>
                    <span>₹{Number(order.subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-gray-500">
                    <span>Delivery</span>
                    <span>
                      {Number(order.delivery) === 0
                        ? "FREE"
                        : `₹${Number(order.delivery)}`}
                    </span>
                  </div>

                  <div className="flex justify-between border-t border-gray-200 pt-3 font-bold text-black">
                    <span>Total</span>
                    <span>₹{Number(order.total)}</span>
                  </div>

                  <p className="pt-2 text-xs text-gray-400">
                    Payment method: {order.payment_method || "COD"}
                  </p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}