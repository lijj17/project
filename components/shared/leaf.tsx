'use client'

import type { PlacedLeaf } from '@/lib/types'

export type LeafNameStyle = 'typed' | 'handwritten'
export type LeafDisplay = 'card' | 'leaf'

export function Leaf({
  leaf,
  onClick,
  compact = false,
  display = 'card',
  nameStyle = 'handwritten',
}: {
  leaf: PlacedLeaf
  onClick?: () => void
  compact?: boolean
  display?: LeafDisplay
  nameStyle?: LeafNameStyle
}) {
  const widthClass = compact ? 'w-20' : display === 'leaf' ? 'w-16' : 'w-28'

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group absolute z-10 origin-top ${widthClass}`}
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
        {display === 'leaf' ? (
          <svg
            viewBox="0 0 72 92"
            className="mx-auto h-16 w-14 drop-shadow-md"
            aria-hidden="true"
          >
            <path
              d="M36 3 C58 18 68 46 36 89 C4 46 14 18 36 3 Z"
              fill={`oklch(0.78 0.11 ${leaf.hue})`}
              stroke={`oklch(0.45 0.11 ${leaf.hue})`}
              strokeWidth="1.8"
            />
            <path
              d="M36 10 L36 80 M36 26 C28 34 22 40 18 49 M36 26 C44 34 50 40 54 49"
              stroke={`oklch(0.48 0.10 ${leaf.hue})`}
              strokeWidth="1"
              fill="none"
              opacity="0.55"
            />
            <path
              d="M36 10 C46 20 52 34 50 46"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="2"
              fill="none"
            />
            {nameStyle === 'handwritten' ? (
              <image
                href={leaf.signatureImage}
                x="11"
                y="34"
                width="50"
                height="25"
                preserveAspectRatio="xMidYMid meet"
              />
            ) : (
              <text
                x="36"
                y="48"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={leaf.name.length >= 4 ? 11 : leaf.name.length === 3 ? 13 : 15}
                fontFamily="'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif"
                fontWeight={500}
                fill="#1f3d2b"
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="1.5"
                paintOrder="stroke"
              >
                {leaf.name}
              </text>
            )}
          </svg>
        ) : (
          <>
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
          </>
        )}
      </span>
    </button>
  )
}
