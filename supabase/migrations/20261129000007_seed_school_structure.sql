INSERT INTO academic_years (name, is_active)
VALUES ('2026/2027', true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO grades (name)
VALUES
  ('Grade 1 - Primary'),
  ('Grade 2 - Primary'),
  ('Grade 3 - Primary'),
  ('Grade 4 - Primary'),
  ('Grade 5 - Primary'),
  ('Grade 6 - Primary'),
  ('Grade 7 - Prep'),
  ('Grade 8 - Prep'),
  ('Grade 9 - Prep'),
  ('Grade 10 - Secondary'),
  ('Grade 11 - Secondary'),
  ('Grade 12 - Secondary')
ON CONFLICT (name) DO NOTHING;

DO $$
DECLARE
  v_year_id UUID;
  v_grade RECORD;
  v_num TEXT;
BEGIN
  SELECT id INTO v_year_id FROM academic_years WHERE name = '2026/2027' LIMIT 1;

  FOR v_grade IN SELECT id, name FROM grades LOOP
    v_num := substring(v_grade.name FROM '\d+');
    IF v_num IS NOT NULL THEN
      INSERT INTO classes (name, grade_id, academic_year_id)
      VALUES
        (v_num || '-A', v_grade.id, v_year_id),
        (v_num || '-B', v_grade.id, v_year_id)
      ON CONFLICT (name, grade_id, academic_year_id) DO NOTHING;
    END IF;
  END LOOP;
END $$;
