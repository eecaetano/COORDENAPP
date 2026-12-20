DROP TABLE IF EXISTS login_guards;
ALTER TABLE teachers DROP COLUMN IF EXISTS cpf_lookup;
ALTER TABLE teachers DROP COLUMN IF EXISTS cpf_cipher;
CREATE TABLE IF NOT EXISTS login_guards (
  teacher_id uuid PRIMARY KEY REFERENCES teachers(id) ON DELETE CASCADE,
  failure_count integer NOT NULL DEFAULT 0,
  blocked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
