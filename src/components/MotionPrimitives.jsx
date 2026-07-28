import React from "react";
import {
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";

const EASE_OUT = [0.16, 1, 0.3, 1];
const motionElements = {
  article: m.article,
  div: m.div,
  figure: m.figure,
};

export const revealItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.58, ease: EASE_OUT },
  },
};

export function Reveal({
  children,
  className = "",
  delay = 0,
  amount = 0.18,
  y = 28,
  ...props
}) {
  const reduceMotion = useReducedMotion();

  return (
    <m.div
      {...props}
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{
        duration: reduceMotion ? 0 : 0.64,
        delay: reduceMotion ? 0 : delay,
        ease: EASE_OUT,
      }}
    >
      {children}
    </m.div>
  );
}

export function RevealGroup({
  children,
  className = "",
  amount = 0.16,
  stagger = 0.08,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      initial={reduceMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduceMotion ? 0 : stagger,
          },
        },
      }}
    >
      {children}
    </m.div>
  );
}

export function RevealItem({
  as = "div",
  children,
  className = "",
}) {
  const reduceMotion = useReducedMotion();
  const Component = motionElements[as] || m.div;

  return (
    <Component
      className={className}
      variants={reduceMotion ? { hidden: {}, visible: {} } : revealItemVariants}
    >
      {children}
    </Component>
  );
}

export function MagneticLink({
  children,
  className = "",
  strength = 0.12,
  ...props
}) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springConfig = { stiffness: 320, damping: 24, mass: 0.3 };
  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  function handlePointerMove(event) {
    if (reduceMotion || event.pointerType !== "mouse") return;

    const bounds = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - bounds.left - bounds.width / 2) * strength);
    y.set((event.clientY - bounds.top - bounds.height / 2) * strength);
  }

  function resetPosition() {
    x.set(0);
    y.set(0);
  }

  return (
    <m.a
      {...props}
      className={`${className} magnetic-button`.trim()}
      style={reduceMotion ? undefined : { x: springX, y: springY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPosition}
      onBlur={resetPosition}
    >
      {children}
    </m.a>
  );
}

export function updateCardSpotlight(event) {
  if (event.pointerType === "touch") return;

  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty(
    "--spotlight-x",
    `${event.clientX - bounds.left}px`,
  );
  event.currentTarget.style.setProperty(
    "--spotlight-y",
    `${event.clientY - bounds.top}px`,
  );
}
