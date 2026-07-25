import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
} from "motion/react";

const CARD_STEP = 76;
const AUTO_ADVANCE_MS = 4600;
const SPRING = {
  type: "spring",
  stiffness: 130,
  damping: 22,
  mass: 0.9,
};

const fmtUSD = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const getDisplayTitle = (title) => title?.split("|")[0]?.trim() || title;
const isStationCodeDrop = (product) => {
  const title = getDisplayTitle(product?.title);
  return /^LOVE\s+[A-Z]{3}\b/i.test(title) && !/Ramp Life/i.test(title);
};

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
    .filter((product) =>
      product?.url
      && (product?.fallbackImage || product?.image)
      && isStationCodeDrop(product))
    .slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === "undefined" || window.matchMedia("(min-width: 821px)").matches);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const reduceMotion = useReducedMotion();
  const safeActiveIndex = Math.min(activeIndex, Math.max(featuredProducts.length - 1, 0));
  const selectedProduct = featuredProducts[safeActiveIndex];

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 821px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    if (reduceMotion || !isDesktop || isPaused || featuredProducts.length < 2) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % featuredProducts.length);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [cycleKey, featuredProducts.length, isDesktop, isPaused, reduceMotion]);

  useEffect(() => {
    if (isDesktop || !trackRef.current) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleCard = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const index = Number(visibleCard?.target.dataset.feyIndex);

        if (Number.isInteger(index)) setActiveIndex(index);
      },
      {
        root: trackRef.current,
        threshold: [0.58, 0.72],
      },
    );

    cardRefs.current.forEach((card) => {
      if (card) observer.observe(card);
    });

    return () => observer.disconnect();
  }, [featuredProducts.length, isDesktop]);

  const showProduct = (index, scrollOnMobile = false) => {
    setActiveIndex(index);
    setCycleKey((current) => current + 1);

    if (scrollOnMobile && !isDesktop) {
      const track = trackRef.current;
      const card = cardRefs.current[index];
      if (track && card) {
        track.scrollTo({
          left: card.offsetLeft - track.offsetLeft,
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }
    }
  };

  const showPrevious = () => {
    const nextIndex = (safeActiveIndex - 1 + featuredProducts.length) % featuredProducts.length;
    showProduct(nextIndex, true);
  };

  const showNext = () => {
    const nextIndex = (safeActiveIndex + 1) % featuredProducts.length;
    showProduct(nextIndex, true);
  };

  if (!selectedProduct) return null;

  return (
    <LazyMotion features={domAnimation} strict>
      <m.div
        className="fey-showcase"
        aria-label="Featured apparel"
        initial={reduceMotion ? false : { opacity: 0, y: 34, scale: 0.985 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.18 }}
        transition={{ duration: reduceMotion ? 0 : 0.72, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="fey-showcase-copy">
          <div className="fey-showcase-heading">
            <h2 className="fey-showcase-label">New Drops!!</h2>
            <p className="fey-showcase-subtitle">More added weekly</p>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={selectedProduct.id}
              className="fey-product-detail"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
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
          </AnimatePresence>

          <div className="fey-deck-controls" aria-label="Featured design controls">
            <button type="button" onClick={showPrevious} aria-label="Show previous featured design">
              Previous
            </button>
            <span aria-hidden="true">Design {safeActiveIndex + 1} of {featuredProducts.length}</span>
            <button type="button" onClick={showNext} aria-label="Show next featured design">
              Next
            </button>
          </div>
        </div>

        <div
          className="fey-card-stage"
          role="group"
          aria-label="Choose a featured design"
          onPointerEnter={() => setIsPaused(true)}
          onPointerLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
          }}
        >
          <m.div
            className="fey-selection-light"
            aria-hidden="true"
            animate={reduceMotion ? undefined : {
              opacity: [0.42, 0.68, 0.42],
              scale: [0.98, 1.04, 0.98],
            }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="fey-card-track" ref={trackRef}>
            {featuredProducts.map((product, index) => {
              const deckSlot = (index - safeActiveIndex + featuredProducts.length) % featuredProducts.length;
              const isActive = deckSlot === 0;

              return (
                <m.button
                  type="button"
                  className={`fey-product-card ${isActive ? "is-active" : ""}`}
                  style={{
                    "--fey-layer": featuredProducts.length - deckSlot,
                  }}
                  key={product.id}
                  ref={(card) => {
                    cardRefs.current[index] = card;
                  }}
                  data-fey-index={index}
                  initial={reduceMotion ? false : { opacity: 0, x: (index + 1) * 34, scale: 0.96 }}
                  animate={{
                    opacity: 1,
                    x: deckSlot * CARD_STEP,
                    y: reduceMotion ? 0 : isActive ? -14 : deckSlot * 3,
                    rotate: reduceMotion || isActive ? 0 : (deckSlot - 2) * 0.65,
                    scale: reduceMotion ? 1 : 1 - deckSlot * 0.018,
                  }}
                  transition={reduceMotion ? { duration: 0 } : { ...SPRING, delay: index * 0.025 }}
                  aria-label={`Show ${getDisplayTitle(product.title)}`}
                  aria-pressed={isActive}
                  onMouseEnter={() => showProduct(index)}
                  onFocus={() => showProduct(index)}
                  onClick={() => showProduct(index)}
                >
                  <FeyProductImage product={product} />
                  <span className="fey-card-caption">{getDisplayTitle(product.title)}</span>
                </m.button>
              );
            })}
          </div>
        </div>
      </m.div>
    </LazyMotion>
  );
}
