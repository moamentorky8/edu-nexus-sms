export type UserRole =
  | "super_admin"
  | "admin"
  | "teacher"
  | "student"
  | "parent";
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
        Relationships: [
          {
            foreignKeyName: "classes_grade_id_fkey";
            columns: ["grade_id"];
            isOneToOne: false;
            referencedRelation: "grades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "classes_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
        ];
      };
      subjects: {
        Row: {
          id: string;
          code: string | null;
          name: string;
          stage: string | null;
          track: string | null;
          is_graded: boolean | null;
          grade_id: string | null;
        };
        Insert: {
          id?: string;
          code?: string | null;
          name: string;
          stage?: string | null;
          track?: string | null;
          is_graded?: boolean | null;
          grade_id?: string | null;
        };
        Update: {
          id?: string;
          code?: string | null;
          name?: string;
          stage?: string | null;
          track?: string | null;
          is_graded?: boolean | null;
          grade_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "subjects_grade_id_fkey";
            columns: ["grade_id"];
            isOneToOne: false;
            referencedRelation: "grades";
            referencedColumns: ["id"];
          },
        ];
      };
      grade_subjects: {
        Row: {
          id: string;
          grade_id: string;
          subject_id: string;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          grade_id: string;
          subject_id: string;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          grade_id?: string;
          subject_id?: string;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "grade_subjects_grade_id_fkey";
            columns: ["grade_id"];
            isOneToOne: false;
            referencedRelation: "grades";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grade_subjects_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          phone: string | null;
          class_id: string | null;
          permissions: string[] | null;
          is_suspended: boolean | null;
          created_at: string | null;
        };
        Insert: {
          id: string;
          full_name: string;
          role: UserRole;
          phone?: string | null;
          class_id?: string | null;
          permissions?: string[] | null;
          is_suspended?: boolean | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          phone?: string | null;
          class_id?: string | null;
          permissions?: string[] | null;
          is_suspended?: boolean | null;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "parent_student_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "parent_student_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "class_subjects_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_subjects_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_subjects_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "lessons_class_subject_id_fkey";
            columns: ["class_subject_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "assignments_class_subject_id_fkey";
            columns: ["class_subject_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "attendance_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_class_subject_id_fkey";
            columns: ["class_subject_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "student_grades_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_grades_class_subject_id_fkey";
            columns: ["class_subject_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id"];
          },
        ];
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
      tuition_payments: {
        Row: {
          id: string;
          student_id: string;
          academic_year: string;
          fee_type: string | null;
          total_amount: number;
          paid_amount: number;
          remaining_amount: number | null;
          status: string;
          payment_method: string | null;
          payment_date: string | null;
          notes: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          student_id: string;
          academic_year: string;
          fee_type?: string | null;
          total_amount: number;
          paid_amount?: number;
          remaining_amount?: number | null;
          status?: string;
          payment_method?: string | null;
          payment_date?: string | null;
          notes?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string;
          academic_year?: string;
          fee_type?: string | null;
          total_amount?: number;
          paid_amount?: number;
          remaining_amount?: number | null;
          status?: string;
          payment_method?: string | null;
          payment_date?: string | null;
          notes?: string | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_email: string | null;
          action: string;
          target_user_id: string | null;
          target_email: string | null;
          details: Json | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          actor_email?: string | null;
          action: string;
          target_user_id?: string | null;
          target_email?: string | null;
          details?: Json | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          actor_email?: string | null;
          action?: string;
          target_user_id?: string | null;
          target_email?: string | null;
          details?: Json | null;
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
