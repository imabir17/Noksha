export type PillarId = "light-shades" | "nakshi-kantha" | "jewelry-boxes" | (string & {});

export const NOKSHA_PALETTE = {
  gold: "#B08A4F",
} as const;

export type ProductStatus = "ready" | "limited" | "waitlist" | "sold" | "hidden";

export interface ColorSwatch {
  name: string;
  hex: string;
}

export type DropStatus = "upcoming" | "prebooking" | "live" | "archived";

export interface NokshaProduct {
  id: string;
  name: string;
  bengaliName: string;
  category: PillarId;
  priceBDT: number;
  originalPriceBDT?: number;
  status: ProductStatus;
  statusLabel: string;
  region: string;
  artisanHours: number;
  artisanHoursLabel: string;
  materials: string;
  dimensions: string;
  story: string;
  care: string;
  image: string;
  accentColor: string;
  colors: ColorSwatch[];
  stockQty?: number;
  collectionId?: string;
  collectionName?: string;
  dropNumber?: string;
  dropStatus?: DropStatus;
  acquiredBy?: string;
}

export interface FoundingPillar {
  id: PillarId;
  title: string;
  bengaliTitle: string;
  subtitle: string;
  origin: string;
  craftMetric: string;
  description: string;
  priceRange: string;
  accentHex: string;
  bgTintHex: string;
  borderHex: string;
  heroImage: string;
  highlightTag: string;
}

export interface ArtisanGuild {
  id: string;
  pillarId: PillarId;
  region: string;
  bengaliRegion: string;
  guildName: string;
  craftForm: string;
  leadArtisanNote: string;
  tools: string[];
  processSteps: string[];
  pledge: string;
  accentHex: string;
}

export const PROMO_CODES: Record<string, { discountRate: number; label: string }> = {};

export const BANGLADESH_DISTRICTS = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
];

export const FOUNDING_PILLARS: FoundingPillar[] = [];

export const NOKSHA_PRODUCTS: NokshaProduct[] = [];

export const ARTISAN_GUILDS: ArtisanGuild[] = [];

export function formatBDT(amount: number): string {
  return `৳ ${amount.toLocaleString("en-IN")}`;
}
