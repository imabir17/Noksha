"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Reveal } from "./Reveal";
import { useStore } from "@/context/StoreContext";

const HOUSE_TENETS = [
  {
    no: "01",
    title: "Made for everyday living",
    body: "From warm evening lighting and tactile throws to tabletop keepsakes, each Noksha piece is proportioned to bring calm, lived-in beauty to contemporary homes.",
  },
  {
    no: "02",
    title: "Honest materials & heritage",
    body: "Handloom cotton, seasoned bamboo, alluvial terracotta, solid hardwood, and cast brass — Bangladeshi materiality reimagined for modern interiors.",
  },
  {
    no: "03",
    title: "Packed to keep or gift",
    body: "Every order leaves our Dhaka studio carefully packed and gift-ready — thoughtful from our hands to your home.",
  },
];

export function Atelier() {
  const { siteContent } = useStore();
  const tenets = [
    {
      no: "01",
      title: siteContent.tenet_1_title || HOUSE_TENETS[0].title,
      body: siteContent.tenet_1_body || HOUSE_TENETS[0].body,
    },
    {
      no: "02",
      title: siteContent.tenet_2_title || HOUSE_TENETS[1].title,
      body: siteContent.tenet_2_body || HOUSE_TENETS[1].body,
    },
    {
      no: "03",
      title: siteContent.tenet_3_title || HOUSE_TENETS[2].title,
      body: siteContent.tenet_3_body || HOUSE_TENETS[2].body,
    },
  ];

  return (
    <section id="atelier" className="bg-espresso text-paper">
      {/* Full-bleed craft image with a single quote */}
      <div className="relative h-[80svh] min-h-[520px] overflow-hidden">
        <Reveal variant="media" className="absolute inset-0">
          <img
            src={siteContent.atelier_image || "/images/artisan-hands.jpg"}
            alt="An artisan's hands stitching a Nakshi Kantha"
            className="h-full w-full object-cover"
          />
        </Reveal>
        <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/30 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1440px] items-end px-5 pb-16 sm:px-10 sm:pb-24">
          <Reveal className="max-w-3xl">
            <p className="eyebrow text-gold-soft">{siteContent.atelier_eyebrow || "Design & Craft"}</p>
            <blockquote className="font-display mt-6 text-4xl font-light leading-[1.15] sm:text-6xl">
              {siteContent.atelier_quote || "“A home is shaped by the quiet objects you live with every single day.”"}
            </blockquote>
            <p className="eyebrow mt-6 text-paper/60">{siteContent.atelier_caption || "Rooted in Bangladeshi heritage · Designed for modern living"}</p>
          </Reveal>
        </div>
      </div>

      {/* Three quiet house tenets — no regional/location breakdown */}
      <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-10 sm:py-18">
        <div className="grid border-t border-[var(--hairline-light)] md:grid-cols-3">
          {tenets.map((t, i) => (
            <Reveal
              key={t.no}
              delay={i * 80}
              className={`py-10 md:px-10 ${i > 0 ? "border-t border-[var(--hairline-light)] md:border-l md:border-t-0" : ""} md:first:pl-0 md:last:pr-0`}
            >
              <span className="eyebrow tabular-nums !text-[0.6rem] text-gold-soft">{t.no}</span>
              <h3 className="font-display mt-5 text-3xl font-light">{t.title}</h3>
              <p className="mt-4 text-[0.95rem] leading-[1.8] text-paper/70">{t.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { siteContent } = useStore();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  const waDisplay = siteContent.whatsapp_number
    ? siteContent.whatsapp_number.replace(/^880/, "+880 ")
    : "+880 1973-673217";

  return (
    <footer className="bg-espresso text-paper border-t border-[var(--hairline-light)]">
      <div className="mx-auto max-w-[1440px] px-5 pt-16 sm:px-10">
        <div className="flex flex-col items-center text-center">
          <img src={siteContent.brand_logo_light || "/brand/noksha-logo-light.png"} alt="Noksha — Your Everyday Lifestyle" className="h-16 w-auto sm:h-20" />
          <p className="font-bengali mt-8 text-lg font-light text-paper/60">
            {siteContent.footer_tagline_bengali || "নকশা"}
          </p>
        </div>

        <div className="mt-12 grid gap-12 border-t border-[var(--hairline-light)] py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="eyebrow !text-[0.6rem] text-gold-soft">{siteContent.footer_atelier_title || "Noksha Studio"}</p>
            <p className="mt-5 text-sm leading-[1.9] text-paper/70 whitespace-pre-line">
              {siteContent.footer_atelier_lines || "Dhaka, Bangladesh\nDispatched nationwide\nSat – Thu, 11 AM – 7 PM"}
            </p>
          </div>
          <div>
            <p className="eyebrow !text-[0.6rem] text-gold-soft">{siteContent.footer_care_title || "Client care"}</p>
            <p className="mt-5 text-sm leading-[1.9] text-paper/70">
              {waDisplay} (WhatsApp)<br />{siteContent.support_email || "atelier@noksha.bd"}<br />{siteContent.footer_delivery_note || "Nationwide delivery"}
            </p>
          </div>
          <div>
            <p className="eyebrow !text-[0.6rem] text-gold-soft">House</p>
            <ul className="mt-5 space-y-2 text-sm text-paper/70">
              <li><a className="nav-link" href="/about">Our Story</a></li>
              <li><Link className="nav-link" href="/drops">Exclusive Drops</Link></li>
              <li><a className="nav-link" href="/#categories">Categories</a></li>
              <li><Link className="nav-link" href="/track-order">Track Order</Link></li>
              <li><a className="nav-link" href="/#atelier">Design &amp; Craft</a></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow !text-[0.6rem] text-gold-soft">Notes on home &amp; living</p>
            {done ? (
              <p className="swap-fade mt-5 text-sm text-paper/70">Thank you — our next letter is on its way to you.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (email.trim()) {
                    fetch("/api/store", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "subscribe_newsletter",
                        email: email.trim(),
                      }),
                    }).catch(() => {});
                    setDone(true);
                  }
                }}
                className="mt-3 flex items-end gap-4"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="field on-dark text-sm"
                  aria-label="Email address"
                />
                <button type="submit" className="press eyebrow shrink-0 pb-3 text-paper cursor-pointer">
                  Join →
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--hairline-light)] py-8 text-paper/45 sm:flex-row">
          <p className="eyebrow !text-[0.58rem]">
            {siteContent.footer_copyright || "© 2026 Noksha · Home Decor & Everyday Lifestyle"}
          </p>
          <p className="eyebrow !text-[0.58rem]">
            {siteContent.footer_payments_note || "Cash on delivery · UddoktaPay · bKash · Nagad · Cards"}
          </p>
        </div>
      </div>
    </footer>
  );
}
