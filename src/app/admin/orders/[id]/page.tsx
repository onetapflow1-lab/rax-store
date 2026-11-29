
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

  const [reviews, setReviews] = useState<Review[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  async function loadReviews(productId: string) {
    const { data: authData } = await supabase.auth.getUser();
    const currentUserId = authData.user?.id ?? null;

    setUserId(currentUserId);

    const { data, error } = await supabase
      .from("product_reviews")
      .select("*")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setReviews(data as Review[]);
    }
  }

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
        await loadReviews(data.id);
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

  async function submitReview() {
    setReviewMessage("");

    if (!userId) {
      setReviewMessage("Please log in to submit a review.");
      return;
    }

    if (myReview) {
      setReviewMessage("You have already reviewed this product.");
      return;
    }

    if (!reviewText.trim()) {
      setReviewMessage("Please write your review.");
      return;
    }

    setReviewLoading(true);

    const { error } = await supabase
      .from("product_reviews")
      .insert({
        product_id: product!.id,
        user_id: userId,
        rating,
        title: reviewTitle.trim() || null,
        review: reviewText.trim(),
        is_approved: false,
      });

    if (error) {
      setReviewMessage(
        error.code === "23505"
          ? "You have already reviewed this product."
          : "Unable to submit your review. Please try again."
      );
    } else {
      setReviewMessage("Your review was submitted successfully and is pending approval.");
      setReviewTitle("");
      setReviewText("");
      await loadReviews(product!.id);
    }

    setReviewLoading(false);
  }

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

      {/* CUSTOMER REVIEWS */}

      <section className="rax-reviews">
        <div className="rax-reviews-heading">
          <p className="product-overline">THE RA-X COMMUNITY</p>
          <h2>CUSTOMER REVIEWS</h2>

          {approvedReviews.length > 0 ? (
            <div className="rax-rating-summary">
              <strong>{averageRating.toFixed(1)}</strong>
              <span>
                {"★".repeat(Math.round(averageRating))}
                {"☆".repeat(5 - Math.round(averageRating))}
              </span>
              <p>{approvedReviews.length} verified customer review(s)</p>
            </div>
          ) : (
            <p>Be the first to review this product.</p>
          )}
        </div>

        <div className="rax-review-list">
          {reviews.map((review) => (
            <article className="rax-review-card" key={review.id}>
              <div className="rax-review-stars">
                {"★".repeat(review.rating)}
                {"☆".repeat(5 - review.rating)}
              </div>

              {review.title && <h3>{review.title}</h3>}

              <p>{review.review}</p>

              <small>
                {new Date(review.created_at).toLocaleDateString("en-IN")}
              </small>

              {!review.is_approved && review.user_id === userId && (
                <span className="rax-pending">
                  PENDING APPROVAL
                </span>
              )}
            </article>
          ))}

          {reviews.length === 0 && (
            <p className="rax-no-reviews">
              No reviews yet. Your feedback can be the first.
            </p>
          )}
        </div>

        <div className="rax-review-form">
          <h3>WRITE A REVIEW</h3>

          {myReview ? (
            <p className="rax-review-notice">
              You have already submitted a review for this product.
            </p>
          ) : (
            <>
              {!userId && (
                <p className="rax-review-notice">
                  Please <a href="/login">log in</a> to submit your review.
                </p>
              )}

              <label>YOUR RATING</label>

              <div className="rax-star-picker">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                    style={{
                      color: star <= rating ? "#d56b42" : "#aaa69c",
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label htmlFor="review-title">REVIEW TITLE</label>
              <input
                id="review-title"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summarize your experience"
                maxLength={100}
              />

              <label htmlFor="review-text">YOUR REVIEW</label>
              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Tell others what you think about this product..."
                rows={5}
                maxLength={2000}
              />

              <button
                className="rax-submit-review"
                onClick={submitReview}
                disabled={reviewLoading || !userId}
              >
                {reviewLoading ? "SUBMITTING..." : "SUBMIT REVIEW"}
              </button>
            </>
          )}

          {reviewMessage && (
            <p className="rax-review-notice">{reviewMessage}</p>
          )}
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
