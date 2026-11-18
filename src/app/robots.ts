import type { MetadataRoute } from "next";
import { ADMIN_BASE } from "@/lib/admin/paths";
import { siteUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [ADMIN_BASE, "/api/", "/account", "/checkout", "/cart", "/login", "/register"],
    },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
