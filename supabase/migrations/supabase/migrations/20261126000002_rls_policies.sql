CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_student ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE warnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "academic_years_read" ON academic_years FOR SELECT TO authenticated USING (true);
CREATE POLICY "academic_years_admin" ON academic_years FOR ALL TO authenticated USING (get_user_role() = 'admin');

CREATE POLICY "grades_read" ON grades FOR SELECT TO authenticated USING (true);
CREATE POLICY "grades_admin" ON grades FOR ALL TO authenticated USING (get_user_role() = 'admin');

CREATE POLICY "classes_read" ON classes FOR SELECT TO authenticated USING (true);
CREATE POLICY "classes_admin" ON classes FOR ALL TO authenticated USING (get_user_role() = 'admin');

CREATE POLICY "subjects_read" ON subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "subjects_admin" ON subjects FOR ALL TO authenticated USING (get_user_role() = 'admin');

CREATE POLICY "class_subjects_read" ON class_subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "class_subjects_admin" ON class_subjects FOR ALL TO authenticated USING (get_user_role() = 'admin');

CREATE POLICY "profiles_admin" ON profiles FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "profiles_self" ON profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles_teacher_read" ON profiles FOR SELECT TO authenticated USING (get_user_role() = 'teacher');
CREATE POLICY "profiles_parent_read_children" ON profiles FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = profiles.id)
);

CREATE POLICY "parent_student_admin" ON parent_student FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "parent_student_parent_read" ON parent_student FOR SELECT TO authenticated USING (parent_id = auth.uid());

CREATE POLICY "lessons_admin" ON lessons FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "lessons_teacher" ON lessons FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM class_subjects WHERE id = lessons.class_subject_id AND teacher_id = auth.uid())
);
CREATE POLICY "lessons_student_read" ON lessons FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM class_subjects cs
    JOIN profiles p ON p.class_id = cs.class_id
    WHERE cs.id = lessons.class_subject_id AND p.id = auth.uid()
  )
);
CREATE POLICY "lessons_parent_read" ON lessons FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM class_subjects cs
    JOIN profiles p ON p.class_id = cs.class_id
    JOIN parent_student ps ON ps.student_id = p.id
    WHERE cs.id = lessons.class_subject_id AND ps.parent_id = auth.uid()
  )
);

CREATE POLICY "assignments_admin" ON assignments FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "assignments_teacher" ON assignments FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM class_subjects WHERE id = assignments.class_subject_id AND teacher_id = auth.uid())
);
CREATE POLICY "assignments_student_read" ON assignments FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM class_subjects cs
    JOIN profiles p ON p.class_id = cs.class_id
    WHERE cs.id = assignments.class_subject_id AND p.id = auth.uid()
  )
);
CREATE POLICY "assignments_parent_read" ON assignments FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM class_subjects cs
    JOIN profiles p ON p.class_id = cs.class_id
    JOIN parent_student ps ON ps.student_id = p.id
    WHERE cs.id = assignments.class_subject_id AND ps.parent_id = auth.uid()
  )
);

CREATE POLICY "submissions_admin" ON submissions FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "submissions_student" ON submissions FOR ALL TO authenticated USING (student_id = auth.uid());
CREATE POLICY "submissions_teacher" ON submissions FOR ALL TO authenticated USING (
  EXISTS (
    SELECT 1 FROM assignments a
    JOIN class_subjects cs ON cs.id = a.class_subject_id
    WHERE a.id = submissions.assignment_id AND cs.teacher_id = auth.uid()
  )
);
CREATE POLICY "submissions_parent_read" ON submissions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = submissions.student_id)
);

CREATE POLICY "attendance_admin" ON attendance FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "attendance_teacher" ON attendance FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM class_subjects WHERE id = attendance.class_subject_id AND teacher_id = auth.uid())
);
CREATE POLICY "attendance_student_read" ON attendance FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY "attendance_parent_read" ON attendance FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = attendance.student_id)
);

CREATE POLICY "student_grades_admin" ON student_grades FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "student_grades_teacher" ON student_grades FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM class_subjects WHERE id = student_grades.class_subject_id AND teacher_id = auth.uid())
);
CREATE POLICY "student_grades_student_read" ON student_grades FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY "student_grades_parent_read" ON student_grades FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = student_grades.student_id)
);

CREATE POLICY "fees_admin" ON fees FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "fees_parent_read" ON fees FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = fees.student_id)
);
CREATE POLICY "fees_parent_update" ON fees FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = fees.student_id)
);

CREATE POLICY "warnings_admin" ON warnings FOR ALL TO authenticated USING (get_user_role() = 'admin');
CREATE POLICY "warnings_teacher_insert" ON warnings FOR INSERT TO authenticated WITH CHECK (
  get_user_role() = 'teacher' AND sender_id = auth.uid()
);
CREATE POLICY "warnings_teacher_read" ON warnings FOR SELECT TO authenticated USING (
  get_user_role() = 'teacher' AND sender_id = auth.uid()
);
CREATE POLICY "warnings_parent_read" ON warnings FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = warnings.student_id)
);
CREATE POLICY "warnings_parent_update" ON warnings FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM parent_student WHERE parent_id = auth.uid() AND student_id = warnings.student_id)
);
