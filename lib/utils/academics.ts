import type { SubjectStage, SubjectTrack } from "@/lib/admin/academics-types";

export type SchoolStageKey = "primary" | "prep" | "secondary" | "other";
export type StageFilterKey = "all" | "primary" | "prep" | "secondary";

export const STAGE_LABELS_AR: Record<SchoolStageKey, string> = {
  primary: "المرحلة الابتدائية",
  prep: "المرحلة الإعدادية",
  secondary: "المرحلة الثانوية",
  other: "مراحل أخرى",
};

export const STAGE_FILTER_TABS: ReadonlyArray<{
  key: StageFilterKey;
  label: string;
}> = [
  { key: "all", label: "الكل" },
  { key: "primary", label: "الابتدائي Primary" },
  { key: "prep", label: "الإعدادي Prep" },
  { key: "secondary", label: "الثانوي Secondary" },
];

export const SUBJECT_STAGE_OPTIONS: ReadonlyArray<{
  value: SubjectStage;
  label: string;
  shortLabel: string;
}> = [
  { value: "All", label: "كل المراحل (All)", shortLabel: "مشترك All" },
  { value: "Primary", label: "الابتدائي (Primary)", shortLabel: "Primary" },
  {
    value: "Preparatory",
    label: "الإعدادي (Preparatory)",
    shortLabel: "Preparatory",
  },
  {
    value: "Secondary",
    label: "الثانوي (Secondary)",
    shortLabel: "Secondary",
  },
];

export const SUBJECT_TRACK_OPTIONS: ReadonlyArray<{
  value: SubjectTrack;
  label: string;
  shortLabel: string;
}> = [
  { value: "General", label: "عام (General)", shortLabel: "General" },
  { value: "Science", label: "علمي (Science)", shortLabel: "Science" },
  { value: "Arts", label: "أدبي (Arts)", shortLabel: "Arts" },
];

export function normalizeSubjectStage(value?: string | null): SubjectStage {
  if (
    value === "Primary" ||
    value === "Preparatory" ||
    value === "Secondary" ||
    value === "All"
  ) {
    return value;
  }
  return "All";
}

export function normalizeSubjectTrack(value?: string | null): SubjectTrack {
  if (value === "Science" || value === "Arts" || value === "General") {
    return value;
  }
  return "General";
}

export function getSubjectStageLabel(stage: SubjectStage): string {
  return (
    SUBJECT_STAGE_OPTIONS.find((item) => item.value === stage)?.shortLabel ??
    stage
  );
}

export function getSubjectTrackLabel(track: SubjectTrack): string {
  return (
    SUBJECT_TRACK_OPTIONS.find((item) => item.value === track)?.shortLabel ??
    track
  );
}

export function doesSubjectMatchGradeStage(
  subjectStage: SubjectStage,
  gradeName: string
): boolean {
  if (subjectStage === "All") return true;
  const gradeStage = getGradeStage(gradeName);
  if (gradeStage === "primary") return subjectStage === "Primary";
  if (gradeStage === "prep") return subjectStage === "Preparatory";
  if (gradeStage === "secondary") return subjectStage === "Secondary";
  return false;
}

const STAGE_ORDER: Record<SchoolStageKey, number> = {
  primary: 1,
  prep: 2,
  secondary: 3,
  other: 4,
};

export function extractGradeNumber(name: string): number {
  const match = name.match(/\d+/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

export function getGradeStage(gradeName: string): SchoolStageKey {
  const normalized = gradeName.toLowerCase();

  if (normalized.includes("primary") || normalized.includes("ابتدائ")) {
    return "primary";
  }
  if (
    normalized.includes("prep") ||
    normalized.includes("اعداد") ||
    normalized.includes("إعداد")
  ) {
    return "prep";
  }
  if (normalized.includes("secondary") || normalized.includes("ثانو")) {
    return "secondary";
  }

  const gradeNum = extractGradeNumber(gradeName);
  if (gradeNum >= 1 && gradeNum <= 6) return "primary";
  if (gradeNum >= 7 && gradeNum <= 9) return "prep";
  if (gradeNum >= 10 && gradeNum <= 12) return "secondary";

  return "other";
}

export function getGradeStageLabel(gradeName: string): string {
  return STAGE_LABELS_AR[getGradeStage(gradeName)];
}

export function compareGradesNaturally(aName: string, bName: string): number {
  const numA = extractGradeNumber(aName);
  const numB = extractGradeNumber(bName);

  if (numA !== numB) {
    return numA - numB;
  }

  return aName.localeCompare(bName, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function compareClassesNaturally(
  a: { gradeName: string; className: string },
  b: { gradeName: string; className: string }
): number {
  const gradeCmp = compareGradesNaturally(a.gradeName, b.gradeName);
  if (gradeCmp !== 0) {
    return gradeCmp;
  }

  return a.className.localeCompare(b.className, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export interface StageGroup<T> {
  stageKey: SchoolStageKey;
  stageLabel: string;
  items: T[];
}

export function groupItemsByStage<T>(
  items: readonly T[],
  getGradeName: (item: T) => string
): StageGroup<T>[] {
  const buckets = new Map<SchoolStageKey, T[]>();

  for (const item of items) {
    const stageKey = getGradeStage(getGradeName(item));
    const list = buckets.get(stageKey) ?? [];
    list.push(item);
    buckets.set(stageKey, list);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => STAGE_ORDER[a] - STAGE_ORDER[b])
    .map(([stageKey, groupItems]) => ({
      stageKey,
      stageLabel: STAGE_LABELS_AR[stageKey],
      items: groupItems,
    }));
}

export function suggestClassPlaceholder(gradeName?: string): string {
  if (!gradeName) return "مثال: 1-C أو 7-C";
  const num = extractGradeNumber(gradeName);
  if (num !== Number.MAX_SAFE_INTEGER) {
    return `مثال: ${num}-C`;
  }
  return "مثال: 1-C";
}
