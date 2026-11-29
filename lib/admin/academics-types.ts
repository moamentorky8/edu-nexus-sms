export type SubjectStage = "All" | "Primary" | "Preparatory" | "Secondary";
export type SubjectTrack = "General" | "Science" | "Arts";

export interface AcademicYearItem {
  id: string;
  name: string;
  is_active: boolean;
}

export interface GradeItem {
  id: string;
  name: string;
}

export interface ClassItem {
  id: string;
  name: string;
  grade_id: string | null;
  academic_year_id: string | null;
  grade_name: string;
  academic_year_name: string;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  stage: SubjectStage;
  track: SubjectTrack;
  is_graded: boolean;
  grade_ids: string[];
}

export interface GradeSubjectLinkItem {
  id: string;
  grade_id: string;
  subject_id: string;
}

export interface ClassSubjectItem {
  id: string;
  class_id: string | null;
  subject_id: string | null;
  teacher_id: string | null;
  class_name: string;
  grade_name: string;
  subject_name: string;
  subject_code: string;
  is_graded: boolean;
  teacher_name: string;
}

export interface TeacherOption {
  id: string;
  full_name: string;
}

export interface FeedbackMessage {
  type: "success" | "error";
  message: string;
}
