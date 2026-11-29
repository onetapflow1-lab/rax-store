const products = [
  {
    name: "Vintage Graphic Tee",
    category: "TOPS",
    price: "₹399",
    oldPrice: "₹799",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700",
    tag: "BEST SELLER",
  },
  {
    name: "Classic Denim Jacket",
    category: "OUTERWEAR",
    price: "₹899",
    oldPrice: "₹1,499",
    image:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700",
    tag: "RARE FIND",
  },
  {
    name: "Vintage Denim Jeans",
    category: "BOTTOMS",
    price: "₹699",
    oldPrice: "₹1,199",
    image:
      "https://images.unsplash.com/photo-1542272604-787c3835535d?w=700",
    tag: "TRENDING",
  },
  {
    name: "Streetwear Essential",
    category: "COLLECTION",
    price: "₹549",
    oldPrice: "₹999",
    image:
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=700",
    tag: "JUST DROPPED",
  },
];

export default function Home() {
  return (
    <main>
      <div className="announcement">
        DISCOVER YOUR NEXT FAVOURITE FIT — FREE SHIPPING ON ORDERS OVER ₹1499
      </div>

      <header className="navbar">
        <a href="#" className="logo">
          RA<span>-</span>X.
        </a>

        <nav className="nav-links">
          <a href="#home">HOME</a>
          <a href="#shop">SHOP ALL</a>
          <a href="#collections">COLLECTIONS</a>
          <a href="#about">ABOUT US</a>
        </nav>

        <div className="nav-actions">
          <a href="#shop">SEARCH</a>
          <a href="/account">ACCOUNT</a>
          <a href="/cart" className="cart-link">
            BAG (0)
          </a>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">SECOND HAND. FIRST CHOICE.</p>

          <h1>
            OLD SOUL.
            <br />
            <span>NEW STYLE.</span>
          </h1>

          <p className="hero-description">
            Unique pieces. Timeless style. Better choices.
            Discover pre-loved fashion that tells a story.
          </p>

          <a href="#shop" className="primary-button">
            EXPLORE THE COLLECTION ↗
          </a>

          <div className="hero-bottom">
            <span>PRE-LOVED, RE-IMAGINED.</span>
            <span>EST. 2026 — INDIA</span>
          </div>
        </div>

        <div className="hero-image">
          <img
            src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200"
            alt="Streetwear fashion collection"
          />
          <div className="image-label">
            <span>THE NEW ERA OF THRIFT</span>
            <strong>01 / 04</strong>
          </div>
        </div>
      </section>

      <section className="ticker">
        <div>
          VINTAGE FINDS ✳ UNIQUE PIECES ✳ BETTER FASHION ✳
          VINTAGE FINDS ✳ UNIQUE PIECES ✳ BETTER FASHION ✳
        </div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-heading">
          <div>
            <p className="eyebrow">HANDPICKED FOR YOU</p>
            <h2>THE LATEST FINDS<span>.</span></h2>
          </div>
          <a href="/shop" className="text-link">
            VIEW ALL PRODUCTS ↗
          </a>
        </div>

        <div className="product-grid">
          {products.map((product, index) => (
            <article className="product-card" key={product.name}>
              <a href={`/product/${index + 1}`} className="product-image">
                <img src={product.image} alt={product.name} />
                <span className="product-tag">{product.tag}</span>
                <span className="quick-view">VIEW PRODUCT ↗</span>
              </a>

              <div className="product-info">
                <div>
                  <p className="product-category">{product.category}</p>
                  <h3>{product.name}</h3>
                </div>

                <div className="product-price">
                  <strong>{product.price}</strong>
                  <del>{product.oldPrice}</del>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="manifesto" id="about">
        <p className="eyebrow">MORE THAN JUST CLOTHES</p>
        <h2>
          GOOD STYLE.
          <br />
          <span>SECOND CHANCES.</span>
        </h2>
        <p>
          We believe great fashion doesn't have to be new.
          Every piece deserves another story. Find yours at RA-X.
        </p>
        <a href="#shop" className="light-button">
          DISCOVER RA-X ↗
        </a>
      </section>

      <section className="newsletter" id="collections">
        <div>
          <p className="eyebrow">STAY IN THE LOOP</p>
          <h2>GOOD FINDS DON'T WAIT.</h2>
          <p>Be the first to know about fresh drops and exclusive finds.</p>
        </div>
        <a href="mailto:hello@ra-x.in" className="primary-button">
          GET IN TOUCH ↗
        </a>
      </section>

      <footer className="footer">
        <a href="#" className="logo footer-logo">
          RA<span>-</span>X.
        </a>
        <p>THRIFT. REDEFINED.</p>
        <p>© 2026 RA-X. ALL RIGHTS RESERVED.</p>
      </footer>
    </main>
  );
}