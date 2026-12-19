-- ============================================================================
-- JAUNDICE CARE AI — Complete Supabase PostgreSQL Schema & RLS Policies
-- Supports Adult Jaundice (Primary 75%) and Neonatal Jaundice (Secondary 25%)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type app_role as enum ('admin', 'doctor', 'nurse', 'research_analyst');
exception when duplicate_object then null; end $$;

do $$ begin
  create type patient_population as enum ('adult', 'neonatal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type risk_level as enum ('low', 'moderate', 'high', 'critical');
exception when duplicate_object then null; end $$;

-- 1. Hospitals
create table if not exists hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  city text not null,
  state text not null,
  contact_phone text,
  created_at timestamptz not null default now()
);

-- 2. Profiles (extends auth.users)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique not null,
  phone text,
  license_no text,
  department text,
  hospital_id uuid references hospitals(id),
  preferred_lang text not null default 'en' check (preferred_lang in ('en', 'ta', 'hi')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Dedicated user_roles table (prevents RLS privilege escalation)
create table if not exists user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique(user_id, role)
);

-- Security-definer helper for RLS
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;

-- 4. Adult Patients (Primary)
create table if not exists adult_patients (
  id uuid primary key default gen_random_uuid(),
  patient_code text unique not null,
  full_name text not null,
  age int not null check (age >= 18 and age <= 120),
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  dob date,
  height_cm numeric(5,1),
  weight_kg numeric(5,1),
  blood_group text,
  phone text,
  email text,
  address text,
  hospital_id uuid references hospitals(id),
  assigned_doctor_id uuid references profiles(id),
  admission_date date not null default current_date,
  status text not null default 'active' check (status in ('active','monitored','discharged','recovered','deceased')),
  symptoms jsonb not null default '{}'::jsonb,
  medical_history jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Neonatal Patients (Secondary)
create table if not exists neonatal_patients (
  id uuid primary key default gen_random_uuid(),
  baby_code text unique not null,
  baby_name text not null,
  gender text not null check (gender in ('Male', 'Female')),
  birth_datetime timestamptz not null,
  birth_weight_g int not null check (birth_weight_g >= 400 and birth_weight_g <= 6000),
  current_weight_g int not null,
  gestational_age_weeks numeric(3,1) not null check (gestational_age_weeks >= 24 and gestational_age_weeks <= 44),
  delivery_type text not null,
  baby_blood_group text,
  mother_blood_group text,
  father_blood_group text,
  blood_incompatibility boolean not null default false,
  coombs_result text default 'Pending',
  hospital_id uuid references hospitals(id),
  assigned_doctor_id uuid references profiles(id),
  admission_date date not null default current_date,
  status text not null default 'active' check (status in ('active','monitored','discharged','recovered','deceased')),
  medical_history jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Adult Laboratory Records
create table if not exists adult_lab_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references adult_patients(id) on delete cascade,
  recorded_at timestamptz not null default now(),
  total_bilirubin numeric(6,2) not null,
  direct_bilirubin numeric(6,2),
  indirect_bilirubin numeric(6,2),
  alt numeric(7,2),
  ast numeric(7,2),
  alp numeric(7,2),
  ggt numeric(7,2),
  albumin numeric(5,2),
  inr numeric(5,2),
  creatinine numeric(5,2),
  urea numeric(6,2),
  hemoglobin numeric(5,2),
  wbc numeric(6,2),
  platelets numeric(7,2),
  source text not null default 'manual' check (source in ('manual','ocr_verified','import')),
  source_file_path text,
  notes text,
  is_demo boolean not null default false,
  entered_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 7. Neonatal Bilirubin Measurements
create table if not exists neonatal_measurements (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references neonatal_patients(id) on delete cascade,
  recorded_at timestamptz not null default now(),
  age_hours numeric(6,1) not null check (age_hours >= 0),
  tsb_mg_dl numeric(5,2) not null,
  direct_bilirubin numeric(5,2),
  tcb_mg_dl numeric(5,2),
  current_weight_g int,
  feeding_frequency_per_day int,
  dehydration_signs boolean not null default false,
  infection_signs boolean not null default false,
  notes text,
  is_demo boolean not null default false,
  entered_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 8. Uploaded Laboratory Reports (OCR)
create table if not exists laboratory_reports (
  id uuid primary key default gen_random_uuid(),
  patient_type patient_population not null,
  patient_id uuid not null,
  file_name text not null,
  file_path text not null,
  mime_type text not null,
  ocr_status text not null default 'pending' check (ocr_status in ('pending','extracted','verified','failed')),
  ocr_raw_text text,
  extracted_values jsonb,
  extraction_confidence numeric(5,2),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 9. AI Predictions (strictly tracks ML vs Demo Rule mode)
create table if not exists predictions (
  id uuid primary key default gen_random_uuid(),
  patient_type patient_population not null,
  patient_id uuid not null,
  model_mode text not null check (model_mode in ('fastapi_ml','demo_clinical_rules')),
  model_version text not null,
  risk_category risk_level not null,
  risk_score numeric(5,2),
  confidence numeric(5,2),
  input_snapshot jsonb not null,
  contributing_factors jsonb not null default '[]'::jsonb,
  abnormal_flags jsonb not null default '[]'::jsonb,
  missing_inputs jsonb not null default '[]'::jsonb,
  clinical_next_steps text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 10. Treatments (Adult care & Neonatal phototherapy)
create table if not exists treatment_records (
  id uuid primary key default gen_random_uuid(),
  patient_type patient_population not null,
  patient_id uuid not null,
  treatment_type text not null,
  medication_or_protocol text not null,
  dose_or_intensity text,
  start_datetime timestamptz not null,
  end_datetime timestamptz,
  doctor_observations text,
  response_notes text,
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 11. Follow-up Appointments
create table if not exists follow_up_records (
  id uuid primary key default gen_random_uuid(),
  patient_type patient_population not null,
  patient_id uuid not null,
  scheduled_at timestamptz not null,
  reason text not null,
  status text not null default 'scheduled' check (status in ('scheduled','completed','overdue','cancelled')),
  doctor_recommendation text,
  completed_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 12. Patient Outcomes (used strictly for Mortality Analytics)
create table if not exists patient_outcomes (
  id uuid primary key default gen_random_uuid(),
  patient_type patient_population not null,
  patient_id uuid not null,
  outcome text not null check (outcome in ('recovered','improved','referred','under_treatment','deceased')),
  outcome_date date not null,
  recorded_cause_note text,
  jaundice_relation_status text not null default 'not_established' check (jaundice_relation_status in ('not_established','associated','ruled_out','under_review')),
  hospital_id uuid references hospitals(id),
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 13. Clinical Alerts
create table if not exists clinical_alerts (
  id uuid primary key default gen_random_uuid(),
  patient_type patient_population not null,
  patient_id uuid not null,
  priority text not null check (priority in ('routine','attention','urgent')),
  title text not null,
  reason text not null,
  trigger_metric text not null,
  trigger_value text not null,
  status text not null default 'open' check (status in ('open','acknowledged','resolved')),
  acknowledged_by uuid references auth.users(id),
  acknowledged_at timestamptz,
  action_taken text,
  created_at timestamptz not null default now()
);

-- 14. Notifications
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  role_target app_role,
  category text not null,
  title text not null,
  message text not null,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. Audit Logs
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  action text not null,
  table_name text not null,
  record_id text,
  summary text not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 16. Model Metadata Registry
create table if not exists model_metadata (
  id uuid primary key default gen_random_uuid(),
  population patient_population not null,
  model_name text not null,
  version text not null,
  algorithm text not null,
  api_endpoint text not null,
  metrics jsonb not null default '{}'::jsonb,
  feature_names jsonb not null default '[]'::jsonb,
  limitations text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Indexes for fast clinical lookup
create index if not exists idx_adult_labs_patient on adult_lab_records(patient_id, recorded_at desc);
create index if not exists idx_neo_meas_baby on neonatal_measurements(baby_id, age_hours asc);
create index if not exists idx_predictions_patient on predictions(patient_type, patient_id, created_at desc);
create index if not exists idx_alerts_status on clinical_alerts(status, priority);

-- Anonymized views for Research Analysts (NO names, phones, emails, addresses)
create or replace view v_anonymized_research_adult as
select
  encode(digest(p.id::text, 'sha256'), 'hex') as cohort_hash,
  p.age,
  p.gender,
  p.blood_group,
  p.hospital_id,
  p.status,
  p.symptoms,
  p.medical_history,
  p.is_demo,
  l.total_bilirubin,
  l.direct_bilirubin,
  l.indirect_bilirubin,
  l.alt,
  l.ast,
  l.alp,
  l.ggt,
  l.albumin,
  l.inr,
  l.creatinine,
  l.urea,
  o.outcome,
  o.outcome_date,
  o.jaundice_relation_status
from adult_patients p
left join lateral (
  select * from adult_lab_records r
  where r.patient_id = p.id
  order by r.recorded_at desc limit 1
) l on true
left join patient_outcomes o on o.patient_id = p.id and o.patient_type = 'adult';

create or replace view v_anonymized_research_neonatal as
select
  encode(digest(p.id::text, 'sha256'), 'hex') as cohort_hash,
  p.gender,
  p.birth_weight_g,
  p.gestational_age_weeks,
  p.delivery_type,
  p.blood_incompatibility,
  p.coombs_result,
  p.hospital_id,
  p.status,
  p.is_demo,
  m.age_hours,
  m.tsb_mg_dl,
  m.direct_bilirubin,
  m.tcb_mg_dl,
  m.dehydration_signs,
  m.infection_signs,
  o.outcome,
  o.outcome_date,
  o.jaundice_relation_status
from neonatal_patients p
left join lateral (
  select * from neonatal_measurements r
  where r.baby_id = p.id
  order by r.recorded_at desc limit 1
) m on true
left join patient_outcomes o on o.patient_id = p.id and o.patient_type = 'neonatal';

-- Enable Row Level Security on all tables
alter table hospitals enable row level security;
alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table adult_patients enable row level security;
alter table neonatal_patients enable row level security;
alter table adult_lab_records enable row level security;
alter table neonatal_measurements enable row level security;
alter table laboratory_reports enable row level security;
alter table predictions enable row level security;
alter table treatment_records enable row level security;
alter table follow_up_records enable row level security;
alter table patient_outcomes enable row level security;
alter table clinical_alerts enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;
alter table model_metadata enable row level security;

-- Core RLS Policies (Clinical staff vs Research Analyst PII isolation)
create policy "clinical_read_adult_patients" on adult_patients
  for select using (
    has_role(auth.uid(), 'admin') or has_role(auth.uid(), 'doctor') or has_role(auth.uid(), 'nurse')
  );
create policy "clinical_write_adult_patients" on adult_patients
  for all using (
    has_role(auth.uid(), 'admin') or has_role(auth.uid(), 'doctor') or has_role(auth.uid(), 'nurse')
  );

create policy "clinical_read_neonatal_patients" on neonatal_patients
  for select using (
    has_role(auth.uid(), 'admin') or has_role(auth.uid(), 'doctor') or has_role(auth.uid(), 'nurse')
  );
create policy "clinical_write_neonatal_patients" on neonatal_patients
  for all using (
    has_role(auth.uid(), 'admin') or has_role(auth.uid(), 'doctor') or has_role(auth.uid(), 'nurse')
  );

create policy "admin_audit_logs" on audit_logs
  for select using (has_role(auth.uid(), 'admin'));
create policy "authenticated_insert_audit" on audit_logs
  for insert with check (auth.uid() is not null);

create policy "authenticated_read_hospitals" on hospitals
  for select using (auth.uid() is not null);
create policy "admin_manage_hospitals" on hospitals
  for all using (has_role(auth.uid(), 'admin'));

create policy "own_profile_select" on profiles
  for select using (id = auth.uid() or has_role(auth.uid(), 'admin'));
create policy "own_profile_update" on profiles
  for update using (id = auth.uid() or has_role(auth.uid(), 'admin'));

-- Private Storage Bucket for Lab Reports
insert into storage.buckets (id, name, public)
values ('lab-reports', 'lab-reports', false)
on conflict (id) do nothing;
