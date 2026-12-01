"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui";
import {
  HeroHeadline,
  HeroButtons,
  HeroServiceSwitch,
  HeroShape,
  HeroScrollIndicator,
  HeroStats,
} from "./components";

export function Hero() {
  const t = useTranslations("hero");
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.35]);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100dvh] items-center overflow-hidden py-[100px] sm:py-[110px]"
    >
      <motion.div className="absolute inset-0 z-0" style={{ y: backgroundY }}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a2a24_0%,_#000_100%)]"></div>
      </motion.div>

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="container relative z-10 mx-auto"
      >
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2 md:gap-8 lg:gap-12">
          <div className="flex flex-col">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6"
            >
              <Badge variant="outline" className="border-brand/30 text-brand-foreground/90">
                {t("badge")}
              </Badge>
            </motion.div>

            <HeroHeadline />
            <HeroServiceSwitch />

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mb-8 max-w-md text-lg text-neutral-400"
            >
              {t("description")}
            </motion.p>

            <HeroButtons />
          </div>

          <div className="mx-auto w-full max-w-[320px] sm:max-w-[380px] md:max-w-[460px]">
            <div className="relative aspect-square w-full">
              <HeroShape />
            </div>
          </div>
        </div>

        <HeroStats />
        <HeroScrollIndicator />
      </motion.div>
    </section>
  );
}
