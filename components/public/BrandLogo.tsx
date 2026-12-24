"use client";

import { getSite } from "@/lib/site";

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  const { brand } = getSite();

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {brand.logoImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logoImage}
          alt={brand.name}
          className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain"
        />
      ) : (
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            width="32"
            height="32"
            rx="8"
            fill={inverted ? "#FFFFFF" : "var(--color-accent)"}
          />
          <circle
            cx="16"
            cy="16"
            r="7.5"
            stroke={inverted ? "var(--color-accent)" : "#FFFFFF"}
            strokeWidth="2"
          />
          <circle
            cx="16"
            cy="16"
            r="2.5"
            fill={inverted ? "var(--color-accent)" : "#FFFFFF"}
          />
        </svg>
      )}
      <span
        className={`font-serif text-lg font-bold tracking-tight ${
          inverted ? "text-white" : "text-ink"
        }`}
      >
        {brand.name}
      </span>
    </span>
  );
}

