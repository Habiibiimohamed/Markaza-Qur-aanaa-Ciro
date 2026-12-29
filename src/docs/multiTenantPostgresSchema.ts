export const MULTI_TENANT_POSTGRES_SCHEMA_SQL = `-- ============================================================================
-- AL-FURQAN / MARKAZA QUR'AANAA — MULTI-TENANT POSTGRESQL SCHEMA & RLS
-- Tenant Isolation: organization_id + branch_id FKs + Row-Level Security
-- Covers: Tenancy, Identity & RBAC, Academics & Content, Operations
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper functions reading JWT / session claims
CREATE OR REPLACE FUNCTION app.current_org_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.organization_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app.current_branch_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.branch_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app.current_user_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

-- ============================================================================
-- 1. TENANCY
-- ============================================================================
CREATE TABLE organizations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text NOT NULL UNIQUE,
  name              text NOT NULL,
  default_language  text NOT NULL DEFAULT 'om' CHECK (default_language IN ('om','en','ar')),
  default_currency  text NOT NULL DEFAULT 'ETB' CHECK (default_currency IN ('ETB','USD','SAR','EUR')),
  logo_url          text,
  status            text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE branches (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code              text NOT NULL,
  name              text NOT NULL,
  city              text NOT NULL,
  country           text NOT NULL,
  timezone          text NOT NULL DEFAULT 'Africa/Addis_Ababa',
  calendar_system   text NOT NULL DEFAULT 'ethiopian_hijri_gregorian',
  currency          text NOT NULL DEFAULT 'ETB' CHECK (currency IN ('ETB','USD','SAR','EUR')),
  delivery_mode     text NOT NULL DEFAULT 'hybrid' CHECK (delivery_mode IN ('in_person','online','hybrid')),
  phone             text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

CREATE TABLE domains (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE SET NULL,
  hostname          text NOT NULL UNIQUE,
  is_primary        boolean NOT NULL DEFAULT false,
  ssl_verified      boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE themes (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE CASCADE,
  primary_hex       text NOT NULL DEFAULT '#0B2545',
  accent_hex        text NOT NULL DEFAULT '#C8A44D',
  surface_hex       text NOT NULL DEFAULT '#F2F5F9',
  font_family       text NOT NULL DEFAULT 'Plus Jakarta Sans',
  rtl_default       boolean NOT NULL DEFAULT false,
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. IDENTITY & RBAC
-- ============================================================================
CREATE TABLE users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email             text NOT NULL,
  password_hash     text NOT NULL,
  full_name         text NOT NULL,
  arabic_name       text,
  title             text, -- Ustaz, Ustaazah, Sheikh, Dr.
  phone             text,
  dob               date,
  avatar_url        text,
  profile_photo_id  text,
  preferred_lang    text NOT NULL DEFAULT 'om' CHECK (preferred_lang IN ('om','en','ar')),
  mfa_enabled       boolean NOT NULL DEFAULT false,
  must_reset_pw     boolean NOT NULL DEFAULT false,
  status            text NOT NULL DEFAULT 'active' CHECK (status IN ('pending','active','suspended')),
  created_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, email)
);

CREATE TABLE roles (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid REFERENCES organizations(id) ON DELETE CASCADE,
  code              text NOT NULL, -- super_admin, branch_admin, teacher, student, parent
  label             text NOT NULL,
  UNIQUE (organization_id, code)
);

CREATE TABLE permissions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code              text NOT NULL UNIQUE, -- e.g. courses.write, billing.read, hifz.log
  description       text NOT NULL
);

CREATE TABLE role_permissions (
  role_id           uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id     uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_branch_assignments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id           uuid NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  is_primary        boolean NOT NULL DEFAULT false,
  assigned_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, user_id, role_id)
);

-- ============================================================================
-- 3. ACADEMICS & CONTENT
-- ============================================================================
CREATE TABLE courses (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  teacher_id        uuid REFERENCES users(id) ON DELETE SET NULL,
  title_om          text NOT NULL,
  title_en          text NOT NULL,
  title_ar          text,
  delivery_mode     text NOT NULL DEFAULT 'hybrid' CHECK (delivery_mode IN ('in_person','online','hybrid')),
  price_amount      numeric(12,2) NOT NULL DEFAULT 0,
  price_currency    text NOT NULL DEFAULT 'ETB' CHECK (price_currency IN ('ETB','USD','SAR','EUR')),
  status            text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE enrollments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  course_id         uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status            text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','waitlisted','completed','withdrawn')),
  enrolled_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, student_id)
);

CREATE TABLE live_sessions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  course_id         uuid REFERENCES courses(id) ON DELETE SET NULL,
  teacher_id        uuid REFERENCES users(id) ON DELETE SET NULL,
  title             text NOT NULL,
  starts_at         timestamptz NOT NULL,
  ends_at           timestamptz NOT NULL,
  timezone          text NOT NULL,
  meeting_url       text,
  gcal_event_id     text,
  status            text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','completed','cancelled'))
);

CREATE TABLE recordings (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  course_id         uuid REFERENCES courses(id) ON DELETE SET NULL,
  topic             text,
  title             text NOT NULL,
  video_url         text NOT NULL,
  drive_file_id     text,
  published_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE books (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE SET NULL,
  title_om          text NOT NULL,
  title_en          text NOT NULL,
  author            text,
  category          text NOT NULL,
  grade_level       text,
  file_url          text NOT NULL,
  drive_backup_id   text,
  published         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cms_sections (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE CASCADE,
  section_key       text NOT NULL, -- hero, about, vision, values, admissions, contact, stats
  locale            text NOT NULL CHECK (locale IN ('om','en','ar')),
  payload_json      jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, branch_id, section_key, locale)
);

-- ============================================================================
-- 4. OPERATIONS (ADMISSIONS, COMMS, FINANCE, HIFZ, AUDIT)
-- ============================================================================
CREATE TABLE admissions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  application_no    text NOT NULL UNIQUE,
  applicant_name    text NOT NULL,
  guardian_name     text,
  phone             text NOT NULL,
  email             text,
  program_interest  text[] NOT NULL DEFAULT '{}',
  interview_at      timestamptz,
  gcal_event_id     text,
  status            text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','waitlisted')),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE messages (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE SET NULL,
  sender_name       text NOT NULL,
  contact_info      text NOT NULL,
  topic             text NOT NULL,
  body              text NOT NULL,
  status            text NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewed','archived')),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE announcements (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE SET NULL,
  title             text NOT NULL,
  body              text NOT NULL,
  author_id         uuid REFERENCES users(id) ON DELETE SET NULL,
  published         boolean NOT NULL DEFAULT false,
  published_at      timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE invoices (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  student_id        uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  currency          text NOT NULL CHECK (currency IN ('ETB','USD','SAR','EUR')),
  amount            numeric(12,2) NOT NULL CHECK (amount >= 0),
  discount_pct      numeric(5,2) NOT NULL DEFAULT 0 CHECK (discount_pct BETWEEN 0 AND 100),
  installment_plan  text,
  due_date          date NOT NULL,
  status            text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','partial','paid','overdue','scholarship'))
);

CREATE TABLE hifz_logs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  student_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teacher_id        uuid REFERENCES users(id) ON DELETE SET NULL,
  log_date          date NOT NULL DEFAULT CURRENT_DATE,
  sabaq             text NOT NULL, -- new memorization
  sabqi             text,          -- recent review
  manzil            text,          -- long-term review
  grade             text,
  parent_notified   boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id                bigserial PRIMARY KEY,
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  branch_id         uuid REFERENCES branches(id) ON DELETE SET NULL,
  actor_user_id     uuid REFERENCES users(id) ON DELETE SET NULL,
  action            text NOT NULL,
  entity_type       text NOT NULL,
  entity_id         text,
  metadata          jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. ROW-LEVEL SECURITY (STRICT TENANT ISOLATION)
-- ============================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'branches','domains','themes','users','user_branch_assignments',
    'courses','enrollments','live_sessions','recordings','books',
    'cms_sections','admissions','messages','announcements',
    'invoices','hifz_logs','audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I
       USING (organization_id = app.current_org_id())
       WITH CHECK (organization_id = app.current_org_id());',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Additional branch-level guard on academic & operations tables
CREATE POLICY branch_scope_courses ON courses
  USING (
    organization_id = app.current_org_id()
    AND (app.current_branch_id() IS NULL OR branch_id = app.current_branch_id())
  );

CREATE POLICY branch_scope_admissions ON admissions
  USING (
    organization_id = app.current_org_id()
    AND (app.current_branch_id() IS NULL OR branch_id = app.current_branch_id())
  );

CREATE POLICY branch_scope_hifz ON hifz_logs
  USING (
    organization_id = app.current_org_id()
    AND (app.current_branch_id() IS NULL OR branch_id = app.current_branch_id())
  );

-- Performance indexes
CREATE INDEX idx_branches_org ON branches(organization_id);
CREATE INDEX idx_courses_org_branch ON courses(organization_id, branch_id);
CREATE INDEX idx_admissions_org_status ON admissions(organization_id, status);
CREATE INDEX idx_hifz_student_date ON hifz_logs(student_id, log_date DESC);
CREATE INDEX idx_audit_org_created ON audit_logs(organization_id, created_at DESC);
`;
