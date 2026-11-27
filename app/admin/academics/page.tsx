import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import { AcademicsClient } from "@/components/admin/academics/AcademicsClient";
import type {
  AcademicYearItem,
  ClassItem,
  ClassSubjectItem,
  GradeItem,
  SubjectItem,
  TeacherOption,
} from "@/lib/admin/academics-types";

export const dynamic = "force-dynamic";

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default async function AdminAcademicsPage() {
  await requirePermissionOrRedirect("manage_academics");
  const supabase = await createClient();

  const [
    yearsRes,
    gradesRes,
    classesRes,
    subjectsRes,
    classSubjectsRes,
    teachersRes,
  ] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id, name, is_active")
      .order("is_active", { ascending: false })
      .order("name", { ascending: true }),
    supabase
      .from("grades")
      .select("id, name")
      .order("name", { ascending: true }),
    supabase
      .from("classes")
      .select(
        "id, name, grade_id, academic_year_id, grades(id, name), academic_years(id, name)"
      )
      .order("name", { ascending: true }),
    supabase
      .from("subjects")
      .select("id, name, grade_id, grades(id, name)")
      .order("name", { ascending: true }),
    supabase
      .from("class_subjects")
      .select(
        "id, class_id, subject_id, teacher_id, classes(id, name, grades(id, name)), subjects(id, name), profiles(id, full_name)"
      ),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "teacher")
      .order("full_name", { ascending: true }),
  ]);

  const queryErrors = [
    yearsRes.error,
    gradesRes.error,
    classesRes.error,
    subjectsRes.error,
    classSubjectsRes.error,
    teachersRes.error,
  ].filter(Boolean);

  if (queryErrors.length > 0) {
    logServerError("adminAcademicsPage.fetch", queryErrors[0]);
  }

  const years: AcademicYearItem[] = (yearsRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    is_active: Boolean(row.is_active),
  }));

  const grades: GradeItem[] = (gradesRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
  }));

  const classes: ClassItem[] = (classesRes.data ?? []).map((row) => {
    const gradeRel = unwrapRelation(row.grades);
    const yearRel = unwrapRelation(row.academic_years);

    return {
      id: row.id,
      name: row.name,
      grade_id: row.grade_id,
      academic_year_id: row.academic_year_id,
      grade_name: gradeRel?.name ?? "—",
      academic_year_name: yearRel?.name ?? "—",
    };
  });

  const subjects: SubjectItem[] = (subjectsRes.data ?? []).map((row) => {
    const gradeRel = unwrapRelation(row.grades);

    return {
      id: row.id,
      name: row.name,
      grade_id: row.grade_id,
      grade_name: gradeRel?.name ?? "—",
    };
  });

  const classSubjects: ClassSubjectItem[] = (classSubjectsRes.data ?? []).map(
    (row) => {
      const classRel = unwrapRelation(row.classes);
      const gradeRel = unwrapRelation(classRel?.grades);
      const subjectRel = unwrapRelation(row.subjects);
      const teacherRel = unwrapRelation(row.profiles);

      return {
        id: row.id,
        class_id: row.class_id,
        subject_id: row.subject_id,
        teacher_id: row.teacher_id,
        class_name: classRel?.name ?? "—",
        grade_name: gradeRel?.name ?? "—",
        subject_name: subjectRel?.name ?? "—",
        teacher_name: teacherRel?.full_name ?? "غير معين",
      };
    }
  );

  const teachers: TeacherOption[] = (teachersRes.data ?? []).map((row) => ({
    id: row.id,
    full_name: row.full_name,
  }));

  return (
    <AcademicsClient
      years={years}
      grades={grades}
      classes={classes}
      subjects={subjects}
      classSubjects={classSubjects}
      teachers={teachers}
    />
  );
}
