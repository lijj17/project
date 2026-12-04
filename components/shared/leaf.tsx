'use client'

import type { PlacedLeaf } from '@/lib/types'

export type LeafNameStyle = 'typed' | 'handwritten'
export type LeafDisplay = 'card' | 'leaf'
export type LeafSize = 'large' | 'small'

export function Leaf({
  leaf,
  onClick,
  compact = false,
  display = 'card',
  nameStyle = 'handwritten',
  size = 'small',
}: {
  leaf: PlacedLeaf
  onClick?: () => void
  compact?: boolean
  display?: LeafDisplay
  nameStyle?: LeafNameStyle
  size?: LeafSize
}) {
  const widthClass = compact
    ? 'w-20'
    : display === 'leaf'
      ? size === 'large'
        ? 'w-32'
        : 'w-16'
      : 'w-28'

  // 参考图透视：越靠下（越近观察者）越大，越靠上（越远）越小；
  // 同时靠近树心偏下的位置最大，边缘最小。
  const yNorm = Math.max(0, Math.min(1, (leaf.targetY - 11) / 62)) // 0=顶部, 1=底部
  const centerDist = Math.hypot(leaf.targetX - 50, (leaf.targetY - 48) * 0.8)
  const centerBoost = Math.max(0, 1 - centerDist / 50)
  const perspective = 0.5 + 0.85 * yNorm + 0.32 * centerBoost
  const leafScale = display === 'leaf' ? perspective : 1
  // 近处（下方）叶片盖住远处（上方）叶片，模拟前后层次
  const depthZ = display === 'leaf' ? 10 + Math.round(yNorm * 20) : 10

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group absolute origin-top ${widthClass}`}
      style={{
        left: `${leaf.targetX}%`,
        top: `${leaf.targetY}%`,
        zIndex: depthZ,
        transform: `translate(-50%, 0) rotate(${leaf.rotation}deg) scale(${leafScale})`,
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
          <span className="relative mx-auto block w-full drop-shadow-lg">
            {/* 叶片底图：1:1 提取自参考图，保留真实形状、质感与叶脉 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/reference-leaf.png"
              alt=""
              className="block h-auto w-full"
            />
            {/* 名字叠在叶片中部 */}
            {nameStyle === 'handwritten' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={leaf.signatureImage}
                alt=""
                className="absolute left-1/2 top-[47%] w-[62%] -translate-x-1/2 -translate-y-1/2 object-contain"
              />
            ) : (
              <span
                className="absolute left-1/2 top-[47%] w-full -translate-x-1/2 -translate-y-1/2 text-center font-heading font-semibold leading-none text-[#3a2a14]"
                style={{
                  fontSize:
                    leaf.name.length >= 4
                      ? '0.9rem'
                      : leaf.name.length === 3
                        ? '1.05rem'
                        : '1.2rem',
                  textShadow: '0 0 3px rgba(255,250,225,0.85)',
                }}
              >
                {leaf.name}
              </span>
            )}
            {/* 底部细绳、珠子和锥形流苏（参考图样式） */}
            <svg
              viewBox="0 0 24 30"
              className="absolute left-1/2 top-[92%] h-[22%] w-[18%] -translate-x-1/2"
              aria-hidden="true"
            >
              <path d="M12 0 L12 8" stroke="#8a6b3d" strokeWidth="1.6" />
              <circle cx="12" cy="10" r="2.8" fill="#a5834a" />
              <path d="M8 14 L16 14 L13.5 29 L10.5 29 Z" fill="#c3a465" />
            </svg>
          </span>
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
