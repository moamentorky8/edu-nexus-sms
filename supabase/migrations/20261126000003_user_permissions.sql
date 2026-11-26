ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS permissions TEXT[] DEFAULT '{}';

UPDATE profiles
SET permissions = ARRAY[
  'manage_users',
  'manage_academics',
  'manage_fees',
  'manage_grades',
  'manage_attendance',
  'manage_lessons',
  'manage_assignments',
  'send_warnings'
]
WHERE role = 'admin';
