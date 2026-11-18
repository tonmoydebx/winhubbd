import { SITE_NAME, SITE_TAGLINE, SUPPORT_EMAIL } from "@/lib/constants";
import { siteUrl } from "@/lib/utils";

export function OrganizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    description: SITE_TAGLINE,
    url: siteUrl("/"),
    logo: siteUrl("/images/efootball-coins.svg"),
    areaServed: {
      "@type": "Country",
      name: "Bangladesh",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: SUPPORT_EMAIL,
      availableLanguage: ["English", "Bengali"],
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
