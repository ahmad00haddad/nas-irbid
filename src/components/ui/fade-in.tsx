import { motion, useInView } from "framer-motion";
import { useRef, ReactNode } from "react";
import { elasticSoft } from "@/lib/motion";
import { useHydrated } from "@/hooks/use-hydrated";

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  direction?: "up" | "down" | "left" | "right" | "none";
  duration?: number;
  /** رأس الصفحة: يصل ظاهراً من السيرفر، ويتحرك فقط عند التنقل بين الصفحات */
  lead?: boolean;
}

export function FadeIn({ children, delay = 0, className = "", direction = "up", duration = 0.6, lead = false }: FadeInProps) {
  const hydrated = useHydrated();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-10% 0px" });

  const directionOffset = {
    up: { y: 24, x: 0 },
    down: { y: -24, x: 0 },
    left: { x: 24, y: 0 },
    right: { x: -24, y: 0 },
    none: { x: 0, y: 0 },
  };

  return (
    <motion.div
      ref={ref}
      initial={lead && !hydrated ? false : { opacity: 0, ...directionOffset[direction] }}
      animate={lead || isInView ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, ...directionOffset[direction] }}
      transition={{ ...elasticSoft, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({ children, className = "", staggerDelay = 0.1 }: { children: ReactNode, className?: string, staggerDelay?: number }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-10% 0px" }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: staggerDelay } }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }: { children: ReactNode, className?: string }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0, transition: elasticSoft }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
