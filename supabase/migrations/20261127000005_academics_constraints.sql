CREATE UNIQUE INDEX IF NOT EXISTS idx_academic_years_name ON academic_years (name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_grades_name ON grades (name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_classes_unique ON classes (name, grade_id, academic_year_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subjects_unique ON subjects (name, grade_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_class_subjects_unique ON class_subjects (class_id, subject_id);
