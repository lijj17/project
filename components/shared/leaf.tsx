'use client'

import type { PlacedLeaf } from '@/lib/types'

export function Leaf({
  leaf,
  onClick,
  compact = false,
}: {
  leaf: PlacedLeaf
  onClick?: () => void
  compact?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group absolute z-10 origin-top ${compact ? 'w-20' : 'w-28'}`}
      style={{
        left: `${leaf.targetX}%`,
        top: `${leaf.targetY}%`,
        transform: `translate(-50%, 0) rotate(${leaf.rotation}deg)`,
      }}
      aria-label={`查看 ${leaf.name} 的信息`}
    >
      <span
        className={`relative block transition-all duration-[2200ms] ease-out ${
          leaf.growing ? 'animate-leaf-grow' : ''
        }`}
        style={{ opacity: leaf.growing ? 0 : 1 }}
      >
        {leaf.growing && (
          <span className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-flash rounded-full bg-amber-200/80" />
        )}
        <svg viewBox="0 0 40 52" className="mx-auto h-10 w-8 drop-shadow">
          <path
            d="M20 2 C32 12 37 26 20 50 C3 26 8 12 20 2 Z"
            fill={`oklch(0.60 0.15 ${leaf.hue})`}
            stroke={`oklch(0.40 0.11 ${leaf.hue})`}
            strokeWidth="1.2"
          />
          <path
            d="M20 6 L20 46"
            stroke={`oklch(0.40 0.11 ${leaf.hue})`}
            strokeWidth="1"
            fill="none"
          />
        </svg>
        <span
          className={`-mt-2 block rounded-md border border-primary/30 bg-card/95 px-1.5 py-1 shadow-sm backdrop-blur-sm transition-colors group-hover:border-primary ${
            leaf.growing ? 'animate-name-reveal' : ''
          }`}
        >
          <span className="block truncate font-heading text-xs font-semibold text-primary">
            {leaf.name}
          </span>
          {!compact && leaf.gender && (
            <span className="block text-[9px] text-muted-foreground">
              {leaf.gender}
            </span>
          )}
          <span className="mt-0.5 block h-5 overflow-hidden rounded-sm bg-secondary/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={leaf.signatureImage}
              alt=""
              className="h-full w-full object-contain"
            />
          </span>
        </span>
      </span>
    </button>
  )
}
