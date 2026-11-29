
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type CartItem = {
  id: string | number;
  name: string;
  price: number;
  image: string;
  size: string;
  quantity: number;
};

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [deliveryCharge, setDeliveryCharge] = useState(99);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] =
    useState(1499);

  useEffect(() => {
    const savedCart = localStorage.getItem("ra-x-cart");

    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch {
        setCart([]);
      }
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    async function loadDeliverySettings() {
      const { data, error } = await supabase
        .from("store_settings")
        .select("delivery_charge, free_delivery_threshold")
        .eq("id", 1)
        .single();

      if (!error && data) {
        setDeliveryCharge(Number(data.delivery_charge));
        setFreeDeliveryThreshold(
          Number(data.free_delivery_threshold)
        );
      }
    }

    loadDeliverySettings();
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("ra-x-cart", JSON.stringify(cart));
    }
  }, [cart, loaded]);

  const updateQuantity = (
    id: string | number,
    size: string,
    amount: number
  ) => {
    setCart((previous) =>
      previous.map((item) =>
        item.id === id && item.size === size
          ? { ...item, quantity: Math.max(1, Math.min(5, amount)) }
          : item
      )
    );
  };

  const removeItem = (id: string | number, size: string) => {
    setCart((previous) =>
      previous.filter(
        (item) => !(item.id === id && item.size === size)
      )
    );
  };

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const delivery =
    subtotal === 0 || subtotal >= freeDeliveryThreshold
      ? 0
      : deliveryCharge;

  const total = subtotal + delivery;

  if (!loaded) {
    return <main className="cart-loading">LOADING YOUR BAG...</main>;
  }

  return (
    <main className="cart-page">

      <header className="cart-navbar">
        <a href="/" className="shop-logo">
          RA<span>-</span>X.
        </a>

        <nav>
          <a href="/">HOME</a>
          <a href="/shop">SHOP ALL</a>
          <a href="/login">ACCOUNT</a>
        </nav>
      </header>

      <section className="cart-heading">
        <p>RA-X / YOUR SELECTION</p>
        <h1>YOUR BAG<span>.</span></h1>
        <span>{cart.length} DIFFERENT ITEMS IN YOUR BAG</span>
      </section>

      {cart.length === 0 ? (
        <section className="empty-cart">
          <div className="empty-cart-icon">✳</div>
          <h2>YOUR BAG IS EMPTY.</h2>
          <p>
            Looks like you haven't discovered your next favourite piece yet.
          </p>
          <a href="/shop" className="continue-shopping">
            EXPLORE THE COLLECTION ↗
          </a>
        </section>
      ) : (
        <section className="cart-content">

          <div className="cart-items-section">

            <div className="cart-table-heading">
              <span>PRODUCT</span>
              <span>QUANTITY</span>
              <span>PRICE</span>
            </div>

            {cart.map((item) => (
              <article
                className="cart-item"
                key={`${item.id}-${item.size}`}
              >

                <div className="cart-product">
                  <a href={`/product/${item.id}`}>
                    <img src={item.image} alt={item.name} />
                  </a>

                  <div>
                    <p className="cart-category">RA-X / PRE-LOVED</p>
                    <h3>{item.name}</h3>
                    <p>Size: {item.size}</p>

                    <button
                      className="remove-item"
                      onClick={() => removeItem(item.id, item.size)}
                    >
                      REMOVE ✕
                    </button>
                  </div>
                </div>

                <div className="cart-quantity">
                  <button
                    onClick={() =>
                      updateQuantity(
                        item.id,
                        item.size,
                        item.quantity - 1
                      )
                    }
                  >
                    −
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    onClick={() =>
                      updateQuantity(
                        item.id,
                        item.size,
                        item.quantity + 1
                      )
                    }
                  >
                    +
                  </button>
                </div>

                <div className="cart-item-price">
                  ₹{item.price * item.quantity}
                </div>

              </article>
            ))}

            <a href="/shop" className="back-to-shop">
              ← CONTINUE SHOPPING
            </a>

          </div>

          <aside className="cart-summary">

            <p className="summary-label">YOUR ORDER</p>
            <h2>ORDER SUMMARY<span>.</span></h2>

            <div className="summary-row">
              <span>Subtotal</span>
              <strong>₹{subtotal}</strong>
            </div>

            <div className="summary-row">
              <span>Delivery</span>
              <strong>
                {delivery === 0 ? "FREE" : `₹${delivery}`}
              </strong>
            </div>

            <div className="free-shipping-note">
              {subtotal >= freeDeliveryThreshold
                ? "✓ YOU QUALIFY FOR FREE SHIPPING!"
                : `ADD ₹${Math.max(
                    0,
                    freeDeliveryThreshold - subtotal
                  )} MORE FOR FREE SHIPPING`}
            </div>

            <div className="summary-divider" />

            <div className="summary-total">
              <span>TOTAL</span>
              <strong>₹{total}</strong>
            </div>

            <p className="tax-note">
              Inclusive of applicable taxes. Delivery calculated as shown.
            </p>

            <button
              className="checkout-button"
              onClick={() => {
                window.location.href = "/checkout";
              }}
            >
              PROCEED TO CHECKOUT →
            </button>

            <div className="cart-trust">
              <p>✳ QUALITY CHECKED PRODUCTS</p>
              <p>✳ SECURE CHECKOUT COMING SOON</p>
              <p>✳ UNIQUE PRE-LOVED FINDS</p>
            </div>

          </aside>

        </section>
      )}

      <footer className="shop-footer">
        <a href="/" className="shop-logo">
          RA<span>-</span>X.
        </a>
        <p>THRIFT. REDEFINED.</p>
        <p>© 2026 RA-X</p>
      </footer>

    </main>
  );
}
