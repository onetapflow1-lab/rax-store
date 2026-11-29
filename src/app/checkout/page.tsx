
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

type CartItem = {
  id: string | number;
  name: string;
  price: number;
  image: string;
  size: string;
  quantity: number;
};

type AddressForm = {
  customer_name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
};

type BillingForm = {
  billing_name: string;
  billing_phone: string;
  billing_address: string;
  billing_city: string;
  billing_state: string;
  billing_postal_code: string;
};

type PaymentMethod = "UPI" | "NETBANKING" | "COD";
type OnlineMethod = "UPI" | "NETBANKING";

type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    contact: string;
  };
  method: {
    upi: boolean;
    netbanking: boolean;
    card: boolean;
    wallet: boolean;
    emi: boolean;
    paylater: boolean;
  };
  theme: {
    color: string;
  };
  handler: (response: RazorpayResponse) => void;
  modal: {
    ondismiss: () => void;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (
    event: string,
    callback: (response: {
      error?: {
        description?: string;
      };
    }) => void
  ) => void;
};

declare global {
  interface Window {
    Razorpay?: new (
      options: RazorpayOptions
    ) => RazorpayInstance;
  }
}

const emptyBilling: BillingForm = {
  billing_name: "",
  billing_phone: "",
  billing_address: "",
  billing_city: "",
  billing_state: "",
  billing_postal_code: "",
};

async function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) {
    return true;
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(!!window.Razorpay);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");
  const [sameBilling, setSameBilling] = useState(true);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("UPI");

  const [advancePaymentMethod, setAdvancePaymentMethod] =
    useState<OnlineMethod>("UPI");

  const [form, setForm] = useState<AddressForm>({
    customer_name: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    postal_code: "",
  });

  const [billingForm, setBillingForm] =
    useState<BillingForm>(emptyBilling);

  useEffect(() => {
    async function loadCheckout() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login");
        return;
      }

      const savedCart = localStorage.getItem("ra-x-cart");

      if (savedCart) {
        try {
          const parsedCart = JSON.parse(savedCart);

          if (Array.isArray(parsedCart)) {
            setCart(parsedCart);
          }
        } catch {
          localStorage.removeItem("ra-x-cart");
        }
      }

      setChecking(false);
    }

    loadCheckout();
  }, [router]);

  const subtotal = cart.reduce(
    (sum, item) =>
      sum + Number(item.price) * Number(item.quantity),
    0
  );

  const delivery = subtotal >= 1499 ? 0 : 99;
  const total = subtotal + delivery;

  const amountToPay =
    paymentMethod === "COD"
      ? Math.round(total * 0.4)
      : total;

  const amountDue = total - amountToPay;

  function formatPrice(value: number) {
    return `₹${Number(value).toLocaleString("en-IN")}`;
  }

  function updateField(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  function updateBillingField(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setBillingForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function placeOrder(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!cart.length) {
      setMessage("Your cart is empty.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // Get the logged-in customer's session
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      const session = sessionData.session;

      if (sessionError || !session?.access_token) {
        setMessage("Please log in again before placing your order.");
        setLoading(false);
        router.replace("/login");
        return;
      }

      // Load Razorpay Checkout
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        setMessage(
          "Unable to load the payment gateway. Please try again."
        );
        setLoading(false);
        return;
      }

      const billingDetails = sameBilling
        ? {
            billing_name: form.customer_name.trim(),
            billing_phone: form.phone.trim(),
            billing_address: form.address.trim(),
            billing_city: form.city.trim(),
            billing_state: form.state.trim(),
            billing_postal_code: form.postal_code.trim(),
          }
        : {
            billing_name: billingForm.billing_name.trim(),
            billing_phone: billingForm.billing_phone.trim(),
            billing_address: billingForm.billing_address.trim(),
            billing_city: billingForm.billing_city.trim(),
            billing_state: billingForm.billing_state.trim(),
            billing_postal_code: billingForm.billing_postal_code.trim(),
          };

      // Create a Razorpay order through our server API
      const createResponse = await fetch("/api/razorpay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            size: item.size,
          })),

          paymentMethod,

          advancePaymentMethod:
            paymentMethod === "COD"
              ? advancePaymentMethod
              : undefined,

          address: {
            customer_name: form.customer_name.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            postal_code: form.postal_code.trim(),
          },

          sameBilling,
          billing: sameBilling ? undefined : billingDetails,
        }),
      });

      const createData = await createResponse.json();

      if (!createResponse.ok) {
        setMessage(
          createData.error || "Unable to create your order."
        );
        setLoading(false);
        return;
      }

      // Restrict Checkout to the selected payment method
      const selectedMethod =
        paymentMethod === "COD"
          ? advancePaymentMethod
          : paymentMethod;

      const options: RazorpayOptions = {
        key: createData.keyId,
        amount: createData.amount,
        currency: createData.currency,
        name: "RA-X",
        description:
          paymentMethod === "COD"
            ? "RA-X COD advance payment (40%)"
            : `RA-X ${paymentMethod} payment`,
        order_id: createData.razorpayOrderId,

        prefill: {
          name: form.customer_name.trim(),
          contact: form.phone.trim(),
        },

        method: {
          upi: selectedMethod === "UPI",
          netbanking: selectedMethod === "NETBANKING",
          card: false,
          wallet: false,
          emi: false,
          paylater: false,
        },

        theme: {
          color: "#b99a5b",
        },

        handler: async (response) => {
          try {
            setMessage("Verifying your payment...");

            // Verify payment on our server
            const verifyResponse = await fetch(
              "/api/razorpay/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  orderId: createData.orderId,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok || !verifyData.success) {
              setMessage(
                verifyData.error ||
                  "Payment verification failed. Please contact RA-X support."
              );
              setLoading(false);
              return;
            }

            // Clear cart only after successful verification
            localStorage.removeItem("ra-x-cart");
            setCart([]);
            router.push("/orders");
          } catch {
            setMessage(
              "We could not confirm your payment. Please contact RA-X support before trying another payment."
            );
            setLoading(false);
          }
        },

        modal: {
          ondismiss: () => {
            setMessage(
              "Payment window closed. Your order has not been confirmed. You can try again."
            );
            setLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        setMessage(
          response.error?.description ||
            "Payment failed. Please try again."
        );
        setLoading(false);
      });

      razorpay.open();
    } catch (error) {
      console.error("Checkout error:", error);

      setMessage(
        "Something went wrong while starting checkout. Please try again."
      );

      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-[#e5e1d9] bg-[#fcfbf9] px-4 py-4 text-sm outline-none transition focus:border-[#b99a5b] focus:bg-white";

  const labelClass =
    "mb-2 block text-[11px] font-bold tracking-[0.12em] text-[#444]";

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f7f4]">
        <div className="text-center">
          <p className="text-4xl font-black tracking-tight">
            RA-X<span className="text-[#b99a5b]">.</span>
          </p>
          <p className="mt-4 text-xs tracking-[0.25em] text-gray-500">
            PREPARING YOUR CHECKOUT
          </p>
        </div>
      </main>
    );
  }

  return (
    
<main className="checkout-page min-h-screen bg-[#f8f7f4] text-[#171717]">
  <style jsx global>{`
    .checkout-page {
      font-family: Arial, Helvetica, sans-serif;
    }

    .checkout-page h1,
    .checkout-page h2 {
      letter-spacing: -0.035em;
      line-height: 1.15;
    }

    .checkout-page > div {
      padding-top: 64px;
    }

    .checkout-page form {
      gap: 30px;
    }

    .checkout-page form > section {
      padding: 36px;
      border-radius: 3px;
      box-shadow: 0 5px 24px rgba(30, 25, 15, 0.035);
    }

    .checkout-page form > section > div:first-child {
      margin-bottom: 34px;
    }

    .checkout-page input:not([type="checkbox"]):not([type="radio"]),
    .checkout-page textarea {
      min-height: 54px;
      padding: 16px 18px;
      border-radius: 3px;
      line-height: 1.5;
      font-size: 14px;
    }

    .checkout-page textarea {
      min-height: 115px;
    }

    .checkout-page label {
      line-height: 1.5;
    }

    .checkout-page form > section .grid {
      row-gap: 26px;
      column-gap: 24px;
    }

    .checkout-page form > section label > input[type="checkbox"],
    .checkout-page form > section label > input[type="radio"] {
      flex-shrink: 0;
    }

    .checkout-page form > section label:has(input[type="radio"]) {
      min-height: 88px;
      border-radius: 3px;
      padding: 20px 22px;
    }

    .checkout-page form > section label:has(input[type="radio"]):hover,
    .checkout-page form > section label:has(input[type="checkbox"]):hover {
      box-shadow: 0 4px 14px rgba(30, 25, 15, 0.05);
    }

    .checkout-page form > button[type="submit"],
    .checkout-page button {
      min-height: 56px;
      border-radius: 3px;
      letter-spacing: 0.14em;
      transition: background-color 180ms ease,
        transform 180ms ease,
        box-shadow 180ms ease;
    }

    .checkout-page form > button[type="submit"]:not(:disabled):hover,
    .checkout-page button:hover {
      box-shadow: 0 7px 18px rgba(30, 25, 15, 0.12);
      transform: translateY(-2px);
    }

    .checkout-page aside {
      border-radius: 3px;
      box-shadow: 0 5px 24px rgba(30, 25, 15, 0.04);
    }

    .checkout-page aside > div {
      padding: 28px;
    }

    .checkout-page aside img {
      border-radius: 2px;
    }

    @media (max-width: 767px) {
      .checkout-page > div {
        padding: 38px 18px;
      }

      .checkout-page form {
        gap: 20px;
      }

      .checkout-page form > section {
        padding: 23px 19px;
      }

      .checkout-page form > section > div:first-child {
        margin-bottom: 25px;
      }

      .checkout-page form > section .grid {
        row-gap: 20px;
      }

      .checkout-page aside > div {
        padding: 22px;
      }

      .checkout-page h1 {
        font-size: 40px;
      }

      .checkout-page form > button[type="submit"] {
        padding: 18px 12px;
        font-size: 11px;
      }
    }
  `}</style>

      {/* HEADER */}
      <header className="border-b border-[#e8e3d9] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 md:px-10">
          <Link href="/" className="text-3xl font-black tracking-tight">
            RA-X<span className="text-[#b99a5b]">.</span>
          </Link>

          <div className="text-right">
            <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400">
              SECURE CHECKOUT
            </p>
            <p className="mt-1 text-xs font-semibold">
              YOUR ORDER / RA-X
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 md:px-10 md:py-16">
        {/* TITLE */}
        <section className="mb-12">
          <p className="mb-4 text-xs font-bold tracking-[0.3em] text-[#a4864b]">
            RA-X / YOUR PURCHASE
          </p>

          <h1 className="text-4xl font-black tracking-tight md:text-6xl">
            CHECKOUT<span className="text-[#b99a5b]">.</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-gray-500">
            Almost yours. Enter your delivery and billing details
            and review your selected pieces before placing your order.
          </p>
        </section>

        {/* EMPTY CART */}
        {cart.length === 0 ? (
          <section className="border border-[#e8e2d7] bg-white px-6 py-20 text-center">
            <p className="text-5xl">♡</p>
            <h2 className="mt-6 text-2xl font-black">
              YOUR CART IS EMPTY.
            </h2>
            <p className="mt-3 text-sm text-gray-500">
              Discover something unique in our collection.
            </p>
            <button
              onClick={() => router.push("/shop")}
              className="mt-8 bg-black px-10 py-4 text-xs font-bold tracking-[0.2em] text-white transition hover:bg-[#b99a5b]"
            >
              EXPLORE SHOP ↗
            </button>
          </section>
        ) : (
          <div className="grid items-start gap-9 lg:grid-cols-[1.45fr_0.85fr]">
            {/* LEFT: CHECKOUT FORM */}
            <form onSubmit={placeOrder} className="space-y-8">
              {/* DELIVERY ADDRESS */}
              <section className="border border-[#e8e2d7] bg-white p-6 md:p-9">
                <div className="mb-8 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#f5f1e8] text-2xl text-[#a4864b]">
                    ⌖
                  </div>

                  <div>
                    <p className="text-[10px] font-bold tracking-[0.25em] text-[#a4864b]">
                      STEP 01
                    </p>
                    <h2 className="mt-1 text-2xl font-black">
                      DELIVERY ADDRESS
                    </h2>
                    <p className="mt-2 text-xs leading-5 text-gray-500">
                      Where should we deliver your RA-X order?
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>FULL NAME *</label>
                    <input
                      name="customer_name"
                      placeholder="Enter your full name"
                      value={form.customer_name}
                      onChange={updateField}
                      required
                      autoComplete="name"
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>PHONE NUMBER *</label>
                    <input
                      name="phone"
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={form.phone}
                      onChange={updateField}
                      required
                      pattern="[0-9]{10}"
                      maxLength={10}
                      autoComplete="tel"
                      title="Enter a valid 10-digit phone number"
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>
                      HOUSE NO. / STREET / AREA *
                    </label>
                    <textarea
                      name="address"
                      placeholder="House number, street name, landmark..."
                      value={form.address}
                      onChange={updateField}
                      required
                      rows={3}
                      autoComplete="street-address"
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>CITY *</label>
                    <input
                      name="city"
                      placeholder="Your city"
                      value={form.city}
                      onChange={updateField}
                      required
                      autoComplete="address-level2"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>STATE *</label>
                    <input
                      name="state"
                      placeholder="Your state"
                      value={form.state}
                      onChange={updateField}
                      required
                      autoComplete="address-level1"
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>PIN CODE *</label>
                    <input
                      name="postal_code"
                      type="text"
                      inputMode="numeric"
                      placeholder="6-digit PIN code"
                      value={form.postal_code}
                      onChange={updateField}
                      required
                      pattern="[0-9]{6}"
                      maxLength={6}
                      autoComplete="postal-code"
                      title="Enter a valid 6-digit PIN code"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* BILLING ADDRESS */}
              <section className="border border-[#e8e2d7] bg-white p-6 md:p-9">
                <div className="mb-8 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#f5f1e8] text-2xl text-[#a4864b]">
                    ▤
                  </div>

                  <div>
                    <p className="text-[10px] font-bold tracking-[0.25em] text-[#a4864b]">
                      STEP 02
                    </p>
                    <h2 className="mt-1 text-2xl font-black">
                      BILLING ADDRESS
                    </h2>
                    <p className="mt-2 text-xs leading-5 text-gray-500">
                      Enter the address associated with your billing details.
                    </p>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-4 border border-[#e9e4d9] bg-[#faf9f6] p-5 transition hover:border-[#b99a5b]">
                  <input
                    type="checkbox"
                    checked={sameBilling}
                    onChange={(e) => setSameBilling(e.target.checked)}
                    className="mt-1 h-5 w-5 accent-[#a4864b]"
                  />

                  <span>
                    <span className="block text-sm font-bold">
                      Same as delivery address
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-gray-500">
                      Use my delivery address for billing as well.
                    </span>
                  </span>
                </label>

                {!sameBilling && (
                  <div className="mt-7 grid gap-6 border-t border-[#eeeae3] pt-7 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>BILLING FULL NAME *</label>
                      <input
                        name="billing_name"
                        placeholder="Enter billing name"
                        value={billingForm.billing_name}
                        onChange={updateBillingField}
                        required={!sameBilling}
                        autoComplete="name"
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClass}>BILLING PHONE *</label>
                      <input
                        name="billing_phone"
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={billingForm.billing_phone}
                        onChange={updateBillingField}
                        required={!sameBilling}
                        pattern="[0-9]{10}"
                        maxLength={10}
                        autoComplete="tel"
                        title="Enter a valid 10-digit phone number"
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClass}>
                        HOUSE NO. / STREET / AREA *
                      </label>
                      <textarea
                        name="billing_address"
                        placeholder="Enter billing street address"
                        value={billingForm.billing_address}
                        onChange={updateBillingField}
                        required={!sameBilling}
                        rows={3}
                        autoComplete="street-address"
                        className={`${inputClass} resize-none`}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>CITY *</label>
                      <input
                        name="billing_city"
                        placeholder="Billing city"
                        value={billingForm.billing_city}
                        onChange={updateBillingField}
                        required={!sameBilling}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>STATE *</label>
                      <input
                        name="billing_state"
                        placeholder="Billing state"
                        value={billingForm.billing_state}
                        onChange={updateBillingField}
                        required={!sameBilling}
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClass}>PIN CODE *</label>
                      <input
                        name="billing_postal_code"
                        type="text"
                        inputMode="numeric"
                        placeholder="6-digit PIN code"
                        value={billingForm.billing_postal_code}
                        onChange={updateBillingField}
                        required={!sameBilling}
                        pattern="[0-9]{6}"
                        maxLength={6}
                        title="Enter a valid 6-digit PIN code"
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* PAYMENT METHOD */}
              <section className="border border-[#e8e2d7] bg-white p-6 md:p-9">
                <div className="mb-7 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#f5f1e8] text-2xl text-[#a4864b]">
                    ₹
                  </div>

                  <div>
                    <p className="text-[10px] font-bold tracking-[0.25em] text-[#a4864b]">
                      STEP 03
                    </p>
                    <h2 className="mt-1 text-2xl font-black">
                      PAYMENT METHOD
                    </h2>
                    <p className="mt-2 text-xs text-gray-500">
                      Choose how you want to pay for your order.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* UPI */}
                  <label
                    className={`flex cursor-pointer items-center gap-4 border-2 p-5 transition ${
                      paymentMethod === "UPI"
                        ? "border-[#b99a5b] bg-[#fcfbf8]"
                        : "border-[#e9e4d9] bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="UPI"
                      checked={paymentMethod === "UPI"}
                      onChange={() => setPaymentMethod("UPI")}
                      className="h-5 w-5 accent-[#a4864b]"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold">UPI</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Pay securely using UPI.
                      </p>
                    </div>
                    <span className="text-xl font-bold">UPI</span>
                  </label>

                  {/* NET BANKING */}
                  <label
                    className={`flex cursor-pointer items-center gap-4 border-2 p-5 transition ${
                      paymentMethod === "NETBANKING"
                        ? "border-[#b99a5b] bg-[#fcfbf8]"
                        : "border-[#e9e4d9] bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="NETBANKING"
                      checked={paymentMethod === "NETBANKING"}
                      onChange={() => setPaymentMethod("NETBANKING")}
                      className="h-5 w-5 accent-[#a4864b]"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold">Net Banking</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Pay directly through your bank.
                      </p>
                    </div>
                    <span className="text-xl">▤</span>
                  </label>

                  {/* COD */}
                  <label
                    className={`flex cursor-pointer items-center gap-4 border-2 p-5 transition ${
                      paymentMethod === "COD"
                        ? "border-[#b99a5b] bg-[#fcfbf8]"
                        : "border-[#e9e4d9] bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                      className="h-5 w-5 accent-[#a4864b]"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold">Cash on Delivery</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Pay 40% advance online and the remaining 60% on delivery.
                      </p>
                    </div>
                    <span className="text-2xl">₹</span>
                  </label>
                </div>

                {paymentMethod === "COD" && (
                  <div className="mt-6 border border-[#e9e4d9] bg-[#faf9f6] p-5">
                    <p className="text-xs font-bold tracking-[0.15em] text-[#927744]">
                      SELECT ADVANCE PAYMENT METHOD
                    </p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <label className="flex cursor-pointer items-center gap-3 border border-[#e9e4d9] bg-white p-4">
                        <input
                          type="radio"
                          name="advancePaymentMethod"
                          checked={advancePaymentMethod === "UPI"}
                          onChange={() =>
                            setAdvancePaymentMethod("UPI")
                          }
                          className="h-4 w-4 accent-[#a4864b]"
                        />
                        <span className="text-sm font-bold">UPI</span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-3 border border-[#e9e4d9] bg-white p-4">
                        <input
                          type="radio"
                          name="advancePaymentMethod"
                          checked={advancePaymentMethod === "NETBANKING"}
                          onChange={() =>
                            setAdvancePaymentMethod("NETBANKING")
                          }
                          className="h-4 w-4 accent-[#a4864b]"
                        />
                        <span className="text-sm font-bold">
                          Net Banking
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* PAYMENT BREAKDOWN */}
                <div className="mt-6 border-t border-[#eeeae3] pt-5">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Pay now</span>
                    <span className="font-bold">
                      {formatPrice(amountToPay)}
                    </span>
                  </div>

                  <div className="mt-3 flex justify-between text-sm">
                    <span className="text-gray-500">
                      {paymentMethod === "COD"
                        ? "Remaining on delivery"
                        : "Remaining balance"}
                    </span>
                    <span className="font-bold">
                      {formatPrice(amountDue)}
                    </span>
                  </div>
                </div>
              </section>

              {/* ERROR MESSAGE */}
              {message && (
                <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {message}
                </div>
              )}

              {/* PLACE ORDER */}
              <button
                type="submit"
                disabled={loading || cart.length === 0}
                className="w-full bg-black px-6 py-5 text-sm font-bold tracking-[0.2em] text-white transition hover:bg-[#a4864b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "PROCESSING PAYMENT..."
                  : `PAY ${formatPrice(amountToPay)} & PLACE ORDER →`}
              </button>

              <p className="text-center text-[10px] tracking-[0.15em] text-gray-400">
                THANK YOU FOR SHOPPING WITH RA-X.
              </p>
            </form>

            {/* RIGHT: ORDER SUMMARY */}
            <aside className="h-fit border border-[#e8e2d7] bg-white lg:sticky lg:top-6">
              <div className="border-b border-[#eeeae3] px-6 py-7">
                <p className="text-[10px] font-bold tracking-[0.25em] text-[#a4864b]">
                  YOUR SELECTION
                </p>
                <h2 className="mt-2 text-2xl font-black">
                  ORDER SUMMARY<span className="text-[#b99a5b]">.</span>
                </h2>
                <p className="mt-2 text-xs text-gray-500">
                  {cart.length} product(s) in your bag
                </p>
              </div>

              <div className="space-y-6 p-6">
                {cart.map((item, index) => (
                  <div
                    key={`${item.id}-${index}`}
                    className="flex gap-4"
                  >
                    <div className="relative h-24 w-20 shrink-0 bg-[#f5f3ef]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs">
                          RA-X
                        </div>
                      )}

                      <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black text-[10px] text-white">
                        {item.quantity}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-center">
                      <p className="text-sm font-bold uppercase">
                        {item.name}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        Size: {item.size}
                      </p>
                      <p className="mt-2 text-sm font-bold">
                        {formatPrice(
                          Number(item.price) * item.quantity
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#eeeae3] px-6 py-7">
                <div className="space-y-4 text-sm">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-gray-500">
                    <span>Delivery charges</span>
                    <span>
                      {delivery === 0 ? "FREE" : formatPrice(delivery)}
                    </span>
                  </div>

                  {delivery === 0 && (
                    <p className="bg-[#f7f5ef] p-3 text-xs text-[#927744]">
                      You've unlocked free delivery!
                    </p>
                  )}

                  <div className="border-t border-[#eeeae3] pt-5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black">TOTAL</span>
                      <span className="text-2xl font-black">
                        {formatPrice(total)}
                      </span>
                    </div>

                    <p className="mt-2 text-right text-[10px] tracking-wide text-gray-400">
                      INR · INCLUSIVE OF DELIVERY
                    </p>
                  </div>

                  <div className="border-t border-[#eeeae3] pt-5">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">
                        Pay now
                      </span>
                      <span className="font-bold">
                        {formatPrice(amountToPay)}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between">
                      <span className="text-sm text-gray-500">
                        {paymentMethod === "COD"
                          ? "Due on delivery"
                          : "Balance"}
                      </span>
                      <span className="font-bold">
                        {formatPrice(amountDue)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#eeeae3] bg-[#faf9f6] px-6 py-5">
                <div className="flex items-center gap-3">
                  <span className="text-lg">✦</span>
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-gray-500">
                    UNIQUE FINDS. BETTER STYLE. RA-X.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* FOOTER */}
        <footer className="mt-20 border-t border-[#e5dfd3] py-9 text-center">
          <p className="text-2xl font-black">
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
