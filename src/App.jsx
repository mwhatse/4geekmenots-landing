import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
} from "motion/react";
import { collections, productImageOverrides, products, STORE_URL } from "./products.js";
import { siteConfig } from "./config.js";
import {
  MagneticLink,
  Reveal,
  RevealGroup,
  RevealItem,
  revealItemVariants,
  updateCardSpotlight,
} from "./components/MotionPrimitives.jsx";
import "./style.css";

const FeyProductShowcase = lazy(() =>
  import("./components/FeyProductShowcase.jsx").then((module) => ({
    default: module.FeyProductShowcase,
  })),
);

const fmtUSD = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

function ProductImage({ product, eager = false, className = "" }) {
  const fallbackImage = product.fallbackImage || product.image;
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const hasAvifSource = product.image
    && product.image !== fallbackImage
    && product.image.split("?")[0].toLowerCase().endsWith(".avif");

  useEffect(() => {
    setImageUnavailable(false);
  }, [product.id, product.image, fallbackImage]);

  if (imageUnavailable) {
    return (
      <span
        className={`product-image-fallback ${className}`.trim()}
        role="img"
        aria-label={`${product.alt || product.title} preview unavailable`}
      >
        <strong aria-hidden="true">4G</strong>
        <small aria-hidden="true">Preview updating</small>
      </span>
    );
  }

  return (
    <picture className={className}>
      {hasAvifSource && <source srcSet={product.image} type="image/avif" />}
      <img
        src={fallbackImage}
        alt={product.alt}
        width="1200"
        height="1200"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
        onError={() => setImageUnavailable(true)}
      />
    </picture>
  );
}

function getEtsyListingId(url) {
  return url?.match(/\/listing\/(\d+)/)?.[1] || null;
}

function mergeAutomatedCatalog(automatedProducts, curatedProducts) {
  const curatedByListing = new Map(
    curatedProducts
      .map((product) => [getEtsyListingId(product.url), product])
      .filter(([listingId]) => listingId),
  );
  const automatedListingIds = new Set();

  const mergedProducts = automatedProducts.map((automatedProduct) => {
    const listingId = automatedProduct.etsyListingId || getEtsyListingId(automatedProduct.url);
    if (listingId) automatedListingIds.add(listingId);

    const curatedProduct = listingId ? curatedByListing.get(listingId) : null;
    const imageOverride = listingId ? productImageOverrides[listingId] : null;
    if (!curatedProduct) {
      return imageOverride
        ? { ...automatedProduct, ...imageOverride }
        : automatedProduct;
    }

    const preserveAutomatedImage = curatedProduct.preserveAutomatedImage === true;

    return {
      ...automatedProduct,
      ...curatedProduct,
      image: preserveAutomatedImage ? automatedProduct.image : curatedProduct.image,
      fallbackImage: preserveAutomatedImage
        ? automatedProduct.fallbackImage
        : curatedProduct.fallbackImage,
      price: automatedProduct.price,
      url: automatedProduct.url,
      printifyId: automatedProduct.printifyId,
      etsyListingId: listingId,
      createdAt: automatedProduct.createdAt,
      updatedAt: automatedProduct.updatedAt,
    };
  });

  const unmatchedCuratedProducts = curatedProducts.filter((product) => {
    const listingId = getEtsyListingId(product.url);
    return !listingId || !automatedListingIds.has(listingId);
  });

  return [...mergedProducts, ...unmatchedCuratedProducts];
}

function useCatalogProducts() {
  const [catalogProducts, setCatalogProducts] = useState(products);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAutomatedCatalog() {
      try {
        const response = await fetch("/api/products", {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });

        if (!response.ok) return;

        const result = await response.json();
        if (!Array.isArray(result.products) || result.products.length === 0) return;

        setCatalogProducts(mergeAutomatedCatalog(result.products, products));
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.warn("Using the saved catalog because the automated feed is unavailable.");
        }
      }
    }

    loadAutomatedCatalog();
    return () => controller.abort();
  }, []);

  return catalogProducts;
}

function getDisplayTitle(title) {
  return title?.split("|")[0]?.trim() || title;
}

function Header() {
  const navItems = [
    ["Shop", "#shop"],
    ["Custom", "#custom"],
    ["Process", "#process"],
    ["About", "#about"],
  ];

  return (
    <header className="site-header">
      <div className="shell header-row">
        <a className="brand-lockup" href="#top" aria-label="4GeekMeNot home">
          <span className="brand-mark" aria-hidden="true">4G</span>
          <span>
            <strong>4GeekMeNot</strong>
            <small>Apparel by RJ Creative Group</small>
          </span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map(([label, href]) => (
            <a key={href} href={href}>{label}</a>
          ))}
          <a className="button button-small button-accent" href={STORE_URL} target="_blank" rel="noreferrer">
            Shop Etsy
          </a>
        </nav>

        <details className="mobile-nav">
          <summary>Menu</summary>
          <nav aria-label="Mobile navigation">
            {navItems.map(([label, href]) => (
              <a key={href} href={href}>{label}</a>
            ))}
            <a href={STORE_URL} target="_blank" rel="noreferrer">Shop Etsy</a>
          </nav>
        </details>
      </div>
    </header>
  );
}

function Hero({ catalogProducts }) {
  const heroProducts = catalogProducts.slice(0, 3);
  const reduceMotion = useReducedMotion();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero-grid">
        <m.div
          className="hero-copy"
          initial={reduceMotion ? false : "hidden"}
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: reduceMotion ? 0 : 0.09,
                delayChildren: reduceMotion ? 0 : 0.08,
              },
            },
          }}
        >
          <m.p className="eyebrow" variants={reduceMotion ? undefined : revealItemVariants}>
            Apparel by RJ Creative Group
          </m.p>
          <m.h1 id="hero-title" variants={reduceMotion ? undefined : revealItemVariants}>
            Shop originals. Make yours.
          </m.h1>
          <m.p className="hero-intro" variants={reduceMotion ? undefined : revealItemVariants}>
            Original apparel and custom printing for your people, event, brand, or next favorite piece.
          </m.p>
          <m.div className="button-row" variants={reduceMotion ? undefined : revealItemVariants}>
            <MagneticLink className="button button-accent" href="#shop">
              Shop collections
            </MagneticLink>
            <MagneticLink className="button button-outline" href="#custom">
              Start custom order
            </MagneticLink>
          </m.div>
        </m.div>

        <m.div
          className="hero-art"
          aria-label="Featured 4GeekMeNot apparel"
          initial={reduceMotion ? false : "hidden"}
          animate="visible"
          variants={{
            hidden: { opacity: 0, y: 30, scale: 0.985 },
            visible: {
              opacity: 1,
              y: 0,
              scale: 1,
              transition: {
                duration: reduceMotion ? 0 : 0.74,
                delay: reduceMotion ? 0 : 0.2,
                ease: [0.16, 1, 0.3, 1],
                staggerChildren: reduceMotion ? 0 : 0.09,
                delayChildren: reduceMotion ? 0 : 0.28,
              },
            },
          }}
        >
          {heroProducts.map((product, index) => (
            <m.figure
              className={`hero-product ${
                index === 0
                  ? "hero-product-main"
                  : index === 1
                    ? "hero-product-secondary"
                    : "hero-product-tertiary"
              } ${product.heroImageFit === "cover" ? "hero-product-image-cover" : ""}`.trim()}
              key={product.id}
              variants={reduceMotion ? undefined : {
                hidden: { opacity: 0, y: 18, scale: 0.98 },
                visible: {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: {
                    duration: 0.58,
                    ease: [0.16, 1, 0.3, 1],
                  },
                },
              }}
              onPointerMove={updateCardSpotlight}
            >
              <a
                className="hero-product-link"
                href={product.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`View ${product.title} on Etsy`}
              >
                <ProductImage product={product} eager={index === 0} />
              </a>
              <figcaption>
                <span className="hero-product-meta">
                  <span>{product.collectionLabel}</span>
                  <span>From {fmtUSD(product.price)}</span>
                </span>
                <strong>{getDisplayTitle(product.title)}</strong>
              </figcaption>
            </m.figure>
          ))}
        </m.div>
      </div>
    </section>
  );
}

function CustomerPaths() {
  return (
    <section className="path-section" aria-labelledby="path-title">
      <RevealGroup className="shell">
        <RevealItem>
          <h2 id="path-title">Two ways to make it yours.</h2>
        </RevealItem>
        <div className="path-grid">
          <RevealItem as="article" className="path path-shop">
            <div>
              <p className="path-index">Ready to wear</p>
              <h3>Shop original 4GeekMeNot designs.</h3>
              <p>Browse graphic tees, hoodies, and statement pieces. Etsy handles secure checkout and nationwide shipping.</p>
              <a className="text-link" href="#catalog">Shop collections</a>
            </div>
            <picture className="path-shop-photo">
              <img
                src="/img/real-men-fly-delta-atlanta.jpg"
                alt="Man wearing a navy Real Men Fly Delta T-shirt with the Atlanta skyline behind him"
                width="960"
                height="1280"
                loading="lazy"
                decoding="async"
              />
            </picture>
          </RevealItem>

          <RevealItem as="article" className="path path-custom">
            <p className="path-index">Built for you</p>
            <h3>Bring the idea. We will choose the right way to produce it.</h3>
            <p>
              One-offs, local runs, family events, business apparel, and group orders can be produced in-house or through a trusted partner.
            </p>
            <a className="text-link" href="#custom">Start custom order</a>
          </RevealItem>
        </div>
      </RevealGroup>
    </section>
  );
}

function FeaturedProducts({ catalogProducts }) {
  return (
    <section id="shop" className="featured-section" aria-label="Featured apparel">
      <div className="shell">
        <Suspense
          fallback={(
            <div className="new-drops-showcase new-drops-loading" role="status" aria-label="Loading featured designs">
              <div className="new-drops-loading-heading" />
              <div className="new-drops-loading-track">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        >
          <FeyProductShowcase products={catalogProducts} />
        </Suspense>
      </div>
    </section>
  );
}

function ProductCatalog({ catalogProducts }) {
  const [activeCollection, setActiveCollection] = useState("all");
  const reduceMotion = useReducedMotion();

  const visibleProducts = useMemo(
    () => activeCollection === "all"
      ? catalogProducts
      : catalogProducts.filter((product) => product.collection === activeCollection),
    [activeCollection, catalogProducts],
  );

  return (
    <section id="catalog" className="catalog-section" aria-labelledby="catalog-title">
      <div className="shell">
        <Reveal className="section-heading">
          <h2 id="catalog-title">Shop every design.</h2>
          <p>Original graphics, made to order. Final sizes, colors, and shipping details are shown on Etsy.</p>
        </Reveal>

        <Reveal className="collection-filter" aria-label="Filter products by collection" delay={0.04}>
          {collections.map((collection) => (
            <m.button
              key={collection.id}
              type="button"
              className={activeCollection === collection.id ? "is-active" : ""}
              aria-pressed={activeCollection === collection.id}
              onClick={() => setActiveCollection(collection.id)}
            >
              {activeCollection === collection.id && (
                <m.span
                  className="collection-filter-active"
                  layoutId="collection-filter-active"
                  transition={reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 480, damping: 38 }}
                />
              )}
              <span className="collection-filter-label">{collection.label}</span>
            </m.button>
          ))}
        </Reveal>

        <AnimatePresence mode="wait" initial={false}>
          <m.div
            className="product-grid"
            key={activeCollection}
            aria-live="polite"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{
              duration: reduceMotion ? 0 : 0.28,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {visibleProducts.map((product, index) => (
              <article
                className={`product-card ${index === 0 && activeCollection === "all" ? "product-card-featured" : ""}`}
                key={product.id}
                onPointerMove={updateCardSpotlight}
              >
                <a
                  className="product-image-link"
                  href={product.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Shop ${getDisplayTitle(product.title)} on Etsy`}
                >
                  <ProductImage product={product} />
                </a>
                <div className="product-content">
                  <div className="product-meta">
                    <span>{product.collectionLabel}</span>
                    <span>Made to order</span>
                  </div>
                  <h3>{getDisplayTitle(product.title)}</h3>
                  <p>{product.description}</p>
                  <div className="product-card-footer">
                    <div className="product-price">
                      <span>From</span>
                      <strong>{fmtUSD(product.price)}</strong>
                    </div>
                    <a
                      className="product-shop-link"
                      href={product.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Shop ${getDisplayTitle(product.title)} on Etsy`}
                    >
                      Shop Etsy
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </m.div>
        </AnimatePresence>

        <Reveal className="catalog-footer" amount={0.4}>
          <p>Looking for every available color and size?</p>
          <a className="button button-outline" href={STORE_URL} target="_blank" rel="noreferrer">Shop Etsy</a>
        </Reveal>
      </div>
    </section>
  );
}

function CustomOrderForm() {
  const [step, setStep] = useState("form");
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [submitting, setSubmitting] = useState(false);

  function handleReview(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setDraft(data);
    setStatus({ type: "idle", message: "" });
    setStep("review");
  }

  async function handleSend() {
    if (!draft) return;

    setSubmitting(true);
    setStatus({ type: "idle", message: "" });

    try {
      const response = await fetch(siteConfig.quoteEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "We could not submit your request. Please try again.");
      }

      setStep("sent");
    } catch (error) {
      setStatus({
        type: "error",
        message: error instanceof Error ? error.message : "We could not submit your request. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  function startAnotherRequest() {
    setDraft(null);
    setStatus({ type: "idle", message: "" });
    setStep("form");
  }

  const reviewItems = draft ? [
    ["Name", draft.name],
    ["Email", draft.email],
    ["Phone", draft.phone || "Not provided"],
    ["Project type", draft.projectType],
    ["Estimated quantity", draft.quantity || "Not specified"],
    ["Needed by", draft.deadline
      ? new Date(`${draft.deadline}T00:00:00`).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "Not specified"],
  ] : [];

  if (step === "review" && draft) {
    return (
      <section className="quote-form quote-review" aria-labelledby="quote-review-title">
        <div className="review-heading">
          <p className="review-step">Review your request</p>
          <h3 id="quote-review-title">Check everything before sending.</h3>
          <p>Nothing has been sent yet. Confirm the details below, then send the request to RJ Creative Group.</p>
        </div>

        <dl className="review-list">
          {reviewItems.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="review-details">
            <dt>What you want to make</dt>
            <dd>{draft.details}</dd>
          </div>
        </dl>

        {status.message && (
          <p className="form-status form-status-error" role="alert">
            {status.message}
          </p>
        )}

        <div className="review-actions">
          <button
            className="button button-outline"
            type="button"
            onClick={() => setStep("form")}
            disabled={submitting}
          >
            Back to edit
          </button>
          <button
            className="button button-accent"
            type="button"
            onClick={handleSend}
            disabled={submitting}
          >
            {submitting ? "Sending request..." : "Send quote request"}
          </button>
        </div>
      </section>
    );
  }

  if (step === "sent") {
    return (
      <section className="quote-form quote-confirmation" aria-labelledby="quote-sent-title" role="status" aria-live="polite">
        <div className="confirmation-mark">Sent</div>
        <p className="review-step">Request delivered</p>
        <h3 id="quote-sent-title">Your quote request was sent.</h3>
        <p>
          RJ Creative Group received your custom apparel request in the quote dashboard. We will review the details and follow up with next steps.
        </p>
        <p className="confirmation-note">You can close this page. There is nothing else you need to submit.</p>
        <button className="button button-outline" type="button" onClick={startAnotherRequest}>
          Send another request
        </button>
      </section>
    );
  }

  return (
    <form className="quote-form" onSubmit={handleReview}>
      <div className="field-row">
        <label>
          Name
          <input name="name" type="text" autoComplete="name" defaultValue={draft?.name || ""} required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" defaultValue={draft?.email || ""} required />
        </label>
      </div>

      <div className="field-row">
        <label>
          Phone
          <input name="phone" type="tel" autoComplete="tel" placeholder="Optional" defaultValue={draft?.phone || ""} />
        </label>
        <label>
          Project type
          <select name="projectType" defaultValue={draft?.projectType || ""} required>
            <option value="" disabled>Select one</option>
            <option>One personalized item</option>
            <option>Family or group order</option>
            <option>Event apparel</option>
            <option>Business or organization</option>
            <option>Design help only</option>
            <option>Not sure yet</option>
          </select>
        </label>
      </div>

      <div className="field-row">
        <label>
          Estimated quantity
          <input name="quantity" type="number" min="1" inputMode="numeric" placeholder="Optional" defaultValue={draft?.quantity || ""} />
        </label>
        <label>
          Needed by
          <input name="deadline" type="date" defaultValue={draft?.deadline || ""} />
        </label>
      </div>

      <label>
        Tell us what you want to make
        <textarea name="details" rows="5" minLength="10" required defaultValue={draft?.details || ""} placeholder="Product type, colors, sizes, artwork, occasion, and anything else that matters." />
      </label>

      <label className="honeypot-field" aria-hidden="true">
        Website
        <input name="website" type="text" tabIndex="-1" autoComplete="off" />
      </label>

      <p className="form-note">
        You will review these details before anything is sent.
      </p>
      <button className="button button-accent" type="submit">
        Review request
      </button>
    </form>
  );
}

function CustomApparel() {
  return (
    <section id="custom" className="custom-section" aria-labelledby="custom-title">
      <div className="shell custom-grid">
        <div className="custom-copy">
          <Reveal>
            <h2 id="custom-title">Custom apparel without production guesswork.</h2>
            <p>
              Tell us the goal, quantity, timeline, and destination. RJ Creative Group will recommend the right production path and prepare the quote.
            </p>

            <div className="capability-list">
              <div><strong>Personalized pieces</strong><span>Names, gifts, moments, and one-offs</span></div>
              <div><strong>Local small runs</strong><span>Events, reunions, teams, and community groups</span></div>
              <div><strong>Business apparel</strong><span>Branded shirts, launches, and staff gear</span></div>
              <div><strong>Flexible fulfillment</strong><span>In-house production or distributed shipping</span></div>
            </div>
          </Reveal>
        </div>
        <Reveal delay={0.08}>
          <CustomOrderForm />
        </Reveal>
      </div>
    </section>
  );
}

function Process() {
  const items = [
    ["Share the idea", "Tell us who it is for, how many you need, when you need it, and what you want it to say."],
    ["Approve the proof", "We refine the artwork, confirm the garment and production method, then send a clear quote and visual proof."],
    ["We produce and deliver", "Your order is produced in-house or with a trusted partner, then prepared for pickup or shipping."],
  ];

  return (
    <section id="process" className="process-section" aria-labelledby="process-title">
      <RevealGroup className="shell process-grid">
        <RevealItem>
          <h2 id="process-title">A clear path from idea to finished piece.</h2>
          <p>Customers describe the outcome. We handle the production decision.</p>
        </RevealItem>
        <div className="process-list">
          {items.map(([title, description]) => (
            <RevealItem as="article" key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </RevealItem>
          ))}
        </div>
      </RevealGroup>
    </section>
  );
}

function About() {
  const product = products.find((item) => item.id === "heal-hoodie");

  return (
    <section id="about" className="about-section" aria-labelledby="about-title">
      <RevealGroup className="shell about-grid">
        <RevealItem as="figure" className="about-art">
          <ProductImage product={product} />
          <figcaption>Designed by 4GeekMeNot. Produced for the needs of the order.</figcaption>
        </RevealItem>
        <RevealItem className="about-copy">
          <h2 id="about-title">One apparel brand. More ways to make the work real.</h2>
          <p>
            4GeekMeNot began as a print-on-demand graphic tee shop. Today it is the apparel arm of RJ Creative Group, combining original design, hands-on production, and trusted fulfillment partners.
          </p>
          <p>
            Ready-made products can ship through Etsy and Printify. Local, personalized, and small-run projects can be produced in-house. The customer gets one clear experience either way.
          </p>
          {siteConfig.rjSiteUrl && (
            <a className="text-link" href={siteConfig.rjSiteUrl}>Visit RJ Creative Group</a>
          )}
        </RevealItem>
      </RevealGroup>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="final-cta-title">
      <Reveal className="shell">
        <div className="final-cta-inner">
          <h2 id="final-cta-title">Have the idea? Let us help make it wearable.</h2>
          <a className="button button-dark" href="#custom">Start custom order</a>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <strong>4GeekMeNot</strong>
          <p>An apparel brand of RJ Creative Group LLC.</p>
        </div>
        <div className="footer-links">
          <a href="#shop">Shop</a>
          <a href="#custom">Custom apparel</a>
          {siteConfig.rjSiteUrl && <a href={siteConfig.rjSiteUrl}>RJ Creative Group</a>}
        </div>
        <small>Copyright {new Date().getFullYear()} RJ Creative Group LLC.</small>
      </div>
    </footer>
  );
}

export default function App() {
  const catalogProducts = useCatalogProducts();

  return (
    <LazyMotion features={domAnimation} strict>
      <div id="top">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header />
        <main id="main-content">
          <Hero catalogProducts={catalogProducts} />
          <FeaturedProducts catalogProducts={catalogProducts} />
          <ProductCatalog catalogProducts={catalogProducts} />
          <CustomerPaths />
          <CustomApparel />
          <Process />
          <About />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}
