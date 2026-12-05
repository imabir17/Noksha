"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Lock, MessageCircle, X } from "lucide-react";
import {
  BannerAspectRatio,
  BannerMaxWidth,
  doesBannerMatchPath,
  isBannerScheduledNow,
  PopupBanner,
} from "@/lib/popupBanners";

function aspectClass(ratio: BannerAspectRatio): string {
  switch (ratio) {
    case "16:9":
      return "aspect-video";
    case "4:3":
      return "aspect-[4/3]";
    case "1:1":
      return "aspect-square";
    case "4:5":
      return "aspect-[4/5] max-h-[84dvh]";
    case "9:16":
      return "aspect-[9/16] max-h-[86dvh]";
    case "fullscreen":
      return "w-screen h-[100dvh] max-w-none rounded-none";
    case "auto":
    default:
      return "";
  }
}

function maxWidthClass(mw: BannerMaxWidth, ratio: BannerAspectRatio): string {
  if (ratio === "fullscreen") return "w-screen max-w-none";
  if (ratio === "9:16") return "w-full max-w-[400px]";
  if (ratio === "4:5") return "w-full max-w-[480px]";
  switch (mw) {
    case "sm":
      return "w-full max-w-[420px]";
    case "lg":
      return "w-full max-w-[760px]";
    case "xl":
      return "w-full max-w-[960px]";
    case "md":
    default:
      return "w-full max-w-[560px]";
  }
}

function toWaUrl(rawNumber: string, headline: string): string {
  const digits = (rawNumber || "8801973673217").replace(/\D/g, "");
  const norm = digits.startsWith("880")
    ? digits
    : digits.startsWith("0")
    ? `88${digits}`
    : `880${digits}`;
  const msg = `আসসালামু আলাইকুম Noksha! I visited your website${headline ? ` (${headline})` : ""} and would love to stay updated.`;
  return `https://wa.me/${norm}?text=${encodeURIComponent(msg)}`;
}

export function BannerSurface({
  banner,
  siteContent,
  isPreview = false,
  canClose = true,
  skipRemainingSec = 0,
  autoCloseRemainingSec = null,
  autoCloseTotalSec = 0,
  onClose,
}: {
  banner: PopupBanner;
  siteContent: Record<string, string>;
  isPreview?: boolean;
  canClose?: boolean;
  skipRemainingSec?: number;
  autoCloseRemainingSec?: number | null;
  autoCloseTotalSec?: number;
  onClose?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isLockout = banner.mode === "lockout";
  const isFullscreen = banner.aspectRatio === "fullscreen";
  const isDark = banner.theme === "dark_espresso";

  const logoSrc = isDark
    ? siteContent.brand_logo_light || "/brand/noksha-logo-light.png"
    : siteContent.brand_logo_dark || "/brand/noksha-logo.png";

  const submitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isPreview) {
      if (isPreview && email.trim()) setSubmitted(true);
      return;
    }
    setSubmitting(true);
    try {
      await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "subscribe_newsletter",
          email: email.trim(),
        }),
      });
      setSubmitted(true);
    } catch {
      // ignore
    } finally {
      setSubmitting(false);
    }
  };

  // Top-right dismiss / countdown control (NEVER rendered for Lockout!)
  const dismissControl = !isLockout && (
    <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
      {banner.skipMode === "non_skippable_timed" ? (
        autoCloseRemainingSec !== null && (
          <span className="font-num px-3 py-1.5 rounded-full bg-espresso/80 text-paper backdrop-blur-sm border border-paper/15 text-xs tracking-wider uppercase select-none">
            Closes in {Math.max(1, autoCloseRemainingSec)}s
          </span>
        )
      ) : !canClose && skipRemainingSec > 0 ? (
        <span className="font-num px-3 py-1.5 rounded-full bg-espresso/80 text-paper backdrop-blur-sm border border-paper/15 text-xs tracking-wider uppercase select-none">
          Skip in {skipRemainingSec}s
        </span>
      ) : (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close banner"
          className="press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-espresso/80 hover:bg-espresso text-paper backdrop-blur-sm border border-paper/20 text-xs tracking-wider uppercase cursor-pointer"
        >
          <span>{banner.skipMode === "after_delay" ? "Skip" : "Close"}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  // Optional auto-close progress bar
  const progressPct =
    autoCloseTotalSec > 0 && autoCloseRemainingSec !== null
      ? Math.max(0, Math.min(100, (autoCloseRemainingSec / autoCloseTotalSec) * 100))
      : null;

  const progressBar =
    banner.showCountdownBar && progressPct !== null && !isLockout ? (
      <div className="absolute bottom-0 inset-x-0 h-1 bg-black/20 z-20 overflow-hidden">
        <div
          className="h-full bg-gold transition-[width] duration-1000 ease-linear"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    ) : null;

  // Inner Typography + Actions Content
  const textContent = (
    <div
      className={`relative z-10 flex flex-col items-center justify-center text-center px-6 py-10 sm:px-12 sm:py-14 ${
        isFullscreen ? "max-w-2xl mx-auto min-h-full" : "h-full"
      }`}
    >
      {banner.showBrandLogo && (
        <img
          src={logoSrc}
          alt="NOKSHA"
          className="h-12 sm:h-16 w-auto object-contain mb-7"
        />
      )}

      {banner.eyebrow && (
        <p className={`eyebrow ${isDark || banner.layout === "image_overlay" ? "text-gold-soft" : "text-gold"}`}>
          {banner.eyebrow}
        </p>
      )}

      {banner.headline && (
        <h2
          className={`font-display mt-4 font-light leading-[1.08] ${
            isFullscreen ? "text-4xl sm:text-6xl" : "text-3xl sm:text-5xl"
          }`}
        >
          {banner.headline}
        </h2>
      )}

      {banner.bengaliLine && (
        <p
          className={`font-bengali mt-3 text-base sm:text-lg font-light ${
            isDark || banner.layout === "image_overlay" ? "text-paper/75" : "text-ink-soft"
          }`}
        >
          {banner.bengaliLine}
        </p>
      )}

      {banner.body && (
        <p
          className={`mt-5 max-w-lg text-sm sm:text-[0.96rem] leading-[1.8] ${
            isDark || banner.layout === "image_overlay" ? "text-paper/80" : "text-ink-soft"
          }`}
        >
          {banner.body}
        </p>
      )}

      {/* Email Capture for Opening Soon / Drop Waitlist */}
      {banner.showEmailCapture && (
        <div className="mt-8 w-full max-w-md">
          {submitted ? (
            <p
              className={`py-3 px-4 border text-sm ${
                isDark || banner.layout === "image_overlay"
                  ? "border-gold-soft/40 bg-paper/10 text-paper"
                  : "border-gold/40 bg-cream text-ink"
              }`}
            >
              Thank you — we will notify you as soon as we open.
            </p>
          ) : (
            <form onSubmit={submitEmail} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={banner.emailPlaceholder || "Enter your email address"}
                className={`flex-1 px-4 py-3 text-sm border focus:outline-none ${
                  isDark || banner.layout === "image_overlay"
                    ? "bg-paper/10 border-paper/25 text-paper placeholder:text-paper/55 focus:border-gold-soft"
                    : "bg-paper border-ink/25 text-ink placeholder:text-ink-soft/70 focus:border-ink"
                }`}
              />
              <button
                type="submit"
                disabled={submitting}
                className={`press px-6 py-3 eyebrow !text-[0.68rem] cursor-pointer shrink-0 ${
                  isDark || banner.layout === "image_overlay"
                    ? "bg-paper text-espresso hover:bg-cream"
                    : "bg-ink text-paper hover:bg-espresso"
                }`}
              >
                {submitting ? "Saving…" : "Notify Me"}
              </button>
            </form>
          )}
        </div>
      )}

      {/* CTA Button & Optional WhatsApp Inquiry */}
      {(banner.ctaLabel || banner.showWhatsAppLink) && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {banner.ctaLabel && banner.ctaUrl && !isLockout && (
            <Link
              href={isPreview ? "#" : banner.ctaUrl}
              onClick={() => {
                if (!isPreview && onClose) onClose();
              }}
              className={`press px-7 py-3.5 eyebrow !text-[0.68rem] ${
                isDark || banner.layout === "image_overlay"
                  ? "bg-paper text-espresso hover:bg-cream"
                  : "btn-solid"
              }`}
            >
              {banner.ctaLabel}
            </Link>
          )}

          {banner.showWhatsAppLink && (
            <a
              href={isPreview ? "#preview-wa" : toWaUrl(siteContent.whatsapp_number, banner.headline)}
              target={isPreview ? undefined : "_blank"}
              rel="noopener noreferrer"
              onClick={(e) => {
                if (isPreview) e.preventDefault();
              }}
              className={`press inline-flex items-center gap-2 px-5 py-3 border eyebrow !text-[0.65rem] ${
                isDark || banner.layout === "image_overlay"
                  ? "border-paper/25 text-paper/90 hover:border-paper"
                  : "border-ink/25 text-ink hover:border-ink"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Atelier</span>
            </a>
          )}
        </div>
      )}

      {isLockout && (
        <p
          className={`mt-10 inline-flex items-center gap-1.5 eyebrow !text-[0.58rem] ${
            isDark || banner.layout === "image_overlay" ? "text-paper/45" : "text-ink-soft/65"
          }`}
        >
          <Lock className="w-3 h-3" />
          <span>Private Studio Preview · Noksha Dhaka</span>
        </p>
      )}
    </div>
  );

  const surfaceThemeCls = isDark ? "bg-espresso text-paper" : "bg-paper text-ink kantha-bg";
  const ratioCls = isPreview
    ? banner.aspectRatio === "fullscreen"
      ? "aspect-[16/10] w-full rounded-lg"
      : `${aspectClass(banner.aspectRatio)} w-full rounded-lg`
    : `${maxWidthClass(banner.maxWidth, banner.aspectRatio)} ${aspectClass(banner.aspectRatio)}`;

  // 1. IMAGE ONLY LAYOUT
  if (banner.layout === "image_only") {
    const imgEl = (
      <picture className="block w-full h-full">
        {banner.mobileImageUrl && (
          <source media="(max-width: 639px)" srcSet={banner.mobileImageUrl} />
        )}
        <img
          src={banner.imageUrl || "/images/hero-courtyard.png"}
          alt={banner.headline || banner.name}
          className="w-full h-full object-cover block"
        />
      </picture>
    );

    return (
      <div
        className={`relative overflow-hidden shadow-2xl border border-paper/10 ${surfaceThemeCls} ${ratioCls}`}
      >
        {dismissControl}
        {banner.ctaUrl && !isLockout && !isPreview ? (
          <Link href={banner.ctaUrl} onClick={onClose} className="block w-full h-full">
            {imgEl}
          </Link>
        ) : (
          imgEl
        )}
        {progressBar}
      </div>
    );
  }

  // 2. SPLIT LEFT IMAGE + RIGHT CONTENT
  if (banner.layout === "split_left") {
    return (
      <div
        className={`relative overflow-hidden shadow-2xl border border-ink/15 grid grid-cols-1 md:grid-cols-12 ${surfaceThemeCls} ${ratioCls}`}
      >
        {dismissControl}
        <div className="md:col-span-5 relative min-h-[220px] md:min-h-full bg-espresso">
          <img
            src={banner.imageUrl || "/images/hero-courtyard.png"}
            alt={banner.headline || banner.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 flex items-center justify-center">{textContent}</div>
        {progressBar}
      </div>
    );
  }

  // 3. IMAGE OVERLAY LAYOUT
  if (banner.layout === "image_overlay" && banner.imageUrl) {
    return (
      <div
        className={`relative overflow-hidden shadow-2xl bg-espresso text-paper flex items-center justify-center ${ratioCls}`}
      >
        {dismissControl}
        <picture className="absolute inset-0 w-full h-full">
          {banner.mobileImageUrl && (
            <source media="(max-width: 639px)" srcSet={banner.mobileImageUrl} />
          )}
          <img
            src={banner.imageUrl}
            alt={banner.headline || banner.name}
            className="w-full h-full object-cover"
          />
        </picture>
        <div
          className="absolute inset-0 bg-espresso"
          style={{ opacity: (banner.overlayOpacity ?? 55) / 100 }}
        />
        {textContent}
        {progressBar}
      </div>
    );
  }

  // 4. EDITORIAL TEXT / HERITAGE CARD LAYOUT
  return (
    <div
      className={`relative overflow-hidden shadow-2xl border ${
        isDark ? "border-paper/15" : "border-ink/15"
      } flex items-center justify-center ${surfaceThemeCls} ${ratioCls}`}
    >
      {dismissControl}
      {textContent}
      {progressBar}
    </div>
  );
}

function hasSeenBannerRecently(banner: PopupBanner): boolean {
  if (banner.mode === "lockout" || banner.frequency === "every_page") return false;
  const key = `noksha_bnr_seen_${banner.id}`;
  try {
    if (banner.frequency === "once_per_session") {
      return sessionStorage.getItem(key) === "1";
    }
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    if (banner.frequency === "once_ever") return true;
    if (banner.frequency === "once_per_hours") {
      const seenAt = Number(raw);
      if (Number.isNaN(seenAt)) return false;
      return Date.now() - seenAt < banner.cooldownHours * 3_600_000;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

function markBannerSeen(banner: PopupBanner) {
  if (banner.mode === "lockout" || banner.frequency === "every_page") return;
  const key = `noksha_bnr_seen_${banner.id}`;
  try {
    if (banner.frequency === "once_per_session") {
      sessionStorage.setItem(key, "1");
    } else {
      localStorage.setItem(key, String(Date.now()));
    }
  } catch {
    // ignore
  }
}

export default function PopupBannerHost({
  banners,
  pathname,
  siteContent,
}: {
  banners: PopupBanner[];
  pathname: string;
  siteContent: Record<string, string>;
}) {
  const [visibleBanner, setVisibleBanner] = useState<PopupBanner | null>(null);
  const [skipRemainingSec, setSkipRemainingSec] = useState(0);
  const [autoCloseRemainingSec, setAutoCloseRemainingSec] = useState<number | null>(null);

  // Pick the highest-priority eligible banner for this route
  const candidate = useMemo(() => {
    const now = Date.now();
    const matching = banners.filter(
      (b) => b.active && isBannerScheduledNow(b, now) && doesBannerMatchPath(b, pathname)
    );
    // Lockout always wins over regular popups
    const lockouts = matching.filter((b) => b.mode === "lockout").sort((a, b) => b.priority - a.priority);
    if (lockouts.length > 0) return lockouts[0];

    const popups = matching
      .filter((b) => b.mode === "popup" && !hasSeenBannerRecently(b))
      .sort((a, b) => b.priority - a.priority);
    return popups[0] || null;
  }, [banners, pathname]);

  const dismiss = useCallback(() => {
    setVisibleBanner((curr) => {
      if (curr && curr.mode !== "lockout") {
        markBannerSeen(curr);
      }
      return null;
    });
  }, []);

  // Trigger delay timer (`showAfterSeconds`)
  useEffect(() => {
    if (!candidate) {
      setVisibleBanner(null);
      return;
    }

    // Lockout banners open immediately (0ms delay)
    const delaySec = candidate.mode === "lockout" ? 0 : Math.max(0, candidate.showAfterSeconds || 0);

    const openNow = () => {
      setVisibleBanner(candidate);
      if (candidate.mode !== "lockout") {
        markBannerSeen(candidate);
      }
      if (candidate.mode !== "lockout" && candidate.skipMode === "after_delay") {
        setSkipRemainingSec(Math.max(1, candidate.skipAfterSeconds || 3));
      } else {
        setSkipRemainingSec(0);
      }

      if (candidate.mode !== "lockout") {
        const autoSec =
          candidate.skipMode === "non_skippable_timed"
            ? Math.max(2, candidate.autoCloseSeconds || 8)
            : candidate.autoCloseSeconds > 0
            ? candidate.autoCloseSeconds
            : 0;
        setAutoCloseRemainingSec(autoSec > 0 ? autoSec : null);
      } else {
        setAutoCloseRemainingSec(null);
      }
    };

    if (delaySec === 0) {
      openNow();
      return;
    }

    setVisibleBanner(null);
    const timer = setTimeout(openNow, delaySec * 1000);
    return () => clearTimeout(timer);
  }, [candidate]);

  // Countdown tick for `skipAfterSeconds` and `autoCloseSeconds`
  useEffect(() => {
    if (!visibleBanner || visibleBanner.mode === "lockout") return;
    if (skipRemainingSec <= 0 && autoCloseRemainingSec === null) return;

    const interval = setInterval(() => {
      setSkipRemainingSec((s) => (s > 0 ? s - 1 : 0));
      setAutoCloseRemainingSec((a) => {
        if (a === null) return null;
        if (a <= 1) {
          setVisibleBanner(null);
          return null;
        }
        return a - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [visibleBanner, skipRemainingSec, autoCloseRemainingSec]);

  // Lock body scroll & handle Escape key (ONLY when skippable & unlocked!)
  const canClose =
    Boolean(visibleBanner) &&
    visibleBanner?.mode !== "lockout" &&
    visibleBanner?.skipMode !== "non_skippable_timed" &&
    skipRemainingSec <= 0;

  useEffect(() => {
    if (!visibleBanner) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && canClose) {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visibleBanner, canClose, dismiss]);

  if (!visibleBanner) return null;

  const isLockout = visibleBanner.mode === "lockout";
  const isFullscreen = visibleBanner.aspectRatio === "fullscreen";
  const totalAutoSec =
    visibleBanner.skipMode === "non_skippable_timed"
      ? Math.max(2, visibleBanner.autoCloseSeconds || 8)
      : visibleBanner.autoCloseSeconds;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={visibleBanner.headline || visibleBanner.name}
      className={`fixed inset-0 z-[100] flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-4 sm:p-6"
      }`}
    >
      {/* Backdrop */}
      <div
        onClick={() => {
          if (!isLockout && canClose && visibleBanner.closeOnBackdrop) {
            dismiss();
          }
        }}
        className={`fixed inset-0 ${
          isLockout ? "bg-espresso" : "bg-ink/65 backdrop-blur-[3px]"
        }`}
        aria-hidden="true"
      />

      {/* Surface */}
      <div className={`relative z-10 ${isFullscreen ? "w-screen h-[100dvh]" : "flex justify-center w-full"}`}>
        <BannerSurface
          banner={visibleBanner}
          siteContent={siteContent}
          canClose={canClose}
          skipRemainingSec={skipRemainingSec}
          autoCloseRemainingSec={autoCloseRemainingSec}
          autoCloseTotalSec={totalAutoSec}
          onClose={dismiss}
        />
      </div>
    </div>
  );
}
