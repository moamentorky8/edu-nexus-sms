"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckSquare, Loader2, Save, Search, Sparkles } from "lucide-react";
import { saveGradeSubjects } from "@/app/admin/academics/actions";
import { StageFilterPills } from "@/components/admin/academics/StageFilterPills";
import type {
  FeedbackMessage,
  GradeItem,
  SubjectItem,
  SubjectTrack,
} from "@/lib/admin/academics-types";
import {
  doesSubjectMatchGradeStage,
  getGradeStage,
  getGradeStageLabel,
  getSubjectStageLabel,
  type StageFilterKey,
} from "@/lib/utils/academics";

interface GradeSubjectsTabProps {
  grades: GradeItem[];
  subjects: SubjectItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
}

type TrackFilter = "all" | SubjectTrack;

export function GradeSubjectsTab({
  grades,
  subjects,
  onNotify,
  onSuccessRefresh,
}: GradeSubjectsTabProps) {
  const [stageFilter, setStageFilter] = useState<StageFilterKey>("all");
  const [selectedGradeId, setSelectedGradeId] = useState(grades[0]?.id ?? "");
  const [searchQuery, setSearchQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<TrackFilter>("all");
  const [onlyStageAppropriate, setOnlyStageAppropriate] = useState(false);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const stageCounts = useMemo(() => {
    const counts: Record<StageFilterKey, number> = {
      all: grades.length,
      primary: 0,
      prep: 0,
      secondary: 0,
    };
    for (const grade of grades) {
      const stage = getGradeStage(grade.name);
      if (stage !== "other") counts[stage] += 1;
    }
    return counts;
  }, [grades]);

  const filteredGrades = useMemo(() => {
    if (stageFilter === "all") return grades;
    return grades.filter((g) => getGradeStage(g.name) === stageFilter);
  }, [grades, stageFilter]);

  useEffect(() => {
    if (
      !selectedGradeId ||
      !filteredGrades.some((g) => g.id === selectedGradeId)
    ) {
      setSelectedGradeId(filteredGrades[0]?.id ?? "");
    }
  }, [filteredGrades, selectedGradeId]);

  const selectedGrade = useMemo(
    () => grades.find((g) => g.id === selectedGradeId) ?? null,
    [grades, selectedGradeId]
  );

  const assignedCountByGradeId = useMemo(() => {
    const map = new Map<string, number>();
    for (const subject of subjects) {
      for (const gradeId of subject.grade_ids) {
        map.set(gradeId, (map.get(gradeId) ?? 0) + 1);
      }
    }
    return map;
  }, [subjects]);

  const savedIdsForSelectedGrade = useMemo(() => {
    if (!selectedGradeId) return [];
    return subjects
      .filter((s) => s.grade_ids.includes(selectedGradeId))
      .map((s) => s.id);
  }, [subjects, selectedGradeId]);

  useEffect(() => {
    setSelectedSubjectIds(savedIdsForSelectedGrade);
  }, [savedIdsForSelectedGrade]);

  const visibleSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjects.filter((subject) => {
      if (
        onlyStageAppropriate &&
        selectedGrade &&
        !doesSubjectMatchGradeStage(subject.stage, selectedGrade.name)
      ) {
        return false;
      }
      if (trackFilter !== "all" && subject.track !== trackFilter) {
        return false;
      }
      if (q.length > 0) {
        const hitName = subject.name.toLowerCase().includes(q);
        const hitCode = subject.code.toLowerCase().includes(q);
        if (!hitName && !hitCode) return false;
      }
      return true;
    });
  }, [
    subjects,
    onlyStageAppropriate,
    selectedGrade,
    trackFilter,
    searchQuery,
  ]);

  const hasUnsavedChanges = useMemo(() => {
    if (selectedSubjectIds.length !== savedIdsForSelectedGrade.length) {
      return true;
    }
    const savedSet = new Set(savedIdsForSelectedGrade);
    return selectedSubjectIds.some((id) => !savedSet.has(id));
  }, [selectedSubjectIds, savedIdsForSelectedGrade]);

  function toggleSubject(subjectId: string) {
    setSelectedSubjectIds((prev) =>
      prev.includes(subjectId)
        ? prev.filter((id) => id !== subjectId)
        : [...prev, subjectId]
    );
  }

  function handleSelectRecommended() {
    if (!selectedGrade) return;
    const recommendedIds = subjects
      .filter((s) => doesSubjectMatchGradeStage(s.stage, selectedGrade.name))
      .map((s) => s.id);
    setSelectedSubjectIds(recommendedIds);
  }

  function handleSelectVisible() {
    setSelectedSubjectIds((prev) =>
      Array.from(new Set([...prev, ...visibleSubjects.map((s) => s.id)]))
    );
  }

  function handleClearVisible() {
    const visibleSet = new Set(visibleSubjects.map((s) => s.id));
    setSelectedSubjectIds((prev) => prev.filter((id) => !visibleSet.has(id)));
  }

  async function handleSave() {
    if (!selectedGradeId) return;
    setIsSaving(true);
    try {
      const result = await saveGradeSubjects({
        grade_id: selectedGradeId,
        subject_ids: selectedSubjectIds,
      });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      onNotify({
        type: "success",
        message: `تم حفظ ${selectedSubjectIds.length} مادة لـ ${selectedGrade?.name ?? "الصف"} بنجاح`,
      });
      onSuccessRefresh();
    } finally {
      setIsSaving(false);
    }
  }

  if (grades.length === 0 || subjects.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-xs font-semibold text-amber-800">
        يجب توفر صفوف دراسية ومواد دراسية أولاً لتتمكن من ربط المواد بكل صف.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <StageFilterPills
        value={stageFilter}
        onChange={setStageFilter}
        counts={stageCounts}
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 lg:col-span-4">
          <p className="px-1 text-xs font-bold text-slate-600">
            اختر الصف الدراسي لتخصيص مواده
          </p>
          <div className="max-h-[540px] space-y-1.5 overflow-y-auto pl-1">
            {filteredGrades.map((grade) => {
              const active = grade.id === selectedGradeId;
              const count = assignedCountByGradeId.get(grade.id) ?? 0;
              return (
                <button
                  key={grade.id}
                  type="button"
                  onClick={() => setSelectedGradeId(grade.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-right transition ${
                    active
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm"
                      : "border-[#E2E8F0] bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <p dir="ltr" className="text-left text-xs font-bold">
                      {grade.name}
                    </p>
                    <p
                      className={`text-[11px] ${
                        active ? "text-blue-100" : "text-slate-500"
                      }`}
                    >
                      {getGradeStageLabel(grade.name)}
                    </p>
                  </div>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : count > 0
                          ? "bg-blue-50 text-[#1D4ED8]"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count} مادة
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 lg:col-span-8">
          {selectedGrade && (
            <>
              <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3
                      dir="ltr"
                      className="text-base font-bold text-slate-900"
                    >
                      {selectedGrade.name}
                    </h3>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8]">
                      {selectedSubjectIds.length} مادة محددة
                    </span>
                    {hasUnsavedChanges && (
                      <span className="rounded-lg bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                        تغييرات غير محفوظة
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    ستظهر المواد المحددة هنا فقط للمدرسين والطلاب والدرجات والغياب
                    لهذا الصف
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving || !hasUnsavedChanges}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>حفظ مواد الصف</span>
                </button>
              </div>

              <div className="flex flex-col gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث عن مادة..."
                      className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-white pl-3 pr-9 text-xs text-slate-900 outline-none focus:border-[#1D4ED8]"
                    />
                  </div>

                  <select
                    value={trackFilter}
                    onChange={(e) =>
                      setTrackFilter(e.target.value as TrackFilter)
                    }
                    className="h-9 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-slate-800 outline-none focus:border-[#1D4ED8]"
                  >
                    <option value="all">كل المسارات</option>
                    <option value="General">عام (General)</option>
                    <option value="Science">علمي (Science)</option>
                    <option value="Arts">أدبي (Arts)</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={onlyStageAppropriate}
                      onChange={(e) => setOnlyStageAppropriate(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span>إظهار المواد المناسبة لمرحلة الصف فقط</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectRecommended}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] transition hover:bg-blue-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>تحديد المقترح للمرحلة</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectVisible}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>تحديد المعروض</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearVisible}
                      className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                    >
                      إلغاء المعروض
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid max-h-[430px] gap-2 overflow-y-auto sm:grid-cols-2">
                {visibleSubjects.length === 0 ? (
                  <div className="col-span-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-xs text-slate-500">
                    لا توجد مواد مطابقة للبحث أو الفلتر الحالي.
                  </div>
                ) : (
                  visibleSubjects.map((subject) => {
                    const checked = selectedSubjectIds.includes(subject.id);
                    return (
                      <label
                        key={subject.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                          checked
                            ? "border-[#1D4ED8] bg-blue-50/50"
                            : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSubject(subject.id)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              dir="ltr"
                              className="truncate text-left text-xs font-bold text-slate-900"
                            >
                              {subject.name}
                            </p>
                            <span
                              dir="ltr"
                              className="shrink-0 rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700"
                            >
                              {subject.code || "—"}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700">
                              {getSubjectStageLabel(subject.stage)}
                            </span>
                            <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
                              {subject.track}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 ${
                                subject.is_graded
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {subject.is_graded ? "Graded" : "Non-Graded"}
                            </span>
                          </div>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
