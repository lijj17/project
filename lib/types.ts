export type DisplayLeaf = {
  id: number
  name: string
  college: string | null
  gender: string | null
  studyPeriod: string | null
  cohort: string | null
  fieldCategory: string | null
  keyField: string | null
  advisor: string | null
  jointUnit: string | null
  employer: string | null
  employerLocation: string | null
  province: string | null
  country: string | null
  signatureImage: string
  createdAt?: string | Date | null
}

export type Stats = {
  totalStudents: number
  signedStudents: number
  totalSignatures: number
}

export type RegionStat = {
  province: string | null
  country: string | null
  fieldCategory: string | null
  total: number
  signed: number
}

export function normalizeFieldCategory(value: string | null): string | null {
  if (!value) return null
  return (
    value
      .split(/[；;]/)[0]
      .replace(/^专业领域[:：]/, '')
      .trim() || null
  )
}

export type PlacedLeaf = DisplayLeaf & {
  targetX: number
  targetY: number
  rotation: number
  hue: number
  growing: boolean
}
