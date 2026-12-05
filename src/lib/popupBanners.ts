export type BannerMode = "popup" | "lockout";

export type BannerAspectRatio =
  | "fullscreen"
  | "16:9"
  | "4:3"
  | "1:1"
  | "4:5"
  | "9:16"
  | "auto";

export type BannerMaxWidth = "sm" | "md" | "lg" | "xl";

export type BannerLayout =
  | "editorial_text"
  | "image_overlay"
  | "split_left"
  | "image_only";

export type BannerTheme = "dark_espresso" | "warm_paper";

export type BannerSkipMode =
  | "instant"
  | "after_delay"
  | "non_skippable_timed";

export type BannerFrequency =
  | "every_page"
  | "once_per_session"
  | "once_per_hours"
  | "once_ever";

export type BannerTargetScope = "all" | "home_only" | "custom_paths";

export interface PopupBanner {
  id: string;
  name: string;
  active: boolean;
  priority: number;
  mode: BannerMode;

  // Presentation & Aspect Ratio
  aspectRatio: BannerAspectRatio;
  maxWidth: BannerMaxWidth;
  layout: BannerLayout;
  theme: BannerTheme;
  showBrandLogo: boolean;

  // Media
  imageUrl: string;
  mobileImageUrl: string;
  overlayOpacity: number; // 0..90

  // Copy & Interactive Actions
  eyebrow: string;
  bengaliLine: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  showEmailCapture: boolean;
  emailPlaceholder: string;
  showWhatsAppLink: boolean;

  // Timing & Dismissibility
  showAfterSeconds: number; // delay after visitor lands (0 = instant)
  autoCloseSeconds: number; // 0 = stays open until closed; >0 = auto-closes after N sec
  showCountdownBar: boolean;
  skipMode: BannerSkipMode; // ignored when mode === 'lockout' (lockout is never skippable)
  skipAfterSeconds: number; // used when skipMode === 'after_delay'
  closeOnBackdrop: boolean;
  frequency: BannerFrequency;
  cooldownHours: number;

  // Targeting & Schedule
  targetScope: BannerTargetScope;
  customPaths: string;
  startAt: string;
  endAt: string;
  updatedAt?: string;
}

export const POPUP_BANNERS_CONTENT_KEY = "popup_banners_json";

export const ASPECT_RATIO_OPTIONS: { id: BannerAspectRatio; label: string }[] = [
  { id: "fullscreen", label: "Fullscreen (100% Viewport)" },
  { id: "16:9", label: "16:9 Wide Landscape" },
  { id: "4:3", label: "4:3 Classic Landscape" },
  { id: "1:1", label: "1:1 Square" },
  { id: "4:5", label: "4:5 Editorial Portrait" },
  { id: "9:16", label: "9:16 Vertical Story" },
  { id: "auto", label: "Auto (Fit Content)" },
];

function makeId(): string {
  return `bnr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function makeOpeningSoonLockoutPreset(): PopupBanner {
  return {
    id: makeId(),
    name: "Opening Soon — Store Lockout",
    active: true,
    priority: 100,
    mode: "lockout",
    aspectRatio: "fullscreen",
    maxWidth: "lg",
    layout: "editorial_text",
    theme: "dark_espresso",
    showBrandLogo: true,
    imageUrl: "/images/hero-courtyard.png",
    mobileImageUrl: "",
    overlayOpacity: 68,
    eyebrow: "Opening Soon",
    bengaliLine: "নকশা — শীঘ্রই আসছে",
    headline: "Something thoughtful is taking shape.",
    body: "We are preparing our upcoming online collection of home decor and everyday lifestyle pieces. Leave your email below and we will notify you as soon as we launch.",
    ctaLabel: "",
    ctaUrl: "",
    showEmailCapture: true,
    emailPlaceholder: "Enter your email for launch access",
    showWhatsAppLink: true,
    showAfterSeconds: 0,
    autoCloseSeconds: 0,
    showCountdownBar: false,
    skipMode: "instant",
    skipAfterSeconds: 0,
    closeOnBackdrop: false,
    frequency: "every_page",
    cooldownHours: 24,
    targetScope: "all",
    customPaths: "",
    startAt: "",
    endAt: "",
    updatedAt: new Date().toISOString(),
  };
}

export function makeDropAnnouncementPreset(): PopupBanner {
  return {
    id: makeId(),
    name: "New Drop Announcement",
    active: false,
    priority: 50,
    mode: "popup",
    aspectRatio: "4:5",
    maxWidth: "md",
    layout: "image_overlay",
    theme: "dark_espresso",
    showBrandLogo: false,
    imageUrl: "/images/hero-courtyard.png",
    mobileImageUrl: "",
    overlayOpacity: 55,
    eyebrow: "Limited Release",
    bengaliLine: "নতুন সম্ভার",
    headline: "New Drop Now Live",
    body: "Explore one-of-one collector works and contemporary home pieces crafted in Bangladesh.",
    ctaLabel: "Explore the Drop",
    ctaUrl: "/drops",
    showEmailCapture: false,
    emailPlaceholder: "Your email address",
    showWhatsAppLink: false,
    showAfterSeconds: 3,
    autoCloseSeconds: 15,
    showCountdownBar: true,
    skipMode: "after_delay",
    skipAfterSeconds: 3,
    closeOnBackdrop: true,
    frequency: "once_per_session",
    cooldownHours: 24,
    targetScope: "all",
    customPaths: "",
    startAt: "",
    endAt: "",
    updatedAt: new Date().toISOString(),
  };
}

export function makePosterPopupPreset(): PopupBanner {
  return {
    id: makeId(),
    name: "Visual Poster Banner",
    active: false,
    priority: 40,
    mode: "popup",
    aspectRatio: "1:1",
    maxWidth: "md",
    layout: "image_only",
    theme: "warm_paper",
    showBrandLogo: false,
    imageUrl: "/images/hero-courtyard.png",
    mobileImageUrl: "",
    overlayOpacity: 0,
    eyebrow: "",
    bengaliLine: "",
    headline: "Special Announcement",
    body: "",
    ctaLabel: "",
    ctaUrl: "/shop",
    showEmailCapture: false,
    emailPlaceholder: "Your email address",
    showWhatsAppLink: false,
    showAfterSeconds: 2,
    autoCloseSeconds: 12,
    showCountdownBar: true,
    skipMode: "instant",
    skipAfterSeconds: 0,
    closeOnBackdrop: true,
    frequency: "once_per_hours",
    cooldownHours: 24,
    targetScope: "home_only",
    customPaths: "",
    startAt: "",
    endAt: "",
    updatedAt: new Date().toISOString(),
  };
}

export function parsePopupBanners(raw: string | undefined | null): PopupBanner[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.banners) ? parsed.banners : [];
    return arr
      .filter((b: unknown) => b && typeof b === "object")
      .map((b: Partial<PopupBanner>, i: number): PopupBanner => ({
        id: b.id || `bnr_${i}`,
        name: b.name || "Untitled Banner",
        active: Boolean(b.active),
        priority: Number(b.priority ?? 50),
        mode: b.mode === "lockout" ? "lockout" : "popup",
        aspectRatio: b.aspectRatio || "16:9",
        maxWidth: b.maxWidth || "md",
        layout: b.layout || "editorial_text",
        theme: b.theme || "dark_espresso",
        showBrandLogo: b.showBrandLogo ?? true,
        imageUrl: b.imageUrl || "",
        mobileImageUrl: b.mobileImageUrl || "",
        overlayOpacity: Math.min(95, Math.max(0, Number(b.overlayOpacity ?? 55))),
        eyebrow: b.eyebrow ?? "",
        bengaliLine: b.bengaliLine ?? "",
        headline: b.headline ?? "",
        body:
          b.body ===
          "Our Dhaka studio is preparing the next chapter of Noksha. Leave your email below and we will write to you the moment our doors open."
            ? "We are preparing our upcoming online collection of home decor and everyday lifestyle pieces. Leave your email below and we will notify you as soon as we launch."
            : b.body ?? "",
        ctaLabel: b.ctaLabel ?? "",
        ctaUrl: b.ctaUrl ?? "",
        showEmailCapture: Boolean(b.showEmailCapture),
        emailPlaceholder: b.emailPlaceholder || "Enter your email address",
        showWhatsAppLink: Boolean(b.showWhatsAppLink),
        showAfterSeconds: Math.max(0, Number(b.showAfterSeconds ?? 0)),
        autoCloseSeconds: Math.max(0, Number(b.autoCloseSeconds ?? 0)),
        showCountdownBar: Boolean(b.showCountdownBar),
        skipMode: b.skipMode || "instant",
        skipAfterSeconds: Math.max(0, Number(b.skipAfterSeconds ?? 0)),
        closeOnBackdrop: b.closeOnBackdrop ?? true,
        frequency: b.frequency || "once_per_session",
        cooldownHours: Math.max(1, Number(b.cooldownHours ?? 24)),
        targetScope: b.targetScope || "all",
        customPaths: b.customPaths || "",
        startAt: b.startAt || "",
        endAt: b.endAt || "",
        updatedAt: b.updatedAt,
      }));
  } catch {
    return [];
  }
}

export function serializePopupBanners(banners: PopupBanner[]): string {
  return JSON.stringify({ v: 1, banners });
}

export function isBannerScheduledNow(banner: PopupBanner, nowMs = Date.now()): boolean {
  if (banner.startAt) {
    const startMs = new Date(banner.startAt).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (banner.endAt) {
    const endMs = new Date(banner.endAt).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function doesBannerMatchPath(banner: PopupBanner, pathname: string): boolean {
  if (!pathname || pathname.startsWith("/admin")) return false;
  if (banner.targetScope === "all") return true;
  if (banner.targetScope === "home_only") return pathname === "/";
  if (banner.targetScope === "custom_paths") {
    const prefixes = banner.customPaths
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (prefixes.length === 0) return true;
    return prefixes.some((p) =>
      p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`)
    );
  }
  return true;
}

export function getActiveLockoutBanner(
  banners: PopupBanner[],
  pathname: string,
  nowMs = Date.now()
): PopupBanner | null {
  const candidates = banners
    .filter(
      (b) =>
        b.active &&
        b.mode === "lockout" &&
        isBannerScheduledNow(b, nowMs) &&
        doesBannerMatchPath(b, pathname)
    )
    .sort((a, b) => b.priority - a.priority);
  return candidates[0] || null;
}
