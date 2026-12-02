import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/*/admin", "/*/account", "/*/checkout", "/*/cart", "/*/auth", "/*/order", "/*/newsletter", "/api"] }],
    sitemap: `${brand.url}/sitemap.xml`,
  };
}
