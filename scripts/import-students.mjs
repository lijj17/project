import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Pool } from 'pg'

const CSV_PATH = resolve(process.argv[2] ?? 'data/graduates-2026.csv')
const PROVINCES = [
  '北京', '上海', '天津', '重庆', '河北', '山西', '辽宁', '吉林', '黑龙江',
  '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南',
  '广东', '海南', '四川', '贵州', '云南', '陕西', '甘肃', '青海', '内蒙古',
  '广西', '西藏', '宁夏', '新疆', '香港', '澳门', '台湾',
]

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      row.push(field.replace(/\r$/, ''))
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  if (field || row.length) {
    row.push(field.replace(/\r$/, ''))
    rows.push(row)
  }
  return rows
}

const clean = (v) => (v ?? '').trim() || null
const stripField = (v) => (v ?? '').replace(/^专业领域[:：]/, '').trim() || null

function deriveLocation(employer, jointUnit) {
  const text = `${employer ?? ''}${jointUnit ?? ''}`
  const province = PROVINCES.find((p) => text.includes(p)) ?? null
  return { province, country: province || text.includes('中国') ? '中国' : null }
}

const rows = parseCsv(readFileSync(CSV_PATH, 'utf8').replace(/^\uFEFF/, ''))
const header = rows[0]
const idx = Object.fromEntries(header.map((h, i) => [h, i]))
const get = (r, key) => r[idx[key]] ?? ''

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
let imported = 0

try {
  for (const r of rows.slice(1)) {
    if (!r.some((v) => v.trim())) continue
    const studentNo = get(r, '学号').trim()
    if (!studentNo) continue

    const employer = clean(get(r, '联培子公司'))
    const jointUnit = clean(get(r, '联合培养单位名称'))
    const fieldCategory = stripField(get(r, '领域'))
    const studentCategory = clean(get(r, '学生类别'))
    const { province, country } = deriveLocation(employer, jointUnit)

    await pool.query(
      `insert into students (
        name, college, student_no, gender, study_period, signed_count,
        cohort, student_category, degree_type, field_category, key_field,
        advisor, joint_unit, employer, employer_location, province, country,
        attendance, expected_graduation, actual_graduation, email, phone
      ) values (
        $1,$2,$3,$4,$5,0,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
      )
      on conflict (student_no) do update set
        name = excluded.name,
        college = excluded.college,
        gender = excluded.gender,
        study_period = excluded.study_period,
        cohort = excluded.cohort,
        student_category = excluded.student_category,
        degree_type = excluded.degree_type,
        field_category = excluded.field_category,
        key_field = excluded.key_field,
        joint_unit = excluded.joint_unit,
        employer = excluded.employer,
        province = excluded.province,
        country = excluded.country,
        attendance = excluded.attendance,
        expected_graduation = excluded.expected_graduation,
        actual_graduation = excluded.actual_graduation,
        email = excluded.email,
        phone = excluded.phone`,
      [
        clean(get(r, '姓名')),
        clean(get(r, '院系')),
        studentNo,
        clean(get(r, '性别')),
        clean(get(r, '在校时间')),
        clean(get(r, '年级')),
        studentCategory,
        studentCategory?.includes('博士') ? '博士' : studentCategory ? '硕士' : null,
        fieldCategory,
        fieldCategory,
        null,
        jointUnit,
        employer,
        null,
        province,
        country,
        clean(get(r, '参会情况')),
        clean(get(r, '预计毕业时间')),
        clean(get(r, '实际毕业时间')),
        clean(get(r, '校内电子邮箱')),
        clean(get(r, '手机号码')),
      ],
    )
    imported += 1
  }
  console.log(`[import] ${imported} students imported from ${CSV_PATH}`)
} finally {
  await pool.end()
}
