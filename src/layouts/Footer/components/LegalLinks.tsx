"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { legalLinks } from "../constants";

export function LegalLinks() {
  const t = useTranslations("footer.legal");

  return (
    <div className="flex gap-6">
      {legalLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="text-neutral-400 hover:text-white transition-colors text-sm"
        >
          {t(link.key)}
        </Link>
      ))}
    </div>
  );
}
