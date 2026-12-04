"use client";

import { useTranslations } from "next-intl";
import { Download, Loader2, Package, Wrench } from "lucide-react";
import { Button, SectionHeader } from "@/components/ui";
import { Reveal } from "@/components";
import { Footer } from "@/layouts";
import { useContactModal } from "@/providers";

interface ProductItem {
  title: string;
  description: string;
}

const ITEM_ICONS = [Package, Wrench, Download] as const;

export function ProductsContent() {
  const t = useTranslations("pages.products");
  const { open } = useContactModal();
  const items = t.raw("items") as ProductItem[];

  return (
    <main className="flex min-h-screen flex-col bg-black text-white">
      <div className="container mx-auto flex-1 px-4 py-24 md:px-8">
        <Reveal>
          <SectionHeader
            label={t("label")}
            title={t("heading")}
            subtitle={t("subtitle")}
          />
        </Reveal>

        <Reveal as="section" className="mx-auto max-w-3xl">
          <p className="text-center leading-relaxed text-neutral-400">
            {t("intro")}
          </p>
        </Reveal>

        <Reveal delay={100}>
          <div
            role="status"
            aria-live="polite"
            className="mx-auto mt-12 flex max-w-xl flex-col items-center gap-5 border border-neutral-800 bg-white/[0.03] px-8 py-10 text-center"
          >
            <Loader2 className="h-7 w-7 animate-spin text-brand" />
            <p className="text-xs uppercase tracking-[0.3em] text-white/60">
              {t("loadingLabel")}
            </p>
            <div className="h-px w-48 overflow-hidden bg-white/15">
              <span className="gs-loader-bar block h-full w-1/3 bg-brand" />
            </div>
          </div>
        </Reveal>

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => {
            const Icon = ITEM_ICONS[index % ITEM_ICONS.length];

            return (
              <Reveal key={item.title} delay={index * 100} as="article">
                <div className="flex h-full flex-col border border-neutral-800 p-6 transition-colors hover:border-brand/40">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center border border-neutral-800 bg-white/[0.03]">
                      <Icon className="h-4 w-4 text-brand-foreground/80" />
                    </span>
                    <span className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/40">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {t("comingSoon")}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold">{item.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-neutral-400">
                    {item.description}
                  </p>

                  <div className="mt-6 h-1 w-full overflow-hidden bg-white/10">
                    <span className="gs-loader-bar block h-full w-1/3 bg-brand/70" />
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={150}>
          <div className="mx-auto mt-16 max-w-2xl text-center">
            <p className="text-sm leading-relaxed text-neutral-400">
              {t("notification")}
            </p>
            <Button onClick={open} aria-haspopup="dialog" className="mt-6 px-6 py-3">
              {t("cta")}
            </Button>
          </div>
        </Reveal>
      </div>

      <Footer />
    </main>
  );
}
