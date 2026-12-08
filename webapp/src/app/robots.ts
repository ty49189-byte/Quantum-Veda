import { MetadataRoute } from "next";

const BASE_URL = "https://quantumveda.in";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard/",
          "/qv-ops-portal-782x/",
          "/qv-adm-S1Lb75OQRtC4FH8nlg5AUfS/",
          "/_next/",
          "/admin/",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard/",
          "/qv-ops-portal-782x/",
          "/qv-adm-S1Lb75OQRtC4FH8nlg5AUfS/",
        ],
      },
      {
        userAgent: "GPTBot",
        allow: ["/", "/about", "/projects", "/events", "/mission-vikram", "/media"],
        disallow: [
          "/api/",
          "/dashboard/",
          "/qv-ops-portal-782x/",
          "/qv-adm-S1Lb75OQRtC4FH8nlg5AUfS/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
