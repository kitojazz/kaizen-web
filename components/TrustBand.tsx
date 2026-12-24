"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "@/components/icons";
import type { Brand } from "@/lib/types";

const LOGO_SIZE: Record<string, { w: number; h: number }> = {
  "logo-alambique": { w: 92, h: 54 },
  "logo-arcor": { w: 76, h: 54 },
  "logo-boxes": { w: 54, h: 54 },
  "logo-chiripa": { w: 53, h: 54 },
  "logo-cmpc": { w: 30, h: 54 },
  "logo-cumbre": { w: 170, h: 49 },
  "logo-cupana": { w: 170, h: 38 },
  "logo-da-festino": { w: 54, h: 54 },
  "logo-dea": { w: 39, h: 54 },
  "logo-discarvi-canovi": { w: 170, h: 50 },
  "logo-distravi-don-pollo": { w: 151, h: 54 },
  "logo-ecomarket": { w: 119, h: 54 },
  "logo-el-arabito": { w: 85, h: 54 },
  "logo-el-paseo": { w: 80, h: 54 },
  "logo-facal": { w: 110, h: 54 },
  "logo-hardrock": { w: 91, h: 54 },
  "logo-kali": { w: 68, h: 54 },
  "logo-la-chacra-eticor": { w: 102, h: 54 },
  "logo-la-mantequeria": { w: 54, h: 54 },
  "logo-la-neutral": { w: 170, h: 43 },
  "logo-macanudo": { w: 170, h: 29 },
  "logo-manzanar": { w: 56, h: 54 },
  "logo-mccain": { w: 91, h: 54 },
  "logo-merieux-nutrisciences": { w: 165, h: 54 },
  "logo-nespresso": { w: 170, h: 31 },
  "logo-nestle": { w: 54, h: 54 },
  "logo-nutacc": { w: 170, h: 36 },
  "logo-oakberry": { w: 37, h: 54 },
  "logo-pantastico": { w: 170, h: 43 },
  "logo-plaza-cafe": { w: 54, h: 54 },
  "logo-sarubbi": { w: 54, h: 54 },
  "logo-starbucks": { w: 54, h: 54 },
  "logo-viva-nutricao": { w: 52, h: 54 },
  "logo-zensho": { w: 162, h: 54 },
};

function logoSize(logo: string) {
  const key = logo.split("/").pop()?.replace(".webp", "") ?? "";
  return LOGO_SIZE[key] ?? { w: 120, h: 48 };
}

export default function TrustBand({
  brands,
  title = "Empresas que han confiado en Kaizen",
}: {
  brands: Brand[];
  title?: string;
}) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) setPaused(true);
  }, []);

  if (brands.length === 0) return null;

  const gap = 56;
  const mobileGap = 36;
  const groupWidth =
    brands.reduce((sum, brand) => sum + logoSize(brand.logo).w, 0) +
    gap * brands.length;
  const mobileGroupWidth =
    brands.reduce((sum, brand) => sum + logoSize(brand.logo).w * 0.72, 0) +
    mobileGap * brands.length;
  const speed = 80;
  const duration = Math.round(groupWidth / speed);
  const mobileDuration = Math.round(mobileGroupWidth / speed);

  return (
    <section
      aria-label={title}
      className="overflow-hidden border-y border-line bg-white py-9 sm:py-10"
    >
      <div className="shell">
        <div className="trust-carousel">
          <div className="flex items-center justify-center gap-3">
            <h2 className="text-center font-display text-[18px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[20px]">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
              aria-controls="trust-carousel"
              aria-label={paused ? "Reproducir carrusel de logos" : "Pausar carrusel de logos"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-white text-blue-text transition hover:border-blue/40 hover:bg-mist"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
          <div className={`trust-marquee${paused ? " is-paused" : ""}`}>
            <div
              id="trust-carousel"
              className="trust-track"
              style={
                {
                  "--trust-duration": `${duration}s`,
                  "--trust-duration-mobile": `${mobileDuration}s`,
                } as React.CSSProperties
              }
            >
              <div className="trust-group">
                {brands.map((brand) => {
                  const size = logoSize(brand.logo);
                  return (
                    <div
                      key={brand.id}
                      className="trust-logo"
                      style={
                        {
                          "--logo-w": `${size.w}px`,
                          "--logo-h": `${size.h}px`,
                        } as React.CSSProperties
                      }
                    >
                      <Image
                        src={brand.logo}
                        alt={brand.name}
                        fill
                        sizes={`${size.w}px`}
                        className="object-contain"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="trust-group" aria-hidden="true">
                {brands.map((brand) => {
                  const size = logoSize(brand.logo);
                  return (
                    <div
                      key={brand.id}
                      className="trust-logo"
                      style={
                        {
                          "--logo-w": `${size.w}px`,
                          "--logo-h": `${size.h}px`,
                        } as React.CSSProperties
                      }
                    >
                      <Image
                        src={brand.logo}
                        alt=""
                        fill
                        sizes={`${size.w}px`}
                        className="object-contain"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
