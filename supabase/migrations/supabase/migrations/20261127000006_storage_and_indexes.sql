INSERT INTO storage.buckets (id, name, public)
VALUES
  ('lessons-files', 'lessons-files', false),
  ('assignments-submissions', 'assignments-submissions', false),
  ('fee-receipts', 'fee-receipts', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "lessons_files_read" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'lessons-files');

CREATE POLICY "lessons_files_write" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'lessons-files' AND (has_permission('manage_lessons') OR has_permission('manage_assignments')));

CREATE POLICY "lessons_files_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'lessons-files' AND (has_permission('manage_lessons') OR has_permission('manage_assignments')));

CREATE POLICY "assignments_submissions_read" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'assignments-submissions');

CREATE POLICY "assignments_submissions_write" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'assignments-submissions');

CREATE POLICY "assignments_submissions_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'assignments-submissions' AND (has_permission('manage_assignments') OR owner = auth.uid()));

CREATE POLICY "fee_receipts_read" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'fee-receipts' AND (has_permission('manage_fees') OR owner = auth.uid()));

CREATE POLICY "fee_receipts_write" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'fee-receipts' AND (get_user_role() = 'parent' OR has_permission('manage_fees')));

CREATE INDEX IF NOT EXISTS idx_profiles_class_id ON profiles (class_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_teacher_id ON class_subjects (teacher_id);
CREATE INDEX IF NOT EXISTS idx_lessons_class_subject_id ON lessons (class_subject_id);
CREATE INDEX IF NOT EXISTS idx_assignments_class_subject_id ON assignments (class_subject_id);
CREATE INDEX IF NOT EXISTS idx_attendance_class_subject_id ON attendance (class_subject_id);
CREATE INDEX IF NOT EXISTS idx_student_grades_class_subject_id ON student_grades (class_subject_id);
