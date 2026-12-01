'use server'

import { getServerEnv } from '@/lib/cf-env'
import { db } from '@/lib/db'
import { cohorts, signatures, students } from '@/lib/db/schema'
import { asc, eq, sql } from 'drizzle-orm'
import { bumpLeafEpoch } from './config'

function getPasscode() {
  return getServerEnv('ADMIN_PASSCODE') || 'admin888'
}

export async function verifyPasscode(passcode: string) {
  return { ok: passcode === getPasscode() }
}

async function assertAuthed(passcode: string) {
  if (passcode !== getPasscode()) throw new Error('口令错误，无权操作')
}

export type AdminStudent = {
  id: number
  name: string
  college: string
  studentNo: string
  gender: string | null
  studyPeriod: string | null
  signedCount: number
  cohort: string | null
  studentCategory: string | null
  degreeType: string | null
  fieldCategory: string | null
  keyField: string | null
  advisor: string | null
  jointUnit: string | null
  employer: string | null
  employerLocation: string | null
  province: string | null
  country: string | null
  attendance: string | null
  expectedGraduation: string | null
}

export async function listStudents(passcode: string): Promise<AdminStudent[]> {
  await assertAuthed(passcode)
  return db
    .select({
      id: students.id,
      name: students.name,
      college: students.college,
      studentNo: students.studentNo,
      gender: students.gender,
      studyPeriod: students.studyPeriod,
      signedCount: students.signedCount,
      cohort: students.cohort,
      studentCategory: students.studentCategory,
      degreeType: students.degreeType,
      fieldCategory: students.fieldCategory,
      keyField: students.keyField,
      advisor: students.advisor,
      jointUnit: students.jointUnit,
      employer: students.employer,
      employerLocation: students.employerLocation,
      province: students.province,
      country: students.country,
      attendance: students.attendance,
      expectedGraduation: students.expectedGraduation,
    })
    .from(students)
    .orderBy(asc(students.studentNo))
}

export type StudentInput = {
  name: string
  college: string
  studentNo: string
  gender: string | null
  studyPeriod: string | null
  cohort: string | null
  studentCategory: string | null
  degreeType: string | null
  fieldCategory: string | null
  keyField: string | null
  advisor: string | null
  jointUnit: string | null
  employer: string | null
  employerLocation: string | null
  province: string | null
  country: string | null
  attendance: string | null
  expectedGraduation: string | null
}

function normalize(input: StudentInput) {
  const clean = (v: string | null | undefined) => v?.trim() || null
  return {
    name: input.name.trim(),
    college: input.college.trim(),
    studentNo: input.studentNo.trim(),
    gender: clean(input.gender),
    studyPeriod: clean(input.studyPeriod),
    cohort: clean(input.cohort),
    studentCategory: clean(input.studentCategory),
    degreeType: clean(input.degreeType),
    fieldCategory: clean(input.fieldCategory),
    keyField: clean(input.keyField),
    advisor: clean(input.advisor),
    jointUnit: clean(input.jointUnit),
    employer: clean(input.employer),
    employerLocation: clean(input.employerLocation),
    province: clean(input.province),
    country: clean(input.country),
    attendance: clean(input.attendance),
    expectedGraduation: clean(input.expectedGraduation),
  }
}

export async function createStudent(passcode: string, input: StudentInput) {
  await assertAuthed(passcode)
  const values = normalize(input)
  if (!values.name || !values.college || !values.studentNo) {
    return { ok: false as const, error: '姓名、学院、学号为必填项' }
  }

  const [exists] = await db
    .select({ id: students.id })
    .from(students)
    .where(eq(students.studentNo, values.studentNo))
    .limit(1)
  if (exists) return { ok: false as const, error: '该学号已存在' }

  const [row] = await db
    .insert(students)
    .values(values)
    .returning({ id: students.id })
  return { ok: true as const, id: row.id }
}

export async function updateStudent(
  passcode: string,
  id: number,
  input: StudentInput,
) {
  await assertAuthed(passcode)
  const values = normalize(input)
  if (!values.name || !values.college || !values.studentNo) {
    return { ok: false as const, error: '姓名、学院、学号为必填项' }
  }

  const [conflict] = await db
    .select({ id: students.id })
    .from(students)
    .where(eq(students.studentNo, values.studentNo))
    .limit(1)
  if (conflict && conflict.id !== id) {
    return { ok: false as const, error: '该学号已被其他学生占用' }
  }

  await db.update(students).set(values).where(eq(students.id, id))
  return { ok: true as const }
}

export async function deleteStudent(passcode: string, id: number) {
  await assertAuthed(passcode)
  await db.delete(signatures).where(eq(signatures.studentId, id))
  await db.delete(students).where(eq(students.id, id))
  return { ok: true as const }
}

export async function resetStudentSign(passcode: string, id: number) {
  await assertAuthed(passcode)
  await db.delete(signatures).where(eq(signatures.studentId, id))
  await db
    .update(students)
    .set({ signedCount: sql`0` })
    .where(eq(students.id, id))
  return { ok: true as const }
}

export async function clearAllSignatures(passcode: string) {
  await assertAuthed(passcode)
  await db.delete(signatures)
  await db.update(students).set({ signedCount: sql`0` })
  await bumpLeafEpoch()
  return { ok: true as const }
}

export async function listCohorts(passcode: string) {
  await assertAuthed(passcode)
  return db.select().from(cohorts).orderBy(asc(cohorts.name))
}

export async function createCohort(
  passcode: string,
  name: string,
  label?: string,
) {
  await assertAuthed(passcode)
  const trimmed = name.trim()
  if (!trimmed) return { ok: false as const, error: '届别名称不能为空' }
  const [exists] = await db
    .select({ id: cohorts.id })
    .from(cohorts)
    .where(eq(cohorts.name, trimmed))
    .limit(1)
  if (exists) return { ok: false as const, error: '该届别已存在' }
  await db.insert(cohorts).values({ name: trimmed, label: label?.trim() || null })
  return { ok: true as const }
}

export async function setActiveCohort(passcode: string, name: string) {
  await assertAuthed(passcode)
  await db.update(cohorts).set({ isActive: false })
  await db
    .update(cohorts)
    .set({ isActive: true })
    .where(eq(cohorts.name, name))
  return { ok: true as const }
}
