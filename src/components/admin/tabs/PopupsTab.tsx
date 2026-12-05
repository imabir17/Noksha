"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Edit3,
  Eye,
  Lock,
  Megaphone,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from "lucide-react";
import { BannerSurface } from "@/components/PopupBannerOverlay";
import {
  ASPECT_RATIO_OPTIONS,
  BannerAspectRatio,
  BannerFrequency,
  BannerLayout,
  BannerMaxWidth,
  BannerMode,
  BannerSkipMode,
  BannerTargetScope,
  BannerTheme,
  getActiveLockoutBanner,
  makeDropAnnouncementPreset,
  makeOpeningSoonLockoutPreset,
  makePosterPopupPreset,
  parsePopupBanners,
  POPUP_BANNERS_CONTENT_KEY,
  PopupBanner,
  serializePopupBanners,
} from "@/lib/popupBanners";
import { useAdmin } from "../hooks/useAdminData";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Field,
  IconButton,
  Input,
  PageHeader,
  SegmentedControl,
  Select,
  Textarea,
} from "../ui";

export default function PopupsTab() {
  const { data, postAction, notify, triggerNewCounter } = useAdmin();

  const banners = useMemo(
    () => parsePopupBanners(data.siteContent?.[POPUP_BANNERS_CONTENT_KEY]),
    [data.siteContent]
  );

  const activeLockout = useMemo(
    () => getActiveLockoutBanner(banners, "/"),
    [banners]
  );

  const [editing, setEditing] = useState<PopupBanner | null>(null);
  const [snapshot, setSnapshot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<"imageUrl" | "mobileImageUrl" | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PopupBanner | null>(null);
  const [deleting, setDeleting] = useState(false);

  const lastTriggerRef = useRef(triggerNewCounter);

  const openEditor = (banner: PopupBanner) => {
    setEditing(banner);
    setSnapshot(JSON.stringify(banner));
    setErrors({});
  };

  useEffect(() => {
    if (triggerNewCounter !== lastTriggerRef.current) {
      lastTriggerRef.current = triggerNewCounter;
      openEditor(makeDropAnnouncementPreset());
    }
  }, [triggerNewCounter]);

  const isDirty = useMemo(() => {
    if (!editing) return false;
    return JSON.stringify(editing) !== snapshot;
  }, [editing, snapshot]);

  const persistBanners = async (nextList: PopupBanner[], successMsg: string) => {
    const serialized = serializePopupBanners(nextList);
    return postAction(
      {
        action: "save_content",
        content: { [POPUP_BANNERS_CONTENT_KEY]: serialized },
      },
      successMsg
    );
  };

  const quickActivateOpeningSoon = async () => {
    const existingOpening = banners.find(
      (b) => b.mode === "lockout" && b.name.toLowerCase().includes("opening soon")
    );
    if (existingOpening) {
      const next = banners.map((b) =>
        b.id === existingOpening.id ? { ...b, active: true, updatedAt: new Date().toISOString() } : b
      );
      await persistBanners(next, "Activated 'Opening Soon' store lockout");
      return;
    }
    const preset = makeOpeningSoonLockoutPreset();
    await persistBanners([preset, ...banners], "Created & activated 'Opening Soon' store lockout");
  };

  const turnOffAllLockouts = async () => {
    const next = banners.map((b) =>
      b.mode === "lockout" ? { ...b, active: false, updatedAt: new Date().toISOString() } : b
    );
    await persistBanners(next, "Store lockout turned off — storefront is now open");
  };

  const toggleBannerActive = async (target: PopupBanner) => {
    const next = banners.map((b) =>
      b.id === target.id ? { ...b, active: !b.active, updatedAt: new Date().toISOString() } : b
    );
    await persistBanners(
      next,
      `${target.name} ${!target.active ? "activated" : "paused"}`
    );
  };

  const uploadBannerImage = async (file: File, field: "imageUrl" | "mobileImageUrl") => {
    if (!file || !editing) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const out = await res.json();
      if (res.ok && out.url) {
        setEditing((prev) => (prev ? { ...prev, [field]: out.url } : prev));
        notify("Uploaded banner image");
      } else {
        notify(out.error || "Upload failed", { variant: "error" });
      }
    } catch {
      notify("Upload error", { variant: "error" });
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    if (!editing) return;
    const errs: Record<string, string> = {};
    if (!editing.name.trim()) {
      errs.name = "Internal banner name is required.";
    }
    if (
      (editing.layout === "image_only" ||
        editing.layout === "image_overlay" ||
        editing.layout === "split_left") &&
      !editing.imageUrl.trim()
    ) {
      errs.imageUrl = "An image is required for this layout.";
    }
    if (editing.layout !== "image_only" && !editing.headline.trim()) {
      errs.headline = "Headline is required unless using Image Poster Only.";
    }
    if (
      editing.mode === "popup" &&
      editing.skipMode === "non_skippable_timed" &&
      (!editing.autoCloseSeconds || editing.autoCloseSeconds < 2)
    ) {
      errs.autoCloseSeconds = "Non-skippable popups require a display duration of at least 2 seconds.";
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    const updatedItem: PopupBanner = {
      ...editing,
      updatedAt: new Date().toISOString(),
    };
    const exists = banners.some((b) => b.id === updatedItem.id);
    const next = exists
      ? banners.map((b) => (b.id === updatedItem.id ? updatedItem : b))
      : [updatedItem, ...banners];

    const ok = await persistBanners(next, `Saved "${updatedItem.name}"`);
    setSaving(false);
    if (ok) {
      setSnapshot(JSON.stringify(updatedItem));
      setEditing(null);
    }
  };

  const describeTiming = (b: PopupBanner): string => {
    if (b.mode === "lockout") {
      return "Instant · Non-skippable store gate (active until turned off)";
    }
    const parts: string[] = [];
    parts.push(b.showAfterSeconds > 0 ? `Shows after ${b.showAfterSeconds}s` : "Shows immediately");
    if (b.autoCloseSeconds > 0) {
      parts.push(`Displays for ${b.autoCloseSeconds}s`);
    } else {
      parts.push("Stays until closed");
    }
    if (b.skipMode === "instant") {
      parts.push("Skippable anytime");
    } else if (b.skipMode === "after_delay") {
      parts.push(`Skippable after ${b.skipAfterSeconds}s`);
    } else {
      parts.push("Non-skippable timed");
    }
    return parts.join(" · ");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Popups & Store Lockout"
        description="Configure timed promotional popups, aspect-ratio posters, skip countdowns, or a full non-skippable Store Lockout gate such as Opening Soon."
        actions={
          <Button
            variant="primary"
            leftIcon={<Plus className="w-4 h-4 text-a-accent" />}
            kbd="N"
            onClick={() => openEditor(makeDropAnnouncementPreset())}
          >
            New banner
          </Button>
        }
      />

      {/* Live Store Lockout Status Alert */}
      {activeLockout ? (
        <div className="p-4 sm:p-5 rounded-[14px] bg-a-danger-bg border border-a-danger/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-a-danger text-a-on-ink flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[14px] font-semibold text-a-text-1">
                  Store Lockout is LIVE — “{activeLockout.name}”
                </p>
                <Badge tone="danger">Locked</Badge>
              </div>
              <p className="text-[13px] text-a-text-2 mt-0.5">
                Visitors cannot skip this screen, browse products, or place orders until you turn it off. Your `/admin` console stays accessible.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => openEditor(activeLockout)}>
              Edit gate
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Unlock className="w-3.5 h-3.5" />}
              onClick={turnOffAllLockouts}
            >
              Turn off lockout
            </Button>
          </div>
        </div>
      ) : (
        <Card
          title="Quick-start templates"
          description="Launch an Opening Soon store gate in one click or customize a timed campaign popup."
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              leftIcon={<Lock className="w-4 h-4 text-a-danger" />}
              onClick={quickActivateOpeningSoon}
            >
              Activate “Opening Soon” Lockout now
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Edit3 className="w-4 h-4 text-a-accent" />}
              onClick={() => openEditor({ ...makeOpeningSoonLockoutPreset(), active: false })}
            >
              Customize Lockout draft first
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Sparkles className="w-4 h-4 text-a-accent" />}
              onClick={() => openEditor(makeDropAnnouncementPreset())}
            >
              Timed Drop Popup (4:5)
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Megaphone className="w-4 h-4 text-a-text-3" />}
              onClick={() => openEditor(makePosterPopupPreset())}
            >
              Square Poster Popup (1:1)
            </Button>
          </div>
        </Card>
      )}

      {/* Configured Banners List */}
      {banners.length === 0 ? (
        <Card padded={false}>
          <EmptyState
            icon={<Megaphone className="w-5 h-5" />}
            title="No popup or lockout banners configured"
            description="Use one of the templates above to activate an Opening Soon lockout gate or schedule a visitor popup."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {banners
            .slice()
            .sort((a, b) => Number(b.active) - Number(a.active) || b.priority - a.priority)
            .map((b) => (
              <Card key={b.id}>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[15px] font-semibold text-a-text-1 truncate">
                          {b.name}
                        </span>
                        {b.mode === "lockout" ? (
                          <Badge tone="danger" dot>
                            Store Lockout
                          </Badge>
                        ) : (
                          <Badge tone="info" dot>
                            Popup
                          </Badge>
                        )}
                        <Badge tone="neutral" className="font-num">
                          {b.aspectRatio}
                        </Badge>
                      </div>
                      <p className="text-[13px] text-a-text-2 mt-1 line-clamp-1">
                        {b.headline || "Image poster"}
                      </p>
                    </div>

                    {/* Active Switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={b.active}
                      aria-label={`Toggle ${b.name}`}
                      onClick={() => toggleBannerActive(b)}
                      className={`admin-press relative inline-flex h-6 w-10 shrink-0 rounded-full border border-transparent transition-colors cursor-pointer ${
                        b.active
                          ? b.mode === "lockout"
                            ? "bg-a-danger"
                            : "bg-a-ink-btn"
                          : "bg-a-border-strong"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-a-surface shadow transition-transform ${
                          b.active ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3 rounded-[8px] bg-a-subtle border border-a-border space-y-1 text-[12px]">
                    <p className="font-num text-a-text-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-a-text-3 shrink-0" />
                      <span>{describeTiming(b)}</span>
                    </p>
                    <p className="font-num text-a-text-3">
                      Target:{" "}
                      {b.targetScope === "all"
                        ? "All storefront pages"
                        : b.targetScope === "home_only"
                        ? "Homepage (/) only"
                        : b.customPaths || "Custom paths"}{" "}
                      · Priority {b.priority}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Badge tone={b.active ? "success" : "neutral"} dot>
                      {b.active ? "Active" : "Paused"}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                        onClick={() => openEditor(b)}
                      >
                        Configure
                      </Button>
                      <IconButton
                        aria-label={`Delete ${b.name}`}
                        tooltip="Delete banner"
                        variant="danger"
                        onClick={() => setDeleteTarget(b)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
        </div>
      )}

      {/* Full Configuration + Live Preview Drawer */}
      <Drawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        isDirty={isDirty}
        widthCls="sm:max-w-[680px]"
        title={editing ? `Configure · ${editing.name || "Banner"}` : "Configure banner"}
        subtitle="Changes apply immediately across the live storefront once saved."
        footer={
          <>
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
              {editing && (
                <>
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                    className="w-4 h-4 accent-[var(--a-ink-btn)]"
                  />
                  <span className="font-medium text-a-text-1">
                    {editing.mode === "lockout" ? "Enable Store Lockout now" : "Active on storefront"}
                  </span>
                </>
              )}
            </label>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button variant="primary" loading={saving} onClick={handleSave}>
                Save banner
              </Button>
            </div>
          </>
        }
      >
        {editing && (
          <div className="space-y-6">
            {/* Live Preview Box */}
            <section className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="uppercase tracking-[0.04em] font-semibold text-a-text-3 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-a-accent" /> Live preview ({editing.aspectRatio})
                </span>
                <span className="text-a-text-3">
                  {editing.mode === "lockout" ? "Non-skippable Lockout Gate" : "Popup Modal"}
                </span>
              </div>
              <div className="p-4 rounded-[12px] bg-a-subtle border border-a-border flex items-center justify-center overflow-hidden">
                <div className="w-full max-w-[440px]">
                  <BannerSurface
                    banner={editing}
                    siteContent={data.siteContent || {}}
                    isPreview
                    canClose={editing.skipMode === "instant"}
                    skipRemainingSec={
                      editing.skipMode === "after_delay" ? editing.skipAfterSeconds || 5 : 0
                    }
                    autoCloseRemainingSec={
                      editing.autoCloseSeconds > 0 ? editing.autoCloseSeconds : null
                    }
                    autoCloseTotalSec={editing.autoCloseSeconds}
                  />
                </div>
              </div>
            </section>

            {/* 1. Mode & Identity */}
            <section className="space-y-3 pt-4 border-t border-a-border">
              <h3 className="text-[12px] uppercase tracking-[0.04em] font-semibold text-a-text-3">
                1. Mode &amp; Identity
              </h3>
              <SegmentedControl
                value={editing.mode}
                onChange={(mode: BannerMode) =>
                  setEditing({
                    ...editing,
                    mode,
                    aspectRatio: mode === "lockout" ? "fullscreen" : editing.aspectRatio === "fullscreen" ? "4:5" : editing.aspectRatio,
                  })
                }
                options={[
                  { id: "popup", label: "Standard Popup Banner" },
                  { id: "lockout", label: "Store Lockout Gate (Non-skippable)" },
                ]}
              />

              {editing.mode === "lockout" && (
                <p className="p-3 rounded-[8px] bg-a-warning-bg text-a-warning text-[12px]">
                  <strong>Lockout mode:</strong> Hides all store pages, navigation, and checkout behind this screen with no close or skip button until you turn it off here in Admin.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Internal banner name" required error={errors.name} className="sm:col-span-2">
                  <Input
                    error={Boolean(errors.name)}
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="e.g. Opening Soon Gate"
                  />
                </Field>
                <Field label="Priority (higher wins)">
                  <Input
                    type="number"
                    numeral
                    value={editing.priority}
                    onChange={(e) =>
                      setEditing({ ...editing, priority: Number(e.target.value) })
                    }
                  />
                </Field>
              </div>
            </section>

            {/* 2. Aspect Ratio, Size & Visual Layout */}
            <section className="space-y-3 pt-4 border-t border-a-border">
              <h3 className="text-[12px] uppercase tracking-[0.04em] font-semibold text-a-text-3">
                2. Aspect Ratio &amp; Visual Layout
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Aspect ratio">
                  <Select
                    value={editing.aspectRatio}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        aspectRatio: e.target.value as BannerAspectRatio,
                      })
                    }
                  >
                    {ASPECT_RATIO_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Modal width (when not fullscreen)">
                  <Select
                    disabled={editing.aspectRatio === "fullscreen"}
                    value={editing.maxWidth}
                    onChange={(e) =>
                      setEditing({ ...editing, maxWidth: e.target.value as BannerMaxWidth })
                    }
                  >
                    <option value="sm">Small (420px)</option>
                    <option value="md">Medium (560px)</option>
                    <option value="lg">Large (760px)</option>
                    <option value="xl">Extra Large (960px)</option>
                  </Select>
                </Field>

                <Field label="Content layout">
                  <Select
                    value={editing.layout}
                    onChange={(e) =>
                      setEditing({ ...editing, layout: e.target.value as BannerLayout })
                    }
                  >
                    <option value="editorial_text">Editorial Heritage Card (No photo needed)</option>
                    <option value="image_overlay">Background Photo + Text Overlay</option>
                    <option value="split_left">Split Photo Left + Text Right</option>
                    <option value="image_only">Image Poster Only (Full Graphic)</option>
                  </Select>
                </Field>

                <Field label="Color theme">
                  <Select
                    value={editing.theme}
                    onChange={(e) =>
                      setEditing({ ...editing, theme: e.target.value as BannerTheme })
                    }
                  >
                    <option value="dark_espresso">Dark Espresso &amp; Gold</option>
                    <option value="warm_paper">Warm Paper Cream &amp; Ink</option>
                  </Select>
                </Field>
              </div>

              {editing.layout !== "editorial_text" && (
                <div className="p-3.5 rounded-[10px] bg-a-subtle border border-a-border space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Desktop image URL" required error={errors.imageUrl}>
                      <Input
                        error={Boolean(errors.imageUrl)}
                        value={editing.imageUrl}
                        onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                        placeholder="/images/hero-courtyard.png"
                      />
                    </Field>
                    <Field label="Mobile image URL (optional)">
                      <Input
                        value={editing.mobileImageUrl}
                        onChange={(e) =>
                          setEditing({ ...editing, mobileImageUrl: e.target.value })
                        }
                        placeholder="Optional portrait image for phones"
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="admin-press inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-a-surface border border-a-border-strong text-[12px] font-medium cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-a-accent" />
                      <span>
                        {uploadingField === "imageUrl" ? "Uploading…" : "Upload desktop image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          e.target.files?.[0] && uploadBannerImage(e.target.files[0], "imageUrl")
                        }
                        className="hidden"
                      />
                    </label>
                    <label className="admin-press inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-a-surface border border-a-border text-[12px] font-medium cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-a-text-3" />
                      <span>
                        {uploadingField === "mobileImageUrl"
                          ? "Uploading…"
                          : "Upload mobile image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          e.target.files?.[0] &&
                          uploadBannerImage(e.target.files[0], "mobileImageUrl")
                        }
                        className="hidden"
                      />
                    </label>
                  </div>

                  {editing.layout === "image_overlay" && (
                    <Field
                      label={`Backdrop overlay darkness (${editing.overlayOpacity}%)`}
                    >
                      <input
                        type="range"
                        min={0}
                        max={90}
                        step={5}
                        value={editing.overlayOpacity}
                        onChange={(e) =>
                          setEditing({ ...editing, overlayOpacity: Number(e.target.value) })
                        }
                        className="w-full accent-[var(--a-accent)]"
                      />
                    </Field>
                  )}
                </div>
              )}
            </section>

            {/* 3. Timing, Duration & Skip Rules */}
            <section className="space-y-3 pt-4 border-t border-a-border">
              <h3 className="text-[12px] uppercase tracking-[0.04em] font-semibold text-a-text-3">
                3. Timing, Duration &amp; Skip Rules
              </h3>

              {editing.mode === "lockout" ? (
                <p className="text-[13px] text-a-text-2">
                  Store Lockout opens at <strong className="font-num">0s</strong> on every page load and cannot be skipped or closed by visitors.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field
                      label="Show after visitor stays (seconds)"
                      hint="0 = instant on arrival"
                    >
                      <Input
                        type="number"
                        min={0}
                        numeral
                        value={editing.showAfterSeconds}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            showAfterSeconds: Math.max(0, Number(e.target.value)),
                          })
                        }
                      />
                    </Field>

                    <Field
                      label="How long to display / auto-close (seconds)"
                      hint="0 = stays open until visitor closes it"
                      error={errors.autoCloseSeconds}
                    >
                      <Input
                        type="number"
                        min={0}
                        numeral
                        error={Boolean(errors.autoCloseSeconds)}
                        value={editing.autoCloseSeconds}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            autoCloseSeconds: Math.max(0, Number(e.target.value)),
                          })
                        }
                      />
                    </Field>

                    <Field label="Skippable / close behavior">
                      <Select
                        value={editing.skipMode}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            skipMode: e.target.value as BannerSkipMode,
                          })
                        }
                      >
                        <option value="instant">Skippable immediately (Instant × button)</option>
                        <option value="after_delay">Skippable after countdown (Skip in Xs)</option>
                        <option value="non_skippable_timed">
                          Not skippable (Auto-closes after display time)
                        </option>
                      </Select>
                    </Field>

                    {editing.skipMode === "after_delay" ? (
                      <Field label="Unlock Skip button after (seconds)">
                        <Input
                          type="number"
                          min={1}
                          numeral
                          value={editing.skipAfterSeconds}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              skipAfterSeconds: Math.max(1, Number(e.target.value)),
                            })
                          }
                        />
                      </Field>
                    ) : (
                      <Field label="Visitor frequency">
                        <Select
                          value={editing.frequency}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              frequency: e.target.value as BannerFrequency,
                            })
                          }
                        >
                          <option value="once_per_session">Once per browser session</option>
                          <option value="once_per_hours">Once every N hours</option>
                          <option value="once_ever">Once ever per visitor</option>
                          <option value="every_page">Every page visit</option>
                        </Select>
                      </Field>
                    )}
                  </div>

                  {editing.skipMode === "after_delay" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Field label="Visitor frequency">
                        <Select
                          value={editing.frequency}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              frequency: e.target.value as BannerFrequency,
                            })
                          }
                        >
                          <option value="once_per_session">Once per browser session</option>
                          <option value="once_per_hours">Once every N hours</option>
                          <option value="once_ever">Once ever per visitor</option>
                          <option value="every_page">Every page visit</option>
                        </Select>
                      </Field>
                      {editing.frequency === "once_per_hours" && (
                        <Field label="Repeat cooldown (hours)">
                          <Input
                            type="number"
                            min={1}
                            numeral
                            value={editing.cooldownHours}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                cooldownHours: Math.max(1, Number(e.target.value)),
                              })
                            }
                          />
                        </Field>
                      )}
                    </div>
                  )}

                  {editing.skipMode !== "after_delay" && editing.frequency === "once_per_hours" && (
                    <Field label="Repeat cooldown (hours)">
                      <Input
                        type="number"
                        min={1}
                        numeral
                        value={editing.cooldownHours}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            cooldownHours: Math.max(1, Number(e.target.value)),
                          })
                        }
                      />
                    </Field>
                  )}

                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    {editing.autoCloseSeconds > 0 && (
                      <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.showCountdownBar}
                          onChange={(e) =>
                            setEditing({ ...editing, showCountdownBar: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--a-ink-btn)]"
                        />
                        <span>Show bottom countdown progress bar</span>
                      </label>
                    )}
                    {editing.skipMode !== "non_skippable_timed" && (
                      <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.closeOnBackdrop}
                          onChange={(e) =>
                            setEditing({ ...editing, closeOnBackdrop: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--a-ink-btn)]"
                        />
                        <span>Allow clicking outside backdrop to close</span>
                      </label>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* 4. Copy & Interactive Actions */}
            {editing.layout !== "image_only" && (
              <section className="space-y-3 pt-4 border-t border-a-border">
                <h3 className="text-[12px] uppercase tracking-[0.04em] font-semibold text-a-text-3">
                  4. Copy &amp; Visitor Actions
                </h3>
                <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.showBrandLogo}
                    onChange={(e) =>
                      setEditing({ ...editing, showBrandLogo: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--a-ink-btn)]"
                  />
                  <span>Display Noksha brand logo above headline</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Eyebrow">
                    <Input
                      value={editing.eyebrow}
                      onChange={(e) => setEditing({ ...editing, eyebrow: e.target.value })}
                      placeholder="e.g. Opening Soon"
                    />
                  </Field>
                  <Field label="Bengali line (বাংলা)">
                    <Input
                      value={editing.bengaliLine}
                      onChange={(e) => setEditing({ ...editing, bengaliLine: e.target.value })}
                      placeholder="e.g. নকশা — শীঘ্রই আসছে"
                    />
                  </Field>
                  <Field label="Headline" required error={errors.headline} className="sm:col-span-2">
                    <Input
                      error={Boolean(errors.headline)}
                      value={editing.headline}
                      onChange={(e) => setEditing({ ...editing, headline: e.target.value })}
                      placeholder="e.g. Something thoughtful is taking shape."
                    />
                  </Field>
                  <Field label="Body message" className="sm:col-span-2">
                    <Textarea
                      rows={3}
                      value={editing.body}
                      onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                    />
                  </Field>

                  {editing.mode !== "lockout" && (
                    <>
                      <Field label="Button label (optional)">
                        <Input
                          value={editing.ctaLabel}
                          onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                          placeholder="e.g. Explore the Drop"
                        />
                      </Field>
                      <Field label="Button destination URL">
                        <Input
                          value={editing.ctaUrl}
                          onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })}
                          placeholder="/drops or /shop"
                        />
                      </Field>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.showEmailCapture}
                      onChange={(e) =>
                        setEditing({ ...editing, showEmailCapture: e.target.checked })
                      }
                      className="w-4 h-4 accent-[var(--a-ink-btn)]"
                    />
                    <span>Show “Notify Me” email signup box</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.showWhatsAppLink}
                      onChange={(e) =>
                        setEditing({ ...editing, showWhatsAppLink: e.target.checked })
                      }
                      className="w-4 h-4 accent-[var(--a-ink-btn)]"
                    />
                    <span>Show WhatsApp Atelier button</span>
                  </label>
                </div>
              </section>
            )}

            {editing.layout === "image_only" && editing.mode !== "lockout" && (
              <section className="space-y-3 pt-4 border-t border-a-border">
                <h3 className="text-[12px] uppercase tracking-[0.04em] font-semibold text-a-text-3">
                  4. Poster Click Destination
                </h3>
                <Field label="Click-through URL (optional)">
                  <Input
                    value={editing.ctaUrl}
                    onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })}
                    placeholder="e.g. /drops or /shop"
                  />
                </Field>
              </section>
            )}

            {/* 5. Page Targeting & Optional Schedule */}
            <section className="space-y-3 pt-4 border-t border-a-border">
              <h3 className="text-[12px] uppercase tracking-[0.04em] font-semibold text-a-text-3">
                5. Page Targeting &amp; Optional Schedule
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Where to display">
                  <Select
                    value={editing.targetScope}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        targetScope: e.target.value as BannerTargetScope,
                      })
                    }
                  >
                    <option value="all">Entire website (all storefront pages)</option>
                    <option value="home_only">Homepage (/) only</option>
                    <option value="custom_paths">Specific paths only</option>
                  </Select>
                </Field>

                {editing.targetScope === "custom_paths" && (
                  <Field label="Comma-separated paths">
                    <Input
                      value={editing.customPaths}
                      onChange={(e) => setEditing({ ...editing, customPaths: e.target.value })}
                      placeholder="/drops, /shop"
                    />
                  </Field>
                )}

                <Field label="Auto-start at (optional)">
                  <Input
                    type="datetime-local"
                    numeral
                    value={editing.startAt}
                    onChange={(e) => setEditing({ ...editing, startAt: e.target.value })}
                  />
                </Field>
                <Field label="Auto-end at (optional)">
                  <Input
                    type="datetime-local"
                    numeral
                    value={editing.endAt}
                    onChange={(e) => setEditing({ ...editing, endAt: e.target.value })}
                  />
                </Field>
              </div>
            </section>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : "Delete banner?"}
        description={
          deleteTarget
            ? `This permanently deletes "${deleteTarget.name}".${
                deleteTarget.active && deleteTarget.mode === "lockout"
                  ? " Deleting an active Lockout banner will immediately reopen your store."
                  : ""
              }`
            : ""
        }
        confirmLabel="Delete banner"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          const next = banners.filter((b) => b.id !== deleteTarget.id);
          await persistBanners(next, `Deleted "${deleteTarget.name}"`);
          setDeleting(false);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
