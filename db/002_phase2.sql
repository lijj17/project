-- 二期数据模型迁移：在已有 students 表上补充档案与分布字段
alter table students
  add column if not exists cohort text,
  add column if not exists student_category text,
  add column if not exists degree_type text,
  add column if not exists field_category text,
  add column if not exists key_field text,
  add column if not exists advisor text,
  add column if not exists joint_unit text,
  add column if not exists employer text,
  add column if not exists employer_location text,
  add column if not exists province text,
  add column if not exists country text,
  add column if not exists attendance text,
  add column if not exists expected_graduation text,
  add column if not exists actual_graduation text,
  add column if not exists email text,
  add column if not exists phone text;

create table if not exists cohorts (
  id serial primary key,
  name text not null unique,
  label text,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

insert into app_config (key, value)
values
  ('show_stats', '1'),
  ('show_roster', '0'),
  ('show_fields', '0'),
  ('leaf_epoch', '1')
on conflict (key) do nothing;
