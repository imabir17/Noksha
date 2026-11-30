import type { Metadata } from "next";
import AboutView from "@/components/AboutView";

export const metadata: Metadata = {
  title: "Our Story, Mission & Vision | NOKSHA — Home Decor & Lifestyle",
  description:
    "Discover Noksha: a contemporary home decor and lifestyle brand bringing timeless Bangladeshi design, artisan heritage, and everyday warmth into modern living.",
};

export default function AboutPage() {
  return <AboutView />;
}
