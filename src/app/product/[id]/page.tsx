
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

type Review = {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  title: string | null;
  review: string;
  is_approved: boolean;
  created_at: string;
};

export default function ProductPage() {
  const params = useParams<{ id: string }>();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Review states
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  // Wishlist states
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState("");

  // Load product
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

  // Load customer reviews and login information
  useEffect(() => {
    let active = true;

    async function loadReviews() {
      const { data: authData } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("product_reviews")
        .select("*")
        .eq("product_id", params.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      setUserId(authData.user?.id || null);

      if (!error && data) {
        setReviews(data as Review[]);
      }
    }

    loadReviews();

    return () => {
      active = false;
    };
  }, [params.id]);

  // Check whether this product is already in the wishlist
  useEffect(() => {
    let active = true;

    async function checkWishlist() {
      if (!userId) {
        setIsWishlisted(false);
        return;
      }

      const { data, error } = await supabase
        .from("wishlist")
        .select("id")
        .eq("user_id", userId)
        .eq("product_id", params.id)
        .maybeSingle();

      if (active && !error) {
        setIsWishlisted(!!data);
      }
    }

    checkWishlist();

    return () => {
      active = false;
    };
  }, [userId, params.id]);

  if (loading) {
    return (
      <main className="product-not-found">
        <h1>LOADING PRODUCT...</h1>
      </main>
    );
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

  const sizes = product.size ? [product.size] : ["One Size"];

  const oldPrice = Number(product.original_price || 0);
  const price = Number(product.price);

  const approvedReviews = reviews.filter(
    (review) => review.is_approved
  );

  const averageRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce(
          (total, review) => total + review.rating,
          0
        ) / approvedReviews.length
      : 0;

  const myReview = reviews.find(
    (review) => review.user_id === userId
  );

  // Add product to cart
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

  // Add or remove product from wishlist
  async function toggleWishlist() {
    setWishlistMessage("");

    const { data: authData } = await supabase.auth.getUser();
    const currentUser = authData.user;

    if (!currentUser) {
      setWishlistMessage("Please log in to save products.");
      return;
    }

    setWishlistLoading(true);

    if (isWishlisted) {
      const { error } = await supabase
        .from("wishlist")
        .delete()
        .eq("user_id", currentUser.id)
        .eq("product_id", product!.id);

      if (error) {
        setWishlistMessage(error.message);
      } else {
        setIsWishlisted(false);
        setWishlistMessage("Removed from your wishlist.");
      }
    } else {
      const { error } = await supabase
        .from("wishlist")
        .insert({
          user_id: currentUser.id,
          product_id: product!.id,
        });

      if (error) {
        setWishlistMessage(
          error.code === "23505"
            ? "This product is already in your wishlist."
            : error.message
        );
      } else {
        setIsWishlisted(true);
        setUserId(currentUser.id);
        setWishlistMessage("Added to your wishlist successfully!");
      }
    }

    setWishlistLoading(false);
  }

  // Submit customer review
  async function submitReview() {
    setReviewMessage("");

    const { data: authData } = await supabase.auth.getUser();
    const currentUser = authData.user;

    if (!currentUser) {
      setReviewMessage("Please log in to submit a review.");
      return;
    }

    if (!reviewText.trim()) {
      setReviewMessage("Please write your review first.");
      return;
    }

    setReviewLoading(true);

    const { error } = await supabase
      .from("product_reviews")
      .insert({
        product_id: product!.id,
        user_id: currentUser.id,
        rating,
        title: reviewTitle.trim() || null,
        review: reviewText.trim(),
        is_approved: true,
      });

    if (error) {
      setReviewMessage(
        error.code === "23505"
          ? "You have already submitted a review for this product."
          : error.message
      );

      setReviewLoading(false);
      return;
    }

    setReviewMessage("Thank you! Your review is now published.");

    setReviewTitle("");
    setReviewText("");

    const { data } = await supabase
      .from("product_reviews")
      .select("*")
      .eq("product_id", product!.id)
      .order("created_at", { ascending: false });

    if (data) {
      setReviews(data as Review[]);
    }

    setReviewLoading(false);
  }

  return (
    <main className="product-page">

      <header className="product-navbar">
        <a href="/" className="shop-logo">
          RA<span>-</span>X.
        </a>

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
                  {Math.round(
                    ((oldPrice - price) / oldPrice) * 100
                  )}% OFF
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

          {/* WISHLIST BUTTON */}
          <button
            type="button"
            onClick={toggleWishlist}
            disabled={wishlistLoading}
            aria-pressed={isWishlisted}
            className="mt-3 flex min-h-[55px] w-full items-center justify-center gap-3 border border-[#171714] bg-transparent px-6 text-xs font-bold tracking-[1.5px] text-[#171714] transition hover:bg-[#171714] hover:text-white disabled:opacity-50"
          >
            <span className="text-xl">
              {isWishlisted ? "♥" : "♡"}
            </span>

            {wishlistLoading
              ? "PLEASE WAIT..."
              : isWishlisted
                ? "SAVED TO WISHLIST"
                : "ADD TO WISHLIST"}
          </button>

          {wishlistMessage && (
            <p className="mt-3 text-xs text-[#b49a65]">
              {wishlistMessage}
              {!userId && (
                <>
                  {" "}
                  <a href="/login" className="underline">
                    LOG IN
                  </a>
                </>
              )}
            </p>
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

      {/* CUSTOMER REVIEWS */}
      <section className="rax-reviews">

        <div className="rax-reviews-heading">
          <p className="product-overline">THE RA-X COMMUNITY</p>

          <h2>CUSTOMER REVIEWS<span>.</span></h2>

          {approvedReviews.length > 0 ? (
            <div className="rax-rating-summary">
              <strong>{averageRating.toFixed(1)}</strong>

              <span>
                {"★".repeat(Math.round(averageRating))}
                {"☆".repeat(5 - Math.round(averageRating))}
              </span>

              <p>
                BASED ON {approvedReviews.length}{" "}
                {approvedReviews.length === 1 ? "REVIEW" : "REVIEWS"}
              </p>
            </div>
          ) : (
            <p className="rax-no-reviews">
              NO REVIEWS YET. BE THE FIRST TO SHARE YOUR EXPERIENCE.
            </p>
          )}
        </div>

        <div className="rax-review-list">
          {approvedReviews.map((review) => (
            <article className="rax-review-card" key={review.id}>
              <div className="rax-review-stars">
                {"★".repeat(review.rating)}
                {"☆".repeat(5 - review.rating)}
              </div>

              {review.title && <h3>{review.title}</h3>}

              <p>{review.review}</p>

              <small>
                {new Date(review.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </small>
            </article>
          ))}
        </div>

        <div className="rax-review-form">

          <h3>SHARE YOUR EXPERIENCE.</h3>

          {myReview ? (
            <div className="rax-review-notice">
              YOU HAVE ALREADY REVIEWED THIS PRODUCT. THANK YOU!
            </div>
          ) : (
            <>
              <label>YOUR RATING</label>

              <div className="rax-star-picker">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} out of 5 stars`}
                    onClick={() => setRating(star)}
                    style={{
                      color: star <= rating ? "#d56b42" : "#aaa69c",
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label htmlFor="review-title">
                REVIEW TITLE (OPTIONAL)
              </label>

              <input
                id="review-title"
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Give your review a title"
                maxLength={100}
              />

              <label htmlFor="review-text">YOUR REVIEW</label>

              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Tell others what you think about this product..."
                rows={5}
                maxLength={1000}
              />

              <button
                className="rax-submit-review"
                onClick={submitReview}
                disabled={reviewLoading}
              >
                {reviewLoading
                  ? "SUBMITTING..."
                  : "SUBMIT YOUR REVIEW →"}
              </button>

              {reviewMessage && (
                <p className="rax-review-notice">
                  {reviewMessage}
                  {!userId && (
                    <>
                      {" "}
                      <a href="/login">LOG IN HERE</a>
                    </>
                  )}
                </p>
              )}
            </>
          )}

        </div>
      </section>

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
