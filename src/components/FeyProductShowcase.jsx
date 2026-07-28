import React, { useEffect, useRef, useState } from "react";
import {
  LazyMotion,
  domAnimation,
  m,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";

const FLOW_SPEED = 34;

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
        height="900"
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

function NewDropCard({ product, duplicate = false }) {
  const title = getDisplayTitle(product.title);

  return (
    <article className="new-drop-card" aria-hidden={duplicate || undefined}>
      <a
        href={product.url}
        target="_blank"
        rel="noreferrer"
        tabIndex={duplicate ? -1 : undefined}
        aria-label={duplicate ? undefined : `Shop ${title} on Etsy`}
      >
        <FeyProductImage product={product} />
        <div className="new-drop-card-copy">
          <p>{product.collectionLabel}</p>
          <h3>{title}</h3>
          <div>
            <span>From {fmtUSD(product.price)}</span>
            <strong>Shop Etsy</strong>
          </div>
        </div>
      </a>
    </article>
  );
}

function normalizeOffset(value, loopWidth) {
  if (!loopWidth) return value;
  const wrapped = ((value % loopWidth) + loopWidth) % loopWidth;
  return wrapped === 0 ? 0 : wrapped - loopWidth;
}

export function FeyProductShowcase({ products = [] }) {
  const featuredProducts = products
    .filter((product) =>
      product?.url
      && (product?.fallbackImage || product?.image)
      && isStationCodeDrop(product))
    .slice(0, 5);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === "undefined" || window.matchMedia("(min-width: 821px)").matches);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loopWidth, setLoopWidth] = useState(0);
  const firstSetRef = useRef(null);
  const viewportRef = useRef(null);
  const didDragRef = useRef(false);
  const x = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const isInView = useInView(viewportRef, { amount: 0.1 });
  const shouldFlow = isDesktop && !reduceMotion && featuredProducts.length > 1;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 821px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    const firstSet = firstSetRef.current;
    if (!firstSet) return undefined;

    const measure = () => {
      const track = firstSet.parentElement;
      const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 16;
      setLoopWidth(firstSet.getBoundingClientRect().width + gap);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(firstSet);
    return () => observer.disconnect();
  }, [featuredProducts.length, shouldFlow]);

  useEffect(() => {
    x.set(0);
  }, [featuredProducts.length, shouldFlow, x]);

  useAnimationFrame((_, delta) => {
    if (!shouldFlow || !isInView || isPaused || isDragging || loopWidth <= 0) return;

    let next = x.get() - (delta / 1000) * FLOW_SPEED;
    if (next <= -loopWidth) next += loopWidth;
    x.set(next);
  });

  if (!featuredProducts.length) return null;

  const handleDragEnd = () => {
    x.set(normalizeOffset(x.get(), loopWidth));
    setIsDragging(false);
    window.requestAnimationFrame(() => {
      didDragRef.current = false;
    });
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <m.div
        className="new-drops-showcase"
        aria-labelledby="new-drops-title"
        initial={reduceMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: reduceMotion ? 0 : 0.68, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="new-drops-heading">
          <h2 id="new-drops-title">New Drops!!</h2>
          <p>More added weekly</p>
        </div>

        <div
          ref={viewportRef}
          className={`new-drops-viewport ${shouldFlow ? "is-flowing" : ""}`}
          role="region"
          aria-label="New station-code apparel"
          onPointerEnter={() => setIsPaused(true)}
          onPointerLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
          }}
        >
          <m.div
            className="new-drops-track"
            style={{ x: shouldFlow ? x : 0 }}
            drag={shouldFlow ? "x" : false}
            dragMomentum={false}
            onDragStart={() => {
              didDragRef.current = true;
              setIsDragging(true);
            }}
            onDragEnd={handleDragEnd}
            onClickCapture={(event) => {
              if (didDragRef.current) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
          >
            <div className="new-drops-set" ref={firstSetRef}>
              {featuredProducts.map((product) => (
                <NewDropCard product={product} key={product.id} />
              ))}
            </div>
            {shouldFlow && (
              <div className="new-drops-set" aria-hidden="true">
                {featuredProducts.map((product) => (
                  <NewDropCard product={product} duplicate key={`duplicate-${product.id}`} />
                ))}
              </div>
            )}
          </m.div>
        </div>
      </m.div>
    </LazyMotion>
  );
}
