/**
 * Single source of truth for the public contact details.
 *
 * `phoneDisplay` / `phoneAltDisplay` are what visitors read;
 * `phoneTel` / `phoneAltTel` are the dialable `tel:` values;
 * each pair keeps one read-only source for a visitor-facing and a dialable
 * form of the same number.
 */
export const contactDetails = {
  email: "groovestreetsoftware@gmail.com",
  phoneDisplay: "+256 786 177 280",
  phoneTel: "+256786177280",
  whatsapp: "256774778164",
  phoneAltDisplay: "+256 774 778 164",
  phoneAltTel: "+256774778164",
  location: "Kampala, Uganda",
  hours: "Mon–Fri, 9:00–18:00 (EAT)",
} as const;

export const whatsappUrl = `https://wa.me/${contactDetails.whatsapp}`;
export const mailtoUrl = `mailto:${contactDetails.email}`;
export const telUrl = `tel:${contactDetails.phoneTel}`;
export const telAltUrl = `tel:${contactDetails.phoneAltTel}`;
export const githubUrl = "https://github.com/GrooveStreet-Software";
