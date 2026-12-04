import type { PlacedLeaf } from './types'

const CANOPY = { cx: 50, cy: 43, rx: 39, ry: 32 }
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const LEAF_HUES = [110, 125, 95, 140, 80, 102, 132]

function hash01(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function radicalInverse(i: number) {
  let bits = i + 1
  let r = 0
  let f = 0.5
  while (bits > 0) {
    r += (bits & 1) * f
    bits >>= 1
    f /= 2
  }
  return r
}

// 服务端与客户端的浮点数序列化精度不同，统一保留两位小数，避免 hydration 不一致
const round2 = (n: number) => Math.round(n * 100) / 100

export function canopyPoint(index: number, id: number) {
  const r = Math.sqrt(radicalInverse(index))
  const angle = index * GOLDEN_ANGLE
  return {
    x: round2(CANOPY.cx + Math.cos(angle) * r * CANOPY.rx + (hash01(id) - 0.5) * 2.4),
    y: round2(CANOPY.cy + Math.sin(angle) * r * CANOPY.ry + (hash01(id + 7) - 0.5) * 2.4),
    rotation: round2((hash01(id + 3) - 0.5) * 34),
  }
}

export function placeLeaves(
  leaves: Array<import('./types').DisplayLeaf>,
  startIndex = 0,
  growing = false,
): PlacedLeaf[] {
  return leaves.map((leaf, i) => {
    const seq = startIndex + i
    const pt = canopyPoint(seq, leaf.id)
    return {
      ...leaf,
      targetX: pt.x,
      targetY: pt.y,
      rotation: pt.rotation,
      hue: LEAF_HUES[seq % LEAF_HUES.length],
      growing,
    }
  })
}
