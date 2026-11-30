import type { Metadata } from "next";
import ShopPageView from "@/components/ShopPageView";
import { ensureFreshDb, getAllCategories, getAllProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Home Decor & Lifestyle | NOKSHA — নকশা",
  description:
    "Explore Noksha's home decor and everyday lifestyle pieces — sculptural lighting, artisanal textiles, and solid hardwood keepsakes alongside one-of-one Exclusive Drops.",
};

export default async function ShopPage() {
  await ensureFreshDb(false);
  const products = getAllProducts(false);
  const categories = getAllCategories(false);

  return <ShopPageView initialProducts={products} initialCategories={categories} />;
}
