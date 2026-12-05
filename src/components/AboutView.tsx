"use client";

import React from "react";
import Link from "next/link";
import { Reveal } from "./Reveal";
import { Footer } from "./Sections";
import { useStore } from "@/context/StoreContext";

export default function AboutView() {
  const { siteContent } = useStore();

  const PURPOSE_PILLARS = [
    {
      numeral: "I",
      eyebrow: siteContent.about_pillar_1_eyebrow || "Contemporary Home & Living",
      bengali: siteContent.about_pillar_1_bengali || "নকশা",
      title: siteContent.about_pillar_1_title || "Designed for the rhythm of everyday life.",
      body:
        siteContent.about_pillar_1_body ||
        "We believe beauty shouldn't be reserved for special occasions or kept behind glass. Noksha designs and curates home decor and lifestyle pieces—ambient lighting, tactile textiles, and sculptural keepsakes—meant to be touched, used, and lived with every single day in modern homes.",
      image: siteContent.about_pillar_1_image || "/images/kantha-crimson-padma.png",
      accent: "#8C2F2F",
    },
    {
      numeral: "II",
      eyebrow: siteContent.about_pillar_2_eyebrow || "Heritage Reimagined",
      bengali: siteContent.about_pillar_2_bengali || "ঐতিহ্য ও আধুনিকতা",
      title: siteContent.about_pillar_2_title || "Bangladeshi soul in contemporary spaces.",
      body:
        siteContent.about_pillar_2_body ||
        "As our homes grow more contemporary, our cultural identity deserves to evolve right alongside them. We translate centuries-old Bangladeshi motifs, materials, and warmth—woven bamboo, Jamdani weave, kantha texture, and solid timber—into a refined, modern design language that young homes are proud to make their own.",
      image: siteContent.about_pillar_2_image || "/images/light-jamdani-pendant.png",
      accent: "#B9772C",
    },
    {
      numeral: "III",
      eyebrow: siteContent.about_pillar_3_eyebrow || "Artisans & Honest Craft",
      bengali: siteContent.about_pillar_3_bengali || "কারিগর ও শিল্পের সম্মান",
      title: siteContent.about_pillar_3_title || "Rooted in real materials and skilled hands.",
      body:
        siteContent.about_pillar_3_body ||
        "Behind our collections is a deep respect for honest materials and the Bangladeshi artisans and women makers who shape them. From small-batch living essentials to singular one-of-one collector Drops, we partner closely with maker communities to ensure enduring quality, creative pride, and meaningful livelihood.",
      image: siteContent.about_pillar_3_image || "/images/artisan-hands.jpg",
      accent: "#2F5D58",
    },
  ];

  return (
    <>
      {/* 1. Full-Bleed Editorial Hero */}
      <section className="relative h-[74svh] min-h-[520px] w-full overflow-hidden bg-espresso text-paper">
        <img
          src={siteContent.about_hero_image || "/images/about-shital-pati.jpg"}
          alt="A warm contemporary living space styled with Noksha lighting, textiles, and solid hardwood home decor"
          className="hero-image absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#140f0b]/85 via-[#140f0b]/40 to-[#140f0b]/45" />

        <div className="relative mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-16 sm:px-10 sm:pb-22">
          <div className="max-w-3xl">
            <p
              className="hero-line eyebrow text-gold-soft"
              style={{ "--d": "160ms" } as React.CSSProperties}
            >
              {siteContent.about_hero_eyebrow || "About Noksha · Home Decor & Lifestyle"}
            </p>
            <h1
              className="hero-line font-display mt-5 text-5xl font-light leading-[1.02] sm:text-7xl lg:text-[5.5rem]"
              style={{ "--d": "280ms" } as React.CSSProperties}
            >
              {siteContent.about_hero_title_1 || "Elevating the spaces"}
              <br />
              <em className="font-light">
                {siteContent.about_hero_title_2 || "you live in every day."}
              </em>
            </h1>
            <p
              className="hero-line font-bengali mt-5 text-xl font-light text-paper/85"
              style={{ "--d": "400ms" } as React.CSSProperties}
            >
              {siteContent.about_hero_bengali || "নকশা"}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Why We Started */}
      <section className="kantha-bg grain relative bg-paper px-5 py-16 sm:px-10 sm:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <Reveal>
            <img src={siteContent.brand_mark || "/brand/noksha-mark.png"} alt="Noksha Mark" className="mx-auto h-14 w-14" />
          </Reveal>
          <Reveal delay={80}>
            <p className="eyebrow mt-8 text-gold">
              {siteContent.about_why_eyebrow || "Our Story"}
            </p>
          </Reveal>
          <Reveal delay={140}>
            <h2 className="font-display mt-5 text-4xl font-light leading-[1.15] text-ink sm:text-6xl">
              {siteContent.about_why_title || <>Where contemporary living meets <em>timeless heritage.</em></>}
            </h2>
          </Reveal>
          <Reveal delay={200}>
            <div className="mx-auto mt-8 max-w-3xl space-y-6 text-[1.05rem] leading-[1.9] text-ink-soft">
              <p>
                {siteContent.about_why_p1 ||
                  "Noksha (নকশা) was founded as a contemporary home decor and lifestyle brand with a simple conviction: the objects surrounding your everyday rituals—how you light an evening room, layer a living space, or keep what matters—should feel warm, intentional, and enduring."}
              </p>
              <p>
                {siteContent.about_why_p2 ||
                  "More than just handmade craft, Noksha reimagines Bangladeshi heritage for modern living. We pair clean, livable aesthetics with authentic local materiality—collaborating with skilled artisans and women makers across Bangladesh to create pieces that belong effortlessly in today’s homes."}
              </p>
              <p>
                {siteContent.about_why_p3 ||
                  "From sculptural lighting and storied textiles to solid hardwood keepsakes and everyday home accents, every Noksha piece is curated in Bangladesh and delivered directly to your home."}
              </p>
            </div>
          </Reveal>

          <Reveal delay={260}>
            <div className="mx-auto mt-14 max-w-2xl">
              <div className="kantha-rule mb-8" />
              <div className="grid grid-cols-3">
                {[
                  [siteContent.about_stat_1_num || "Online", siteContent.about_stat_1_label || "Nationwide home delivery"],
                  [siteContent.about_stat_2_num || "100%", siteContent.about_stat_2_label || "Rooted in Bangladeshi heritage"],
                  [siteContent.about_stat_3_num || "1 of 1", siteContent.about_stat_3_label || "Collector drop editions"],
                ].map(([n, l]) => (
                  <div key={l}>
                    <p className="font-display text-3xl font-light tabular-nums sm:text-4xl">{n}</p>
                    <p className="eyebrow mt-2 !text-[0.6rem] text-mute">{l}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Mission & Vision */}
      <section className="kantha-bg bg-cream px-5 py-16 sm:px-10 sm:py-24 border-y border-[var(--hairline)]">
        <div className="mx-auto max-w-[1440px]">
          <Reveal className="text-center max-w-2xl mx-auto">
            <p className="eyebrow text-gold">Our Direction</p>
            <h2 className="font-display mt-4 text-4xl font-light sm:text-6xl">
              Mission &amp; <em>Vision</em>
            </h2>
          </Reveal>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
            {/* Mission Card */}
            <Reveal className="bg-paper border border-[var(--hairline)] p-8 sm:p-12 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-5">
                  <span className="eyebrow text-gold">01 · Our Mission</span>
                  <span className="font-bengali text-lg text-alta">আমাদের লক্ষ্য</span>
                </div>
                <h3 className="font-display mt-7 text-3xl font-light leading-snug text-ink sm:text-4xl">
                  {siteContent.about_mission_title ||
                    "To shape a modern home decor and lifestyle brand rooted in Bangladeshi heritage—crafted for the way you live every day."}
                </h3>
                <p className="mt-6 text-[0.98rem] leading-[1.85] text-ink-soft">
                  {siteContent.about_mission_body ||
                    "We design and curate timeless objects for contemporary homes—bridging modern lifestyle sensibilities with authentic Bangladeshi materials, inspiring a new generation to live proudly with local design, and uplifting the artisans and women makers in our network."}
                </p>
              </div>
              <div className="kantha-rule mt-8" />
            </Reveal>

            {/* Vision Card */}
            <Reveal delay={100} className="bg-paper border border-[var(--hairline)] p-8 sm:p-12 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-5">
                  <span className="eyebrow text-gold">02 · Our Vision</span>
                  <span className="font-bengali text-lg text-river">আমাদের স্বপ্ন</span>
                </div>
                <h3 className="font-display mt-7 text-3xl font-light leading-snug text-ink sm:text-4xl">
                  {siteContent.about_vision_title ||
                    "To become Bangladesh’s defining home and lifestyle house—bringing quiet luxury and cultural soul into modern homes."}
                </h3>
                <p className="mt-6 text-[0.98rem] leading-[1.85] text-ink-soft">
                  {siteContent.about_vision_body ||
                    "We envision Noksha as a trusted companion to everyday living: where lighting, textiles, decor, and lifestyle essentials blend contemporary refinement with enduring Bangladeshi heritage."}
                </p>
              </div>
              <div className="kantha-rule mt-8" />
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Three Pillars of Purpose */}
      <section className="kantha-bg bg-paper px-5 py-16 sm:px-10 sm:py-24">
        <div className="mx-auto max-w-[1440px]">
          <Reveal className="border-b border-[var(--hairline)] pb-8">
            <p className="eyebrow text-gold">What Guides Us</p>
            <h2 className="font-display mt-4 text-4xl font-light sm:text-6xl">
              Three commitments behind <em>every piece.</em>
            </h2>
          </Reveal>

          {PURPOSE_PILLARS.map((item, i) => {
            const flip = i % 2 === 1;
            return (
              <article
                key={item.numeral}
                className="grid items-center gap-10 border-b border-[var(--hairline)] py-12 last:border-b-0 md:grid-cols-12 md:gap-16 md:py-16"
              >
                <Reveal
                  variant="media"
                  className={`relative aspect-[4/5] w-full overflow-hidden bg-sand md:col-span-5 ${
                    flip ? "md:order-2 md:col-start-8" : ""
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </Reveal>

                <div
                  className={`md:col-span-6 ${
                    flip ? "md:order-1 md:col-start-1" : "md:col-start-7"
                  }`}
                >
                  <Reveal>
                    <div className="flex items-center gap-4">
                      <span
                        className="font-display text-xl font-light italic"
                        style={{ color: item.accent }}
                      >
                        {item.numeral}.
                      </span>
                      <span className="h-px w-10 bg-[var(--hairline)]" />
                      <span className="eyebrow text-mute">{item.eyebrow}</span>
                    </div>
                  </Reveal>

                  <Reveal delay={80}>
                    <p
                      className="font-bengali mt-5 text-xl font-light"
                      style={{ color: item.accent }}
                    >
                      {item.bengali}
                    </p>
                    <h3 className="font-display mt-3 text-4xl font-light leading-tight sm:text-5xl">
                      {item.title}
                    </h3>
                  </Reveal>

                  <Reveal delay={150}>
                    <p className="mt-6 text-[1rem] leading-[1.85] text-ink-soft">
                      {item.body}
                    </p>
                  </Reveal>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Closing Quote & CTA */}
      <section className="bg-espresso text-paper px-5 py-20 sm:px-10 sm:py-28 text-center">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <img
              src="/brand/noksha-mark-light.png"
              alt=""
              className="mx-auto h-12 w-12 opacity-90"
            />
            <blockquote className="font-display mt-8 text-3xl font-light leading-[1.25] sm:text-5xl">
              {siteContent.about_closing_quote ||
                "“Your home is the canvas of your everyday life—fill it with objects that bring warmth, intention, and a story worth keeping.”"}
            </blockquote>
            <p className="font-bengali mt-6 text-lg font-light text-gold-soft">
              {siteContent.about_closing_bengali || "নকশা"}
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
              <Link href="/#shop" className="press btn-ghost on-dark">
                Explore The Pieces
              </Link>
              <Link
                href="/collections/nakshi-kantha"
                className="link-draw eyebrow !tracking-[0.24em] text-paper/90"
              >
                Discover 1-of-1 Kanthas <span className="arrow">→</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </>
  );
}
