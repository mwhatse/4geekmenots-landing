import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { updateCardSpotlight } from "./MotionPrimitives.jsx";

const FEY_SPRING = {
  type: "spring",
  visualDuration: 0.6,
  bounce: 0.22,
};

const CARD_POSES = [
  { y: -18, rotate: -10, zIndex: 2 },
  { y: 22, rotate: 7, zIndex: 3 },
  { y: -42, rotate: -3, zIndex: 4 },
  { y: 18, rotate: 8, zIndex: 5 },
  { y: -12, rotate: -6, zIndex: 6 },
];

const fmtUSD = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const getDisplayTitle = (title) => title?.split("|")[0]?.trim() || title;
const getStationDetails = (title) => {
  const displayTitle = getDisplayTitle(title);
  const match = displayTitle.match(/^LOVE\s+([A-Z]{3})\s+(.+?)(?:\s+Airport Code Shirt|\s+Tee)?$/i);

  return match
    ? { code: `LOVE ${match[1].toUpperCase()}`, city: match[2] }
    : { code: displayTitle, city: "City Love Series" };
};

const isStationCodeDrop = (product) => {
  const title = getDisplayTitle(product?.title);
  return /^LOVE\s+[A-Z]{3}\b/i.test(title) && !/Ramp Life/i.test(title);
};

function FeyProductImage({ product }) {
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
        className="product-image-fallback"
        role="img"
        aria-label={`${product.alt || product.title} preview unavailable`}
      >
        <strong aria-hidden="true">4G</strong>
        <small aria-hidden="true">Preview updating</small>
      </span>
    );
  }

  return (
    <picture>
      {hasAvifSource && <source srcSet={product.image} type="image/avif" />}
      <img
        src={fallbackImage}
        alt={product.alt || ""}
        width="720"
        height="900"
        loading="lazy"
        decoding="async"
        onError={() => setImageUnavailable(true)}
      />
    </picture>
  );
}

function MobileDropCard({ product }) {
  const { code, city } = getStationDetails(product.title);

  return (
    <article className="new-drop-card" onPointerMove={updateCardSpotlight}>
      <a
        href={product.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Shop ${code}, ${city}, on Etsy`}
      >
        <FeyProductImage product={product} />
        <div className="new-drop-card-copy">
          <p>City Love Series</p>
          <h3>{code}</h3>
          <span className="new-drop-card-city">{city}</span>
          <div>
            <span>From {fmtUSD(product.price)}</span>
            <strong>Shop Etsy</strong>
          </div>
        </div>
      </a>
    </article>
  );
}

function DesktopFeyCard({
  product,
  index,
  middle,
  spacing,
  activeId,
  setActiveId,
}) {
  const { code, city } = getStationDetails(product.title);
  const isActive = activeId === product.id;
  const hasActiveCard = Boolean(activeId);
  const pose = CARD_POSES[index] || CARD_POSES[CARD_POSES.length - 1];
  const offsetX = (index - middle) * spacing;

  return (
    <m.article
      className={`fey-card ${isActive ? "is-active" : ""}`}
      initial={{ x: 0, scale: 0.72, opacity: 0 }}
      animate={{
        x: isActive ? 0 : hasActiveCard ? offsetX * 0.28 : offsetX,
        y: isActive ? -8 : hasActiveCard ? 520 : pose.y,
        rotate: isActive ? 0 : hasActiveCard ? pose.rotate * 0.2 : pose.rotate,
        scale: isActive ? 1.08 : hasActiveCard ? 0.7 : 1,
        opacity: isActive ? 1 : hasActiveCard ? 0.42 : 1,
      }}
      whileHover={{
        scale: isActive ? 1.08 : hasActiveCard ? 0.72 : 1.045,
        y: isActive ? -8 : hasActiveCard ? 512 : pose.y - 8,
      }}
      transition={FEY_SPRING}
      style={{ zIndex: isActive ? 50 : pose.zIndex }}
      onPointerMove={updateCardSpotlight}
    >
      <a
        href={product.url}
        target="_blank"
        rel="noreferrer"
        tabIndex={hasActiveCard && !isActive ? -1 : 0}
        aria-hidden={hasActiveCard && !isActive ? "true" : undefined}
        aria-label={isActive
          ? `Shop ${code}, ${city}, on Etsy`
          : `Preview ${code}, ${city}`}
        onClick={(event) => {
          if (!isActive) {
            event.preventDefault();
            setActiveId(product.id);
          }
        }}
        onFocus={() => setActiveId(product.id)}
      >
        <FeyProductImage product={product} />
        <div className="fey-card-copy">
          <p className="fey-card-kicker">City Love Series</p>
          <h3>{code}</h3>
          <p className="fey-card-city">{city}</p>

          <AnimatePresence initial={false}>
            {isActive && (
              <m.p
                className="fey-card-description"
                initial={{ opacity: 0, x: 18, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 24, height: 0 }}
                transition={FEY_SPRING}
              >
                {product.description}
              </m.p>
            )}
          </AnimatePresence>

          <div className="fey-card-footer">
            <span>From {fmtUSD(product.price)}</span>
            <strong>{isActive ? "Shop on Etsy" : "View design"}</strong>
          </div>
        </div>
      </a>
    </m.article>
  );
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
  const [activeId, setActiveId] = useState(null);
  const [spacing, setSpacing] = useState(180);
  const stageRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const useFeyDeck = isDesktop && !reduceMotion;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 821px)");
    const updateViewport = () => {
      setIsDesktop(mediaQuery.matches);
      setActiveId(null);
    };

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    if (!useFeyDeck || !stageRef.current) return undefined;

    const stage = stageRef.current;
    const measure = () => {
      const width = stage.getBoundingClientRect().width;
      const estimatedCardWidth = width >= 1000 ? 292 : 238;
      setSpacing(Math.min(180, Math.max(112, (width - estimatedCardWidth - 32) / 4)));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [useFeyDeck]);

  useEffect(() => {
    if (!activeId) return undefined;

    const handlePointerDown = (event) => {
      if (stageRef.current && !stageRef.current.contains(event.target)) setActiveId(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setActiveId(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeId]);

  if (!featuredProducts.length) return null;

  return (
    <m.div
      className="new-drops-showcase"
      aria-labelledby="new-drops-title"
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduceMotion ? 0 : 0.68, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="new-drops-heading">
        <div>
          <h2 id="new-drops-title">New Drops!!</h2>
          <p>More added weekly</p>
        </div>
        {useFeyDeck && (
          <div className="fey-deck-guidance">
            <p>{activeId ? "Select the focused card again to shop" : "Select a city to bring it forward"}</p>
            <AnimatePresence>
              {activeId && (
                <m.button
                  type="button"
                  className="fey-reset"
                  onClick={() => setActiveId(null)}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  View all drops
                </m.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {useFeyDeck ? (
        <div
          ref={stageRef}
          className="fey-stage"
          role="region"
          aria-label="Interactive New Drops card display"
        >
          {featuredProducts.map((product, index) => (
            <DesktopFeyCard
              product={product}
              index={index}
              middle={(featuredProducts.length - 1) / 2}
              spacing={spacing}
              activeId={activeId}
              setActiveId={setActiveId}
              key={product.id}
            />
          ))}
        </div>
      ) : (
        <div
          className="new-drops-viewport"
          role="region"
          aria-label="New station-code apparel"
        >
          <div className="new-drops-track">
            {featuredProducts.map((product) => (
              <MobileDropCard product={product} key={product.id} />
            ))}
          </div>
        </div>
      )}
    </m.div>
  );
}
