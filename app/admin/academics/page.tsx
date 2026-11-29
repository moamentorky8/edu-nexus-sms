import { createClient } from "@/lib/supabase/server";
import { fetchGradeSubjectPairs } from "@/lib/academics/grade-subjects";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import {
  compareClassesNaturally,
  compareGradesNaturally,
  normalizeSubjectStage,
  normalizeSubjectTrack,
} from "@/lib/utils/academics";
import { AcademicsClient } from "@/components/admin/academics/AcademicsClient";
import type {
  AcademicYearItem,
  ClassItem,
  ClassSubjectItem,
  GradeItem,
  SubjectItem,
  SubjectStage,
  SubjectTrack,
  TeacherOption,
} from "@/lib/admin/academics-types";

export const dynamic = "force-dynamic";

const SUBJECT_STAGE_ORDER: Record<SubjectStage, number> = {
  All: 1,
  Primary: 2,
  Preparatory: 3,
  Secondary: 4,
};

const SUBJECT_TRACK_ORDER: Record<SubjectTrack, number> = {
  General: 1,
  Science: 2,
  Arts: 3,
};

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
    gradeSubjectsRes,
    classSubjectsRes,
    teachersRes,
  ] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id, name, is_active")
      .order("is_active", { ascending: false })
      .order("name", { ascending: true }),
    supabase.from("grades").select("id, name"),
    supabase
      .from("classes")
      .select(
        "id, name, grade_id, academic_year_id, grades(id, name), academic_years(id, name)"
      ),
    supabase
      .from("subjects")
      .select("id, code, name, stage, track, is_graded")
      .order("name", { ascending: true }),
    fetchGradeSubjectPairs(supabase),
    supabase
      .from("class_subjects")
      .select(
        "id, class_id, subject_id, teacher_id, classes(id, name, grades(id, name)), subjects(id, code, name, is_graded), profiles(id, full_name)"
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

  const grades: GradeItem[] = (gradesRes.data ?? [])
    .map((row) => ({
      id: row.id,
      name: row.name,
    }))
    .sort((a, b) => compareGradesNaturally(a.name, b.name));

  const classes: ClassItem[] = (classesRes.data ?? [])
    .map((row) => {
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
    })
    .sort((a, b) =>
      compareClassesNaturally(
        { gradeName: a.grade_name, className: a.name },
        { gradeName: b.grade_name, className: b.name }
      )
    );

  const gradeIdsBySubjectId = new Map<string, string[]>();
  for (const link of gradeSubjectsRes.rows) {
    const list = gradeIdsBySubjectId.get(link.subject_id) ?? [];
    list.push(link.grade_id);
    gradeIdsBySubjectId.set(link.subject_id, list);
  }

  const subjects: SubjectItem[] = (subjectsRes.data ?? [])
    .map((row) => ({
      id: row.id,
      code: row.code ?? "",
      name: row.name,
      stage: normalizeSubjectStage(row.stage),
      track: normalizeSubjectTrack(row.track),
      is_graded: row.is_graded ?? true,
      grade_ids: gradeIdsBySubjectId.get(row.id) ?? [],
    }))
    .sort((a, b) => {
      const stageCmp = SUBJECT_STAGE_ORDER[a.stage] - SUBJECT_STAGE_ORDER[b.stage];
      if (stageCmp !== 0) return stageCmp;
      const trackCmp = SUBJECT_TRACK_ORDER[a.track] - SUBJECT_TRACK_ORDER[b.track];
      if (trackCmp !== 0) return trackCmp;
      return a.name.localeCompare(b.name, "en");
    });

  const classSubjects: ClassSubjectItem[] = (classSubjectsRes.data ?? [])
    .map((row) => {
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
        subject_code: subjectRel?.code ?? "",
        is_graded: subjectRel?.is_graded ?? true,
        teacher_name: teacherRel?.full_name ?? "غير معين",
      };
    })
    .sort((a, b) => {
      const clsCmp = compareClassesNaturally(
        { gradeName: a.grade_name, className: a.class_name },
        { gradeName: b.grade_name, className: b.class_name }
      );
      return clsCmp !== 0
        ? clsCmp
        : a.subject_name.localeCompare(b.subject_name, "en");
    });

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
      gradeSubjectsAvailable={gradeSubjectsRes.available}
    />
  );
}
