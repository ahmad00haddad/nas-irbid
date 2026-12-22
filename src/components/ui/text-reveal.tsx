import { useRef, ReactNode } from "react";
import type { Variants } from "framer-motion";
import { motion, useInView } from "framer-motion";
import { useHydrated } from "@/hooks/use-hydrated";

interface TextRevealProps {
  children: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  delay?: number;
  /** "word" splits by word, "char" splits by character */
  by?: "word" | "char";
  /** رأس الصفحة: يصل ظاهراً من السيرفر، ويتحرك فقط عند التنقل بين الصفحات */
  lead?: boolean;
}

export function TextReveal({
  children,
  className = "",
  as: Tag = "p",
  delay = 0,
  by = "word",
  lead = false,
}: TextRevealProps) {
  const hydrated = useHydrated();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-5% 0px" });

  const tokens = by === "char"
    ? children.split("")
    : children.split(" ");

  const container = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: by === "char" ? 0.03 : 0.08,
        delayChildren: delay,
      },
    },
  };

  const item: Variants = {
    hidden: { y: "0.35em", opacity: 0 },
    show: {
      y: "0em",
      opacity: 1,
      transition: {
        duration: 0.65,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  };


  return (
    <Tag className={className} ref={ref} aria-label={children}>
      <motion.span
        variants={container}
        initial={lead && !hydrated ? false : "hidden"}
        animate={lead || isInView ? "show" : "hidden"}
        className="inline-flex flex-wrap gap-x-[0.25em]"
        aria-hidden
      >
        {tokens.map((token, i) => (
          <span key={i} className="inline-block leading-[1.6]">
            <motion.span
              variants={item}
              className="inline-block"
            >
              {token}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
