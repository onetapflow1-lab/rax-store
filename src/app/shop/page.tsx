
"use client";

import { useEffect, useMemo, useState } from "react";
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
};

const categories = ["All", "T-Shirts", "Jackets", "Jeans"];

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, category, price, original_price, size, condition, image_url"
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
      } else {
        setProducts(data || []);
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });

    if (sort === "low") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, category, search, sort]);

  return (
    <main className="shop-page">
      <div className="shop-top">
        <a href="/" className="shop-logo">RA<span>-</span>X.</a>
        <nav>
          <a href="/">HOME</a>
          <a href="/shop">SHOP ALL</a>
          <a href="/account">ACCOUNT</a>
          <a href="/cart">BAG (0)</a>
        </nav>
      </div>

      <section className="shop-banner">
        <p>RA-X / THE COLLECTION</p>
        <h1>FIND YOUR<br /><span>OWN STYLE.</span></h1>
        <p>Unique thrift pieces. Limited finds. Endless possibilities.</p>
      </section>

      <section className="shop-content">
        <div className="shop-heading">
          <div>
            <p className="shop-label">CURATED FOR YOU</p>
            <h2>SHOP ALL<span>.</span></h2>
          </div>
          <p>{filteredProducts.length} PRODUCTS</p>
        </div>

        <div className="shop-controls">
          <div className="category-buttons">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "active-category" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="shop-search-sort">
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading && (
          <p>LOADING RA-X COLLECTION...</p>
        )}

        {error && (
          <p>Could not load products: {error}</p>
        )}

        {!loading && !error && (
          <>
            <div className="shop-grid">
              {filteredProducts.map((product) => (
                <article className="shop-product" key={product.id}>
                  <a
                    href={`/product/${product.id}`}
                    className="shop-product-image"
                  >
                    <img
                      src={
                        product.image_url ||
                        "https://placehold.co/700x900?text=RA-X"
                      }
                      alt={product.name}
                    />
                    <span className="shop-tag">THRIFT FIND</span>
                    <span className="shop-view">VIEW PRODUCT ↗</span>
                  </a>

                  <div className="shop-product-info">
                    <div>
                      <p>{(product.category || "OTHER").toUpperCase()}</p>
                      <h3>{product.name}</h3>
                      <small>
                        Size: {product.size || "One Size"} ·{" "}
                        {product.condition || "Pre-owned"}
                      </small>
                    </div>

                    <div className="shop-product-price">
                      <strong>₹{product.price}</strong>
                      {product.original_price && (
                        <del>₹{product.original_price}</del>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="empty-shop">
                <h2>NO FINDS FOUND.</h2>
                <p>Try another search or category.</p>
                <button onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}>
                  CLEAR FILTERS
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <footer className="shop-footer">
        <a href="/" className="shop-logo">RA<span>-</span>X.</a>
        <p>THRIFT. REDEFINED.</p>
        <p>© 2026 RA-X</p>
      </footer>
    </main>
  );
}
