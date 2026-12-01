-- 一期基线建表：按 lib/db/schema.ts 的结构创建，可重复执行
create table if not exists students (
  id serial primary key,
  name text not null,
  college text not null,
  student_no text not null unique,
  gender text,
  study_period text,
  signed_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists signatures (
  id serial primary key,
  student_id integer not null,
  name text not null,
  college text,
  student_no text,
  signature_image text not null,
  device_label text,
  created_at timestamptz not null default now()
);

create table if not exists app_config (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);
