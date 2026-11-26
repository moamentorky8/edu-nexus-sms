CREATE OR REPLACE FUNCTION has_permission(perm TEXT)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND (role = 'admin' OR perm = ANY(permissions))
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE POLICY "academic_years_perm" ON academic_years FOR ALL TO authenticated USING (has_permission('manage_academics'));
CREATE POLICY "grades_perm" ON grades FOR ALL TO authenticated USING (has_permission('manage_academics'));
CREATE POLICY "classes_perm" ON classes FOR ALL TO authenticated USING (has_permission('manage_academics'));
CREATE POLICY "subjects_perm" ON subjects FOR ALL TO authenticated USING (has_permission('manage_academics'));
CREATE POLICY "class_subjects_perm" ON class_subjects FOR ALL TO authenticated USING (has_permission('manage_academics'));

CREATE POLICY "profiles_perm" ON profiles FOR ALL TO authenticated USING (has_permission('manage_users'));
CREATE POLICY "parent_student_perm" ON parent_student FOR ALL TO authenticated USING (has_permission('manage_users'));

CREATE POLICY "fees_perm" ON fees FOR ALL TO authenticated USING (has_permission('manage_fees'));
CREATE POLICY "student_grades_perm" ON student_grades FOR ALL TO authenticated USING (has_permission('manage_grades'));
CREATE POLICY "attendance_perm" ON attendance FOR ALL TO authenticated USING (has_permission('manage_attendance'));
CREATE POLICY "lessons_perm" ON lessons FOR ALL TO authenticated USING (has_permission('manage_lessons'));
CREATE POLICY "assignments_perm" ON assignments FOR ALL TO authenticated USING (has_permission('manage_assignments'));
CREATE POLICY "submissions_perm" ON submissions FOR ALL TO authenticated USING (has_permission('manage_assignments'));
CREATE POLICY "warnings_perm" ON warnings FOR ALL TO authenticated USING (has_permission('send_warnings'));
