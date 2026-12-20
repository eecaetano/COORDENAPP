CREATE TABLE IF NOT EXISTS teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(full_name) BETWEEN 2 AND 160),
  role text NOT NULL DEFAULT 'teacher' CHECK (role IN ('teacher', 'coordination', 'admin')),
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  session_version integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  stage_id text NOT NULL CHECK (stage_id IN ('EFAF', 'MEDIO', 'TECNICO')),
  stage_label text NOT NULL,
  class_label text NOT NULL,
  subject_label text NOT NULL,
  drive_path text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, stage_id, class_label, subject_label)
);

CREATE TABLE IF NOT EXISTS login_guards (
  teacher_id uuid PRIMARY KEY REFERENCES teachers(id) ON DELETE CASCADE,
  failure_count integer NOT NULL DEFAULT 0,
  blocked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plan_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id),
  stage_id text NOT NULL CHECK (stage_id IN ('EFAF', 'MEDIO', 'TECNICO')),
  stage_label text NOT NULL,
  class_label text NOT NULL,
  subject_label text NOT NULL,
  original_name text NOT NULL,
  drive_file_id text,
  drive_file_url text,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'received', 'failed')),
  error_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz
);

CREATE TABLE IF NOT EXISTS plan_drafts (
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  assignment_id uuid NOT NULL REFERENCES teacher_assignments(id) ON DELETE CASCADE,
  content jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (teacher_id, assignment_id)
);

CREATE INDEX IF NOT EXISTS plan_submissions_teacher_created_idx ON plan_submissions (teacher_id, created_at DESC);
CREATE INDEX IF NOT EXISTS plan_submissions_created_idx ON plan_submissions (created_at DESC);
