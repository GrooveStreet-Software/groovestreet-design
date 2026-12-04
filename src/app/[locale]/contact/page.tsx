import { redirect } from "next/navigation";
import { localizedPath } from "@/lib/siteUrl";

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`${localizedPath(locale)}#contact`);
}
