
"use client";

import OrdersPanel from "./OrdersPanel";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

type Section =
  | "profile"
  | "orders"
  | "addresses"
  | "wishlist"
  | "recent"
  | "returns"
  | "settings"
  | "support";

type WishlistItem = {
  id: string;
  product_id: string;
  created_at: string;
  products: any;
};

const menuItems: {
  id: Section;
  number: string;
  label: string;
  icon: string;
}[] = [
  { id: "profile", number: "01", label: "My Profile", icon: "♙" },
  { id: "orders", number: "02", label: "My Orders", icon: "▤" },
  { id: "addresses", number: "03", label: "Address Book", icon: "⌖" },
  { id: "wishlist", number: "04", label: "Wishlist", icon: "♡" },
  { id: "recent", number: "05", label: "Recently Viewed", icon: "◷" },
  { id: "returns", number: "06", label: "Returns & Cancellations", icon: "↺" },
  { id: "settings", number: "07", label: "AccountSettings", icon: "⚙" },
  { id: "support", number: "08", label: "Help & Support", icon: "?" },
];

export default function AccountPage() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [activeSection, setActiveSection] =
    useState<Section>("profile");

  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState("");

  useEffect(() => {
    async function checkUser() {
      const { data, error } = await supabase.auth.getUser();
      console.log("ACCOUNT AUTH CHECK:", {
  userExists: !!data.user,
  error: error?.message ?? null,
});

      if (!error && data.user) {
        setUser(data.user);
      }

      setLoading(false);
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
  console.log("ACCOUNT AUTH EVENT:", {
    event,
    userExists: !!session?.user,
  });

  setUser(session?.user ?? null);
  setLoading(false);
});

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (activeSection !== "wishlist" || !user?.id) {
      return;
    }

    let cancelled = false;

    async function loadWishlist() {
      setWishlistLoading(true);
      setWishlistError("");

      const { data, error } = await supabase
        .from("wishlist")
        .select(`
          id,
          product_id,
          created_at,
          products (*)
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("Wishlist loading error:", error.message);
        setWishlistError("Unable to load your wishlist. Please try again.");
        setWishlistItems([]);
      } else {
        const items = (data || []).map((item: any) => ({
          ...item,
          products: Array.isArray(item.products)
            ? item.products[0]
            : item.products,
        }));

        setWishlistItems(items);
      }

      setWishlistLoading(false);
    }

    loadWishlist();

    return () => {
      cancelled = true;
    };
  }, [activeSection, user?.id]);

  async function removeFromWishlist(wishlistId: string) {
    const { error } = await supabase
      .from("wishlist")
      .delete()
      .eq("id", wishlistId)
      .eq("user_id", user.id);

    if (error) {
      alert("Unable to remove this product. Please try again.");
      return;
    }

    setWishlistItems((current) =>
      current.filter((item) => item.id !== wishlistId)
    );
  }

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-xs tracking-[4px]">
          LOADING RA-X ACCOUNT...
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-5">
        <div className="w-full max-w-md border border-stone-200 p-10 text-center">
          <a href="/" className="text-4xl font-bold tracking-tighter">
            RA-X<span className="text-[#b49a65]">.</span>
          </a>

          <h1 className="mt-8 text-3xl font-semibold">
            Welcome Back.
          </h1>

          <p className="mt-3 text-gray-500">
            Sign in to access your RA-X customer account.
          </p>

          <button
            onClick={() => router.push("/login")}
            className="mt-8 w-full bg-black py-5 text-xs font-bold tracking-widest text-white"
          >
            SIGN IN
          </button>

          <button
            onClick={() => router.push("/signup")}
            className="mt-3 w-full border border-black py-5 text-xs font-bold tracking-widest"
          >
            CREATE ACCOUNT
          </button>
        </div>
      </main>
    );
  }

  const customerName =
    user.user_metadata?.name || "RA-X CUSTOMER";

  const firstLetter = customerName.charAt(0).toUpperCase();

  const currentItem = menuItems.find(
    (item) => item.id === activeSection
  );

  return (
    <main className="min-h-screen bg-white text-[#191916]">
      {/* HEADER */}
      <header className="flex min-h-[85px] items-center justify-between border-b border-stone-200 px-6 md:px-16">
        <a href="/" className="text-4xl font-bold tracking-[-3px]">
          RA-X<span className="text-[#b49a65]">.</span>
        </a>

        <nav className="flex items-center gap-5 text-[10px] font-bold tracking-[2px] md:gap-12">
          <a href="/" className="hover:text-[#b49a65]">
            HOME
          </a>
          <a href="/shop" className="hover:text-[#b49a65]">
            SHOP
          </a>
          <a href="/cart" className="hover:text-[#b49a65]">
            CART
          </a>
        </nav>
      </header>

      {/* PAGE HEADING */}
      <section className="px-5 pb-12 pt-16 text-center md:pb-16 md:pt-24">
        <p className="mb-5 text-[10px] font-bold tracking-[5px] text-[#b49a65]">
          THE RA-X EXPERIENCE
        </p>

        <h1 className="text-5xl font-medium tracking-[-3px] md:text-7xl">
          My Account<span className="text-[#b49a65]">.</span>
        </h1>

        <p className="mt-5 text-sm text-stone-500 md:text-base">
          Welcome back, {customerName}.
        </p>
      </section>

      {/* DASHBOARD */}
      <section className="mx-auto grid max-w-[1350px] gap-10 px-5 pb-24 md:grid-cols-[290px_1fr] md:gap-16 md:px-12">
        {/* SIDE MENU */}
        <aside>
          <div className="border border-stone-200 p-6 md:p-7">
            <div className="mb-7 flex items-center gap-4 border-b border-stone-200 pb-7">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#e5d9c2] bg-[#faf8f3] font-serif text-3xl text-[#b49a65]">
                {firstLetter}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {customerName}
                </p>
                <p className="mt-1 text-[10px] tracking-widest text-[#b49a65]">
                  RA-X MEMBER
                </p>
              </div>
            </div>

            <p className="mb-4 text-[9px] font-bold tracking-[3px] text-stone-400">
              YOUR ACCOUNT
            </p>

            <div className="space-y-1">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`flex min-h-[55px] w-full items-center gap-3 px-3 text-left transition-all ${
                    activeSection === item.id
                      ? "border-l-[3px] border-[#b49a65] bg-[#f8f6f1] text-[#9c814d]"
                      : "border-l-[3px] border-transparent text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <span className="w-5 text-lg">{item.icon}</span>

                  <span className="flex-1 text-[11px] font-semibold tracking-wide">
                    {item.label}
                  </span>

                  <span className="text-[9px] text-stone-400">
                    {item.number}
                  </span>
                </button>
              ))}
            </div>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-7 w-full border-t border-stone-200 pt-6 text-left text-[11px] font-bold tracking-[2px] text-red-600 hover:text-red-800 disabled:opacity-50"
            >
              {loggingOut ? "SIGNING OUT..." : "↗ SIGN OUT"}
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <div className="min-h-[570px]">
          <div className="mb-10 border-b border-stone-200 pb-7">
            <p className="mb-3 text-[10px] font-bold tracking-[4px] text-[#b49a65]">
              RA-X / CUSTOMER AREA
            </p>

            <h2 className="text-3xl font-medium tracking-[-1px] md:text-5xl">
              {currentItem?.label}
              <span className="text-[#b49a65]">.</span>
            </h2>

            <p className="mt-3 text-sm text-stone-500">
              Manage your personal RA-X shopping experience.
            </p>
          </div>

          {/* 01 PROFILE */}
          {activeSection === "profile" && (
            <div>
              <div className="mb-10 flex flex-col items-center border border-stone-200 bg-[#fcfbf8] px-6 py-12 text-center">
                <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full border border-[#e5d9c2] bg-white font-serif text-5xl text-[#b49a65]">
                  {firstLetter}
                </div>

                <h3 className="text-2xl font-medium md:text-3xl">
                  {customerName}
                </h3>

                <p className="mt-2 text-[10px] tracking-[3px] text-[#b49a65]">
                  RA-X CUSTOMER
                </p>
              </div>

              <div className="grid gap-x-12 sm:grid-cols-2">
                <div className="border-b border-stone-200 py-6">
                  <p className="mb-3 text-[10px] font-bold tracking-[2px] text-[#b49a65]">
                    FULL NAME
                  </p>
                  <p className="text-base">{customerName}</p>
                </div>

                <div className="border-b border-stone-200 py-6">
                  <p className="mb-3 text-[10px] font-bold tracking-[2px] text-[#b49a65]">
                    EMAIL ADDRESS
                  </p>
                  <p className="break-all text-base">{user.email}</p>
                </div>

                <div className="border-b border-stone-200 py-6">
                  <p className="mb-3 text-[10px] font-bold tracking-[2px] text-[#b49a65]">
                    ACCOUNT STATUS
                  </p>
                  <p className="text-green-700">● ACTIVE</p>
                </div>

                <div className="border-b border-stone-200 py-6">
                  <p className="mb-3 text-[10px] font-bold tracking-[2px] text-[#b49a65]">
                    MEMBERSHIP
                  </p>
                  <p className="text-base">RA-X CUSTOMER</p>
                </div>
              </div>
            </div>
          )}

          {/* 02 ORDERS */}
          {activeSection === "orders" && <OrdersPanel />}

          {/* 03 ADDRESS BOOK */}
          {activeSection === "addresses" && (
            <div className="border border-stone-200 p-8 md:p-12">
              <div className="text-5xl text-[#b49a65]">⌖</div>

              <h3 className="mt-6 text-2xl font-medium">
                Your Address Book
              </h3>

              <p className="mt-3 max-w-lg text-sm leading-7 text-stone-500">
                Manage your delivery addresses for a smoother checkout
                experience. Saved address management is the next
                feature we'll connect.
              </p>

              <button
                onClick={() => router.push("/checkout")}
                className="mt-8 min-h-[58px] w-full bg-black px-7 text-xs font-bold tracking-[2px] text-white transition hover:bg-[#b49a65] sm:w-auto"
              >
                GO TO CHECKOUT ↗
              </button>
            </div>
          )}

          {/* 04 WISHLIST */}
          {activeSection === "wishlist" && (
            <div>
              <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-2xl font-medium">
                    Your Saved Pieces
                  </h3>
                  <p className="mt-2 text-sm text-stone-500">
                    Keep your favourite RA-X finds together.
                  </p>
                </div>

                <span className="border border-[#e5d9c2] bg-[#faf8f3] px-4 py-2 text-xs font-bold text-[#9c814d]">
                  {wishlistItems.length} SAVED
                </span>
              </div>

              {wishlistLoading ? (
                <div className="border border-stone-200 py-20 text-center">
                  <p className="text-xs font-bold tracking-[3px] text-[#9c814d]">
                    LOADING YOUR WISHLIST...
                  </p>
                </div>
              ) : wishlistError ? (
                <div className="border border-red-200 p-8 text-center">
                  <p className="text-sm text-red-600">{wishlistError}</p>
                  <button
                    onClick={() => setActiveSection("profile")}
                    className="mt-5 text-xs font-bold underline"
                  >
                    BACK TO ACCOUNT
                  </button>
                </div>
              ) : wishlistItems.length === 0 ? (
                <div className="border border-stone-200 p-8 text-center md:p-16">
                  <div className="text-6xl text-[#b49a65]">♡</div>

                  <h3 className="mt-6 text-2xl font-medium">
                    Your Wishlist Is Empty
                  </h3>

                  <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-stone-500">
                    Found something you love? Save it here and come
                    back whenever you're ready.
                  </p>

                  <button
                    onClick={() => router.push("/shop")}
                    className="mt-8 min-h-[58px] w-full bg-black px-7 text-xs font-bold tracking-[2px] text-white transition hover:bg-[#b49a65] sm:w-auto"
                  >
                    EXPLORE THE COLLECTION ↗
                  </button>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {wishlistItems.map((item) => {
                    const product = item.products;

                    if (!product) return null;

                    const productName =
                      product.name || product.title || "RA-X PRODUCT";

                    const productImage =
                      product.image_url || product.image || "";

                    return (
                      <div
                        key={item.id}
                        className="group overflow-hidden border border-stone-200 bg-white transition hover:border-[#b49a65]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/product/${item.product_id}`)
                          }
                          className="block w-full text-left"
                        >
                          <div className="aspect-[4/5] overflow-hidden bg-[#f7f6f3]">
                            {productImage ? (
                              <img
                                src={productImage}
                                alt={productName}
                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-5xl text-[#b49a65]">
                                RA-X.
                              </div>
                            )}
                          </div>

                          <div className="p-5">
                            <p className="text-[9px] font-bold tracking-[2px] text-[#b49a65]">
                              RA-X COLLECTION
                            </p>

                            <h4 className="mt-2 line-clamp-2 text-base font-semibold">
                              {productName}
                            </h4>

                            <p className="mt-3 text-lg font-bold">
                              ₹{Number(product.price || 0).toLocaleString("en-IN")}
                            </p>
                          </div>
                        </button>

                        <div className="grid grid-cols-2 border-t border-stone-200">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/product/${item.product_id}`)
                            }
                            className="min-h-[48px] bg-black px-2 text-[9px] font-bold tracking-[1px] text-white transition hover:bg-[#b49a65]"
                          >
                            VIEW PRODUCT
                          </button>

                          <button
                            type="button"
                            onClick={() => removeFromWishlist(item.id)}
                            className="min-h-[48px] border-l border-stone-200 px-2 text-[9px] font-bold tracking-[1px] text-red-600 transition hover:bg-red-50"
                          >
                            REMOVE ♡
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 05 RECENTLY VIEWED */}
          {activeSection === "recent" && (
            <div className="border border-stone-200 p-8 text-center md:p-16">
              <div className="text-6xl text-[#b49a65]">◷</div>

              <h3 className="mt-6 text-2xl font-medium">
                Recently Viewed
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-stone-500">
                Your recently viewed products will appear here once
                viewing history is connected.
              </p>

              <button
                onClick={() => router.push("/shop")}
                className="mt-8 min-h-[58px] w-full bg-black px-7 text-xs font-bold tracking-[2px] text-white transition hover:bg-[#b49a65] sm:w-auto"
              >
                DISCOVER PRODUCTS ↗
              </button>
            </div>
          )}

          {/* 06 RETURNS */}
          {activeSection === "returns" && (
            <div className="border border-stone-200 p-8 md:p-12">
              <div className="text-5xl text-[#b49a65]">↺</div>

              <h3 className="mt-6 text-2xl font-medium">
                Returns & Cancellations
              </h3>

              <p className="mt-3 max-w-lg text-sm leading-7 text-stone-500">
                Review your orders and their current status. Return
                and cancellation request handling will be added
                after the order management workflow is ready.
              </p>

              <button
                onClick={() => router.push("/orders")}
                className="mt-8 min-h-[58px] w-full bg-black px-7 text-xs font-bold tracking-[2px] text-white transition hover:bg-[#b49a65] sm:w-auto"
              >
                REVIEW MY ORDERS ↗
              </button>
            </div>
          )}

          {/* 07 SETTINGS */}
          {activeSection === "settings" && (
            <div className="border border-stone-200 p-8 md:p-12">
              <div className="text-5xl text-[#b49a65]">⚙</div>

              <h3 className="mt-6 text-2xl font-medium">
                Account Settings
              </h3>

              <p className="mt-3 max-w-lg text-sm leading-7 text-stone-500">
                Your account is connected securely through Supabase.
                We can add profile editing and password reset options
                here next.
              </p>

              <button
                onClick={() => router.push("/login")}
                className="mt-8 min-h-[58px] w-full border border-black px-7 text-xs font-bold tracking-[2px] transition hover:bg-black hover:text-white sm:w-auto"
              >
                GO TO SIGN IN ↗
              </button>
            </div>
          )}

          {/* 08 SUPPORT */}
          {activeSection === "support" && (
            <div className="border border-stone-200 p-8 md:p-12">
              <div className="text-5xl text-[#b49a65]">?</div>

              <h3 className="mt-6 text-2xl font-medium">
                How Can We Help?
              </h3>

              <p className="mt-3 max-w-lg text-sm leading-7 text-stone-500">
                Need help with an order or shopping on RA-X? Our
                support section will bring FAQs and contact options
                together.
              </p>

              <p className="mt-6 border-t border-stone-200 pt-6 text-sm">
                Signed in as:{" "}
                <strong className="break-all">{user.email}</strong>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#22221f] px-7 pt-16 text-white md:px-16">
        <div className="mx-auto grid max-w-[1300px] gap-12 pb-14 sm:grid-cols-2 md:grid-cols-3">
          <div>
            <a href="/" className="text-4xl font-bold tracking-[-3px]">
              RA-X<span className="text-[#b49a65]">.</span>
            </a>

            <p className="mt-5 text-xs tracking-widest text-stone-400">
              THRIFT. REDEFINED.
            </p>

            <p className="mt-3 text-sm text-stone-400">
              Discover pieces with a story.
            </p>
          </div>

          <div>
            <h3 className="mb-6 text-[10px] font-bold tracking-[3px] text-[#c5ad7d]">
              EXPLORE
            </h3>

            <div className="space-y-3 text-sm text-stone-400">
              <p><a href="/">Home</a></p>
              <p><a href="/shop">Shop</a></p>
              <p><a href="/orders">My Orders</a></p>
            </div>
          </div>

          <div>
            <h3 className="mb-6 text-[10px] font-bold tracking-[3px] text-[#c5ad7d]">
              CUSTOMER ACCOUNT
            </h3>

            <p className="break-all text-sm text-stone-400">
              {user.email}
            </p>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-4 text-sm text-stone-400 hover:text-white"
            >
              {loggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>

        <div className="border-t border-stone-700 py-6 text-center text-[9px] tracking-[3px] text-stone-500">
          © 2026 RA-X. ALL RIGHTS RESERVED.
        </div>
      </footer>
    </main>
  );
}
