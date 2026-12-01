"use client";

import { motion, MotionConfig } from "framer-motion";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" as const } },
};

const stack = ["Next.js", "Tailwind CSS", "Framer Motion", "Mongoose"];

export function Hero({ children }: { children?: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        variants={container}
        initial="hidden"
        animate="show"
        className="flex w-full max-w-2xl flex-col items-center gap-8 text-center"
      >
        <motion.h1
          variants={item}
          className="bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-300 bg-clip-text text-5xl font-bold tracking-tight text-transparent sm:text-6xl"
        >
          Trader
        </motion.h1>

        <motion.p variants={item} className="max-w-md text-lg text-zinc-400">
          A clean starting point, ready for your first feature.
        </motion.p>

        <motion.ul variants={item} className="flex flex-wrap justify-center gap-2">
          {stack.map((name) => (
            <li
              key={name}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-zinc-300"
            >
              {name}
            </li>
          ))}
        </motion.ul>

        <motion.div variants={item} className="w-full">
          {children}
        </motion.div>
      </motion.section>
    </MotionConfig>
  );
}
