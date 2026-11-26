export type UserRole = "admin" | "teacher" | "student" | "parent";
export type AttendanceStatus = "present" | "absent" | "late";
export type FeeStatus = "unpaid" | "pending_review" | "paid" | "partial";
export type WarningSeverity = "note" | "warning" | "summon";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      academic_years: {
        Row: {
          id: string;
          name: string;
          is_active: boolean | null;
        };
        Insert: {
          id?: string;
          name: string;
          is_active?: boolean | null;
        };
        Update: {
          id?: string;
          name?: string;
          is_active?: boolean | null;
        };
        Relationships: [];
      };
      grades: {
        Row: {
          id: string;
          name: string;
        };
        Insert: {
          id?: string;
          name: string;
        };
        Update: {
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      classes: {
        Row: {
          id: string;
          name: string;
          grade_id: string | null;
          academic_year_id: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          grade_id?: string | null;
          academic_year_id?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          grade_id?: string | null;
          academic_year_id?: string | null;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          name: string;
          grade_id: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          grade_id?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          grade_id?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          phone: string | null;
          class_id: string | null;
          permissions: string[] | null;
          created_at: string | null;
        };
        Insert: {
          id: string;
          full_name: string;
          role: UserRole;
          phone?: string | null;
          class_id?: string | null;
          permissions?: string[] | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          phone?: string | null;
          class_id?: string | null;
          permissions?: string[] | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
      parent_student: {
        Row: {
          parent_id: string;
          student_id: string;
        };
        Insert: {
          parent_id: string;
          student_id: string;
        };
        Update: {
          parent_id?: string;
          student_id?: string;
        };
        Relationships: [];
      };
      class_subjects: {
        Row: {
          id: string;
          class_id: string | null;
          subject_id: string | null;
          teacher_id: string | null;
        };
        Insert: {
          id?: string;
          class_id?: string | null;
          subject_id?: string | null;
          teacher_id?: string | null;
        };
        Update: {
          id?: string;
          class_id?: string | null;
          subject_id?: string | null;
          teacher_id?: string | null;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          class_subject_id: string | null;
          title: string;
          description: string | null;
          video_url: string | null;
          file_url: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          class_subject_id?: string | null;
          title: string;
          description?: string | null;
          video_url?: string | null;
          file_url?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          class_subject_id?: string | null;
          title?: string;
          description?: string | null;
          video_url?: string | null;
          file_url?: string | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string;
          class_subject_id: string | null;
          title: string;
          description: string | null;
          file_url: string | null;
          deadline: string;
          max_score: number | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          class_subject_id?: string | null;
          title: string;
          description?: string | null;
          file_url?: string | null;
          deadline: string;
          max_score?: number | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          class_subject_id?: string | null;
          title?: string;
          description?: string | null;
          file_url?: string | null;
          deadline?: string;
          max_score?: number | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
      submissions: {
        Row: {
          id: string;
          assignment_id: string | null;
          student_id: string | null;
          file_url: string;
          score: number | null;
          feedback: string | null;
          submitted_at: string | null;
        };
        Insert: {
          id?: string;
          assignment_id?: string | null;
          student_id?: string | null;
          file_url: string;
          score?: number | null;
          feedback?: string | null;
          submitted_at?: string | null;
        };
        Update: {
          id?: string;
          assignment_id?: string | null;
          student_id?: string | null;
          file_url?: string;
          score?: number | null;
          feedback?: string | null;
          submitted_at?: string | null;
        };
        Relationships: [];
      };
      attendance: {
        Row: {
          id: string;
          student_id: string | null;
          class_subject_id: string | null;
          date: string;
          session_number: number;
          status: AttendanceStatus;
          note: string | null;
        };
        Insert: {
          id?: string;
          student_id?: string | null;
          class_subject_id?: string | null;
          date?: string;
          session_number: number;
          status?: AttendanceStatus;
          note?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string | null;
          class_subject_id?: string | null;
          date?: string;
          session_number?: number;
          status?: AttendanceStatus;
          note?: string | null;
        };
        Relationships: [];
      };
      student_grades: {
        Row: {
          id: string;
          student_id: string | null;
          class_subject_id: string | null;
          coursework: number | null;
          midterm: number | null;
          final_exam: number | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          student_id?: string | null;
          class_subject_id?: string | null;
          coursework?: number | null;
          midterm?: number | null;
          final_exam?: number | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string | null;
          class_subject_id?: string | null;
          coursework?: number | null;
          midterm?: number | null;
          final_exam?: number | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      fees: {
        Row: {
          id: string;
          student_id: string | null;
          academic_year_id: string | null;
          title: string;
          total_amount: number;
          paid_amount: number | null;
          status: FeeStatus | null;
          receipt_url: string | null;
          due_date: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          student_id?: string | null;
          academic_year_id?: string | null;
          title: string;
          total_amount: number;
          paid_amount?: number | null;
          status?: FeeStatus | null;
          receipt_url?: string | null;
          due_date?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string | null;
          academic_year_id?: string | null;
          title?: string;
          total_amount?: number;
          paid_amount?: number | null;
          status?: FeeStatus | null;
          receipt_url?: string | null;
          due_date?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      warnings: {
        Row: {
          id: string;
          student_id: string | null;
          sender_id: string | null;
          title: string;
          message: string;
          severity: WarningSeverity | null;
          is_read: boolean | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          student_id?: string | null;
          sender_id?: string | null;
          title: string;
          message: string;
          severity?: WarningSeverity | null;
          is_read?: boolean | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string | null;
          sender_id?: string | null;
          title?: string;
          message?: string;
          severity?: WarningSeverity | null;
          is_read?: boolean | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_user_role: {
        Args: Record<string, never>;
        Returns: UserRole;
      };
    };
    Enums: {
      user_role: UserRole;
      attendance_status: AttendanceStatus;
      fee_status: FeeStatus;
      warning_severity: WarningSeverity;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
