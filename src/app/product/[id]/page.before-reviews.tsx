
"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  size: string | null;
  condition: string | null;
  image_url: string | null;
  description: string | null;
  stock: number;
};

export default function ProductPage() {
  const params = useParams<{ id: string }>();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProduct() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", params.id)
        .eq("is_active", true)
        .single();

      if (error) {
        setError(error.message);
      } else {
        setProduct(data);
      }

      setLoading(false);
    }

    loadProduct();
  }, [params.id]);

  if (loading) {
    return <main className="product-not-found"><h1>LOADING PRODUCT...</h1></main>;
  }

  if (error || !product) {
    return (
      <main className="product-not-found">
        <h1>PRODUCT NOT FOUND.</h1>
        <a href="/shop">BACK TO SHOP ↗</a>
      </main>
    );
  }

  const image =
    product.image_url ||
    "https://placehold.co/1000x1200?text=RA-X";

  const sizes = product.size
    ? [product.size]
    : ["One Size"];

  const oldPrice = Number(product.original_price || 0);
  const price = Number(product.price);

  function addToCart() {
    if (!selectedSize) {
      setMessage("Please select a size first.");
      return;
    }

    const existingCart = JSON.parse(
      localStorage.getItem("ra-x-cart") || "[]"
    );

    const cartItem = {
      id: product!.id,
      name: product!.name,
      price: Number(product!.price),
      image,
      size: selectedSize,
      quantity,
    };

    const existingIndex = existingCart.findIndex(
      (item: { id: string; size: string }) =>
        item.id === product!.id && item.size === selectedSize
    );

    if (existingIndex >= 0) {
      existingCart[existingIndex].quantity += quantity;
    } else {
      existingCart.push(cartItem);
    }

    localStorage.setItem("ra-x-cart", JSON.stringify(existingCart));
    setMessage("Added to your bag successfully!");
  }

  return (
    <main className="product-page">

      <header className="product-navbar">
        <a href="/" className="shop-logo">RA<span>-</span>X.</a>
        <nav>
          <a href="/">HOME</a>
          <a href="/shop">SHOP ALL</a>
          <a href="/login">ACCOUNT</a>
          <a href="/cart">BAG</a>
        </nav>
      </header>

      <div className="product-breadcrumb">
        <a href="/">HOME</a> / <a href="/shop">SHOP</a> /{" "}
        {product.name.toUpperCase()}
      </div>

      <section className="product-details">

        <div className="product-main-image">
          <img src={image} alt={product.name} />
          <span>THRIFT FIND</span>
        </div>

        <div className="product-information">

          <p className="product-overline">
            RA-X / {(product.category || "OTHER").toUpperCase()}
          </p>

          <h1>{product.name}</h1>

          <div className="detail-price">
            <strong>₹{price}</strong>

            {oldPrice > price && (
              <>
                <del>₹{oldPrice}</del>
                <span>
                  {Math.round(((oldPrice - price) / oldPrice) * 100)}% OFF
                </span>
              </>
            )}
          </div>

          <p className="product-tax">
            Inclusive of all applicable taxes
          </p>

          <div className="product-divider" />

          <p className="detail-label">PRODUCT CONDITION</p>

          <div className="condition-box">
            <span>{product.condition || "Pre-owned"}</span>
            <span>✓ INSPECTED</span>
          </div>

          <p className="detail-label size-title">SELECT SIZE</p>

          <div className="size-options">
            {sizes.map((size) => (
              <button
                key={size}
                className={selectedSize === size ? "selected-size" : ""}
                onClick={() => {
                  setSelectedSize(size);
                  setMessage("");
                }}
              >
                {size}
              </button>
            ))}
          </div>

          <p className="detail-label quantity-title">QUANTITY</p>

          <div className="quantity-control">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
            >
              −
            </button>

            <span>{quantity}</span>

            <button
              onClick={() =>
                setQuantity(Math.min(product.stock, quantity + 1))
              }
              disabled={quantity >= product.stock}
            >
              +
            </button>
          </div>

          <button
            className="add-cart-button"
            onClick={addToCart}
            disabled={product.stock <= 0}
          >
            {product.stock <= 0
              ? "OUT OF STOCK"
              : `ADD TO BAG — ₹${price * quantity}`}
          </button>

          {message && (
            <p className="cart-message">{message}</p>
          )}

          <div className="product-divider" />

          <div className="product-description">
            <h3>PRODUCT DESCRIPTION</h3>
            <p>
              {product.description ||
                "A unique pre-loved fashion find, selected for its individual style and character."}
            </p>
          </div>

          <div className="product-extra">
            <p>✳ AUTHENTIC PRE-LOVED FASHION</p>
            <p>✳ QUALITY CHECKED BEFORE DISPATCH</p>
            <p>✳ UNIQUE FINDS, LIMITED AVAILABILITY</p>
          </div>

          <a href="/shop" className="back-shop">
            ← CONTINUE SHOPPING
          </a>

        </div>
      </section>

      <footer className="shop-footer">
        <a href="/" className="shop-logo">RA<span>-</span>X.</a>
        <p>THRIFT. REDEFINED.</p>
        <p>© 2026 RA-X</p>
      </footer>

    </main>
  );
}
