import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  college: text('college').notNull(),
  studentNo: text('student_no').notNull().unique(),
  gender: text('gender'),
  studyPeriod: text('study_period'),
  signedCount: integer('signed_count').notNull().default(0),

  // 二期：详细档案字段（一级/二级弹窗与全景分布使用）
  cohort: text('cohort'),
  studentCategory: text('student_category'),
  degreeType: text('degree_type'),
  fieldCategory: text('field_category'),
  keyField: text('key_field'),
  advisor: text('advisor'),
  jointUnit: text('joint_unit'),
  employer: text('employer'),
  employerLocation: text('employer_location'),
  province: text('province'),
  country: text('country'),
  attendance: text('attendance'),
  expectedGraduation: text('expected_graduation'),
  actualGraduation: text('actual_graduation'),
  email: text('email'),
  phone: text('phone'),

  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const signatures = pgTable('signatures', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id').notNull(),
  name: text('name').notNull(),
  college: text('college'),
  studentNo: text('student_no'),
  signatureImage: text('signature_image').notNull(),
  deviceLabel: text('device_label'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const appConfig = pgTable('app_config', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const cohorts = pgTable('cohorts', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  label: text('label'),
  isActive: boolean('is_active').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type Student = typeof students.$inferSelect
export type Signature = typeof signatures.$inferSelect
export type AppConfig = typeof appConfig.$inferSelect
export type Cohort = typeof cohorts.$inferSelect
