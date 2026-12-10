/**
 * Site Configuration
 * 
 * This file contains all the site-level configuration.
 * Update these values to personalize your portfolio website.
 */

export const siteConfig = {
  // Site metadata (used in <head> and SEO)
  metadata: {
    title: "Abhinav Aditya - Data & AI Engineer",
    description:
      "Data & AI Engineer building AI systems at scale - LLM pipelines, MLOps, and full-stack ML.",
    author: "Abhinav Aditya",
    siteUrl: "https://1abhinavaditya.vercel.app",
    locale: "en_US",
    twitterHandle: "@abhinaveeb",
  },

  // Google Analytics (optional - leave empty string to disable)
  googleAnalyticsId: "", // e.g., "G-XXXXXXXXXX"

  // Favicon and icons
  icons: {
    favicon: "/favicon.ico",
  },
};

export type SiteConfig = typeof siteConfig;
