'use server'

import { db } from '@/lib/db'
import { signatures, students } from '@/lib/db/schema'
import { normalizeFieldCategory } from '@/lib/types'
import type { RegionStat } from '@/lib/types'
import { asc, desc, eq, gt, ilike, or, sql } from 'drizzle-orm'

export type SearchResult = {
  id: number
  name: string
  college: string
  studentNo: string
  gender: string | null
  studyPeriod: string | null
  signedCount: number
}

export async function searchStudents(query: string): Promise<SearchResult[]> {
  const q = query.trim()
  if (!q) return []

  return db
    .select({
      id: students.id,
      name: students.name,
      college: students.college,
      studentNo: students.studentNo,
      gender: students.gender,
      studyPeriod: students.studyPeriod,
      signedCount: students.signedCount,
    })
    .from(students)
    .where(
      or(
        ilike(students.studentNo, `%${q}`),
        ilike(students.name, `%${q}%`),
      ),
    )
    .orderBy(students.studentNo)
    .limit(20)
}

export type SubmitResult =
  | { ok: true; signatureId: number; signedCount: number }
  | { ok: false; error: string }

export async function submitSignature(input: {
  studentId: number
  signatureImage: string
  deviceLabel?: string
}): Promise<SubmitResult> {
  const { studentId, signatureImage, deviceLabel } = input

  if (!signatureImage || signatureImage.length < 100) {
    return { ok: false, error: '签名内容为空，请重新签名' }
  }

  try {
    return await db.transaction(async (tx) => {
      const [student] = await tx
        .select()
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1)
      if (!student) return { ok: false as const, error: '未找到该学生' }

      const [updated] = await tx
        .update(students)
        .set({ signedCount: sql`${students.signedCount} + 1` })
        .where(eq(students.id, studentId))
        .returning({ signedCount: students.signedCount })

      const [row] = await tx
        .insert(signatures)
        .values({
          studentId: student.id,
          name: student.name,
          college: student.college,
          studentNo: student.studentNo,
          signatureImage,
          deviceLabel: deviceLabel ?? null,
        })
        .returning({ id: signatures.id })

      return {
        ok: true as const,
        signatureId: row.id,
        signedCount: updated.signedCount,
      }
    })
  } catch (err) {
    console.error('[v0] submitSignature failed:', err)
    return { ok: false, error: '提交失败，请稍后重试' }
  }
}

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
  createdAt: Date | null
}

const leafColumns = {
  id: signatures.id,
  name: signatures.name,
  college: signatures.college,
  gender: students.gender,
  studyPeriod: students.studyPeriod,
  cohort: students.cohort,
  fieldCategory: students.fieldCategory,
  keyField: students.keyField,
  advisor: students.advisor,
  jointUnit: students.jointUnit,
  employer: students.employer,
  employerLocation: students.employerLocation,
  province: students.province,
  country: students.country,
  signatureImage: signatures.signatureImage,
  createdAt: signatures.createdAt,
}

export async function getLeavesSince(since = 0, limit = 1000) {
  return db
    .select(leafColumns)
    .from(signatures)
    .leftJoin(students, eq(signatures.studentId, students.id))
    .where(gt(signatures.id, since))
    .orderBy(asc(signatures.id))
    .limit(limit)
}

export async function getLeavesByRegion(region: string, type: 'province' | 'country' | 'field') {
  const column =
    type === 'province'
      ? students.province
      : type === 'country'
        ? students.country
        : students.fieldCategory
  const condition =
    type === 'field'
      ? sql`split_part(replace(${students.fieldCategory}, ';', '；'), '；', 1) = ${region}`
      : eq(column, region)

  return db
    .select(leafColumns)
    .from(signatures)
    .leftJoin(students, eq(signatures.studentId, students.id))
    .where(condition)
    .orderBy(asc(signatures.id))
}

export async function getRegionalStats(): Promise<RegionStat[]> {
  const rows = await db
    .select({
      province: students.province,
      country: students.country,
      fieldCategory: students.fieldCategory,
      total: sql<number>`count(*)::int`,
      signed: sql<number>`count(*) filter (where ${students.signedCount} > 0)::int`,
    })
    .from(students)
    .groupBy(students.province, students.country, students.fieldCategory)

  const merged = new Map<string, RegionStat>()
  for (const row of rows) {
    const fieldCategory = normalizeFieldCategory(row.fieldCategory)
    const key = `${row.province ?? ''}|${row.country ?? ''}|${fieldCategory ?? ''}`
    const stat = merged.get(key) ?? {
      province: row.province,
      country: row.country,
      fieldCategory,
      total: 0,
      signed: 0,
    }
    stat.total += row.total
    stat.signed += row.signed
    merged.set(key, stat)
  }
  return [...merged.values()]
}

export async function getStats() {
  const [totals] = await db
    .select({
      totalStudents: sql<number>`count(*)::int`,
      signedStudents: sql<number>`count(*) filter (where ${students.signedCount} > 0)::int`,
    })
    .from(students)

  const [sig] = await db
    .select({ totalSignatures: sql<number>`count(*)::int` })
    .from(signatures)

  return {
    totalStudents: totals?.totalStudents ?? 0,
    signedStudents: totals?.signedStudents ?? 0,
    totalSignatures: sig?.totalSignatures ?? 0,
  }
}

export async function getRecentSignatures(limit = 200) {
  return db
    .select({
      id: signatures.id,
      name: signatures.name,
      college: signatures.college,
      signatureImage: signatures.signatureImage,
      createdAt: signatures.createdAt,
    })
    .from(signatures)
    .orderBy(desc(signatures.id))
    .limit(limit)
}
