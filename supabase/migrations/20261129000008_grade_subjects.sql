ALTER TABLE subjects
  ADD COLUMN IF NOT EXISTS code TEXT,
  ADD COLUMN IF NOT EXISTS stage TEXT NOT NULL DEFAULT 'All',
  ADD COLUMN IF NOT EXISTS track TEXT NOT NULL DEFAULT 'General',
  ADD COLUMN IF NOT EXISTS is_graded BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_subjects_code_unique
  ON subjects (UPPER(code))
  WHERE code IS NOT NULL;

CREATE TABLE IF NOT EXISTS grade_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (grade_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_grade_subjects_grade_id
  ON grade_subjects (grade_id);

CREATE INDEX IF NOT EXISTS idx_grade_subjects_subject_id
  ON grade_subjects (subject_id);

ALTER TABLE grade_subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "grade_subjects_read" ON grade_subjects;
CREATE POLICY "grade_subjects_read"
  ON grade_subjects
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "grade_subjects_admin" ON grade_subjects;
CREATE POLICY "grade_subjects_admin"
  ON grade_subjects
  FOR ALL
  TO authenticated
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "grade_subjects_perm" ON grade_subjects;
CREATE POLICY "grade_subjects_perm"
  ON grade_subjects
  FOR ALL
  TO authenticated
  USING (has_permission('manage_academics'))
  WITH CHECK (has_permission('manage_academics'));
