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

export interface LaunchMilestone {
  batch: string;
  bengaliLabel: string;
  title: string;
  timing: string;
  state: "live" | "waitlist" | "bespoke";
  summary: string;
  highlights: string[];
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

export const LAUNCH_ROADMAP: LaunchMilestone[] = [
  {
    batch: "Batch 01 • Live Now",
    bengaliLabel: "প্রথম সম্ভার",
    title: "Inaugural Founding Collection",
    timing: "Available for Immediate Dhaka & Nationwide Dispatch",
    state: "live",
    summary:
      "Our debut release of woven light shades, hand-stitched Nakshi Kanthas, and inlaid teak jewellery chests—ready to ship in complimentary muslin wrapping.",
    highlights: ["6 Core Signatures Ready to Ship", "10% Privilege via Code SHUVO10", "Numbered Certificate of Authenticity"],
  },
  {
    batch: "Batch 02 • Waitlist Open",
    bengaliLabel: "দ্বিতীয় সম্ভার",
    title: "Festival & Bridal Reserve Drop",
    timing: "Pre-Reserve Open • Shipping in 3 Weeks",
    state: "waitlist",
    summary:
      "Limited collector pieces currently being prepared for our next release: tiered cane chandeliers, tussar bridal kanthas, and turned kadam sindoor trios.",
    highlights: ["Priority Allocation for Waitlist Collectors", "Zero Advance Payment Required to Reserve", "48-Hour Early Preview Link"],
  },
  {
    batch: "Atelier Bespoke",
    bengaliLabel: "বিশেষ ফরমায়েশ",
    title: "Custom Interior & Bridal Commissions",
    timing: "Online & WhatsApp Consultations",
    state: "bespoke",
    summary:
      "Collaborate with Noksha curators for custom dining-room light installations, monogrammed heirloom wedding kanthas, or bespoke engraved family jewelry chests.",
    highlights: ["Custom Dimensions & Motifs", "Direct Guild Collaboration", "White-Glove Dhaka Installation"],
  },
];

export function formatBDT(amount: number): string {
  return `৳ ${amount.toLocaleString("en-IN")}`;
}
