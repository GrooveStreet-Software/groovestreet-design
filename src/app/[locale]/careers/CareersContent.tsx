"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Briefcase, Check, MapPin, Upload } from "lucide-react";
import {
  Button,
  FieldLabel,
  Input,
  SectionHeader,
  Textarea,
} from "@/components/ui";
import { Reveal } from "@/components";
import { Footer } from "@/layouts";
import { trackEvent } from "@/lib/analytics";

const POSITION_KEYS = ["systems", "cyber"] as const;
type PositionKey = (typeof POSITION_KEYS)[number];

interface Position {
  title: string;
  type: string;
  location: string;
  summary: string;
  requirementsTitle: string;
  requirements: string[];
}

type FormStatus = "idle" | "submitting" | "success" | "error";

export function CareersContent() {
  const t = useTranslations("pages.careers");
  const positions = t.raw("positions") as Record<PositionKey, Position>;
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const applyFor = (key: PositionKey) => {
    setSelected(positions[key].title);
    setStatus("idle");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setStatus("submitting");
    setErrorMessage("");

    try {
      const response = await fetch("/api/careers", {
        method: "POST",
        body: data,
      });
      const body = (await response.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !body?.success) {
        setErrorMessage(body?.error ?? t("form.error"));
        setStatus("error");
        return;
      }

      trackEvent("career_apply", {
        position: String(data.get("position") ?? ""),
      });
      form.reset();
      setSelected("");
      setStatus("success");
    } catch {
      setErrorMessage(t("form.error"));
      setStatus("error");
    }
  };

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

        <Reveal as="section" className="mx-auto mt-6 max-w-3xl">
          <p className="text-center leading-relaxed text-neutral-400">
            {t("intro")}
          </p>
        </Reveal>

        <div className="mx-auto mt-16 max-w-4xl">
          <h2 className="text-2xl font-bold">{t("positionsTitle")}</h2>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {POSITION_KEYS.map((key, index) => {
              const position = positions[key];

              return (
                <Reveal key={key} delay={index * 100} as="article">
                  <div className="flex h-full flex-col border border-neutral-800 p-6 transition-colors hover:border-brand/40">
                    <div className="mb-4 flex items-center gap-2 text-xs uppercase tracking-widest text-brand-foreground/70">
                      <Briefcase className="h-3.5 w-3.5" />
                      {position.type}
                    </div>
                    <h3 className="text-xl font-bold">{position.title}</h3>
                    <p className="mt-2 flex items-center gap-1.5 text-xs uppercase tracking-widest text-white/60">
                      <MapPin className="h-3 w-3" />
                      {position.location}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                      {position.summary}
                    </p>

                    <div className="mt-6">
                      <p className="mb-3 text-xs uppercase tracking-widest text-white/60">
                        {position.requirementsTitle}
                      </p>
                      <ul className="space-y-2">
                        {position.requirements.map((requirement) => (
                          <li
                            key={requirement}
                            className="flex items-start gap-2 text-sm leading-relaxed text-neutral-400"
                          >
                            <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-foreground/70" />
                            <span>{requirement}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => applyFor(key)}
                      className="mt-6 inline-flex items-center justify-center gap-2 border border-white px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-white hover:text-black"
                    >
                      {t("applyFor")}
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        <div id="apply" className="mx-auto mt-20 max-w-2xl scroll-mt-24">
          <Reveal>
            <SectionHeader
              label={t("form.label")}
              title={t("form.title")}
              subtitle={t("form.subtitle")}
            />
          </Reveal>

          <Reveal as="section" className="mt-10">
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              <div>
                <FieldLabel htmlFor="careers-position" required>
                  {t("form.fields.position.label")}
                </FieldLabel>
                <select
                  id="careers-position"
                  name="position"
                  required
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                  className="w-full border-2 border-white/20 bg-white/5 p-3 text-white focus:border-white focus:outline-none transition-colors [&>option]:bg-black"
                >
                  <option value="" disabled>
                    {t("form.fields.position.placeholder")}
                  </option>
                  {POSITION_KEYS.map((key) => (
                    <option key={key} value={positions[key].title}>
                      {positions[key].title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <Input
                  id="careers-name"
                  name="name"
                  label={t("form.fields.name.label")}
                  placeholder={t("form.fields.name.placeholder")}
                  autoComplete="name"
                  required
                />
                <Input
                  id="careers-email"
                  name="email"
                  type="email"
                  label={t("form.fields.email.label")}
                  placeholder={t("form.fields.email.placeholder")}
                  autoComplete="email"
                  required
                />
                <Input
                  id="careers-phone"
                  name="phone"
                  type="tel"
                  label={t("form.fields.phone.label")}
                  placeholder={t("form.fields.phone.placeholder")}
                  autoComplete="tel"
                />
                <Input
                  id="careers-location"
                  name="location"
                  label={t("form.fields.location.label")}
                  placeholder={t("form.fields.location.placeholder")}
                />
              </div>

              <Input
                id="careers-portfolio"
                name="portfolio"
                type="url"
                label={t("form.fields.portfolio.label")}
                placeholder={t("form.fields.portfolio.placeholder")}
              />

              <Textarea
                id="careers-message"
                name="message"
                rows={5}
                label={t("form.fields.message.label")}
                placeholder={t("form.fields.message.placeholder")}
                required
              />

              <div>
                <FieldLabel htmlFor="careers-resume" required>
                  {t("form.fields.resume.label")}
                </FieldLabel>
                <label
                  htmlFor="careers-resume"
                  className="flex cursor-pointer items-center gap-3 border-2 border-dashed border-white/20 bg-white/5 p-4 text-sm text-neutral-400 transition-colors hover:border-white/40"
                >
                  <Upload className="h-4 w-4 shrink-0 text-white/60" />
                  <span>{t("form.fields.resume.hint")}</span>
                  <input
                    id="careers-resume"
                    name="resume"
                    type="file"
                    required
                    accept=".pdf,.doc,.docx,.rtf,.txt"
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <FieldLabel htmlFor="careers-documents">
                  {t("form.fields.documents.label")}
                </FieldLabel>
                <label
                  htmlFor="careers-documents"
                  className="flex cursor-pointer items-center gap-3 border-2 border-dashed border-white/20 bg-white/5 p-4 text-sm text-neutral-400 transition-colors hover:border-white/40"
                >
                  <Upload className="h-4 w-4 shrink-0 text-white/60" />
                  <span>{t("form.fields.documents.hint")}</span>
                  <input
                    id="careers-documents"
                    name="documents"
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.rtf,.txt,.png,.jpg,.jpeg,.webp,.zip"
                    className="sr-only"
                  />
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={status === "submitting"}
              >
                {status === "submitting" ? t("form.sending") : t("form.submit")}
              </Button>

              {status === "success" && (
                <p role="status" className="text-white/80">
                  {t("form.success")}
                </p>
              )}
              {status === "error" && (
                <p role="alert" className="text-destructive">
                  {errorMessage || t("form.error")}
                </p>
              )}
            </form>
          </Reveal>
        </div>
      </div>

      <Footer />
    </main>
  );
}
