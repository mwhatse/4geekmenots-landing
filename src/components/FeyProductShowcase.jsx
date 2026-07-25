import React, { useState } from "react";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";

const CARD_STEP = 76;
const SHIFT_DISTANCE = 78;
const SPRING = {
  type: "spring",
  stiffness: 170,
  damping: 24,
  mass: 0.85,
};

const fmtUSD = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const getDisplayTitle = (title) => title?.split("|")[0]?.trim() || title;

function FeyProductImage({ product }) {
  const fallbackImage = product.fallbackImage || product.image;
  const hasAvifSource = product.image
    && product.image !== fallbackImage
    && product.image.split("?")[0].toLowerCase().endsWith(".avif");

  return (
    <picture>
      {hasAvifSource && <source srcSet={product.image} type="image/avif" />}
      <img
        src={fallbackImage}
        alt=""
        width="720"
        height="1200"
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

export function FeyProductShowcase({ products = [] }) {
  const featuredProducts = products
    .filter((product) => product?.url && (product?.fallbackImage || product?.image))
    .slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const safeActiveIndex = Math.min(activeIndex, Math.max(featuredProducts.length - 1, 0));
  const selectedProduct = featuredProducts[safeActiveIndex];

  if (!selectedProduct) return null;

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="fey-showcase" aria-label="Featured apparel">
        <div className="fey-showcase-copy">
          <span className="fey-showcase-label">Featured now</span>
          <m.div
            key={selectedProduct.id}
            className="fey-product-detail"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
            aria-live="polite"
          >
            <p className="fey-product-collection">{selectedProduct.collectionLabel}</p>
            <h3>{getDisplayTitle(selectedProduct.title)}</h3>
            <p>{selectedProduct.description}</p>
            <div className="fey-product-action">
              <div>
                <span>From</span>
                <strong>{fmtUSD(selectedProduct.price)}</strong>
              </div>
              <a
                className="button button-accent"
                href={selectedProduct.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Shop ${getDisplayTitle(selectedProduct.title)} on Etsy`}
              >
                Shop Etsy
              </a>
            </div>
          </m.div>
        </div>

        <div
          className="fey-card-stage"
          role="group"
          aria-label="Choose a featured design"
          onMouseLeave={() => setActiveIndex(0)}
        >
          <div className="fey-card-track">
            {featuredProducts.map((product, index) => {
              const isActive = safeActiveIndex === index;
              const shouldShift = index > safeActiveIndex;

              return (
                <m.button
                  type="button"
                  className={`fey-product-card ${isActive ? "is-active" : ""}`}
                  style={{ "--fey-index": index }}
                  key={product.id}
                  initial={reduceMotion ? false : { opacity: 0, x: -index * CARD_STEP }}
                  animate={{
                    opacity: 1,
                    x: reduceMotion || !shouldShift ? 0 : SHIFT_DISTANCE,
                    y: reduceMotion || !isActive ? 0 : -10,
                  }}
                  transition={reduceMotion ? { duration: 0 } : { ...SPRING, delay: index * 0.045 }}
                  aria-label={`Show ${getDisplayTitle(product.title)}`}
                  aria-pressed={isActive}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                >
                  <FeyProductImage product={product} />
                  <span className="fey-card-caption">{getDisplayTitle(product.title)}</span>
                </m.button>
              );
            })}
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
