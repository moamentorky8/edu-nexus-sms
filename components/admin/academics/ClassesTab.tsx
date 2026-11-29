"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClass } from "@/app/admin/academics/actions";
import { StageFilterPills } from "@/components/admin/academics/StageFilterPills";
import type {
  AcademicYearItem,
  ClassItem,
  FeedbackMessage,
  GradeItem,
} from "@/lib/admin/academics-types";
import {
  getGradeStage,
  groupItemsByStage,
  suggestClassPlaceholder,
  type StageFilterKey,
} from "@/lib/utils/academics";

interface ClassesTabProps {
  classes: ClassItem[];
  grades: GradeItem[];
  years: AcademicYearItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
}

export function ClassesTab({
  classes,
  grades,
  years,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
}: ClassesTabProps) {
  const [name, setName] = useState("");
  const [gradeId, setGradeId] = useState(grades[0]?.id ?? "");
  const [academicYearId, setAcademicYearId] = useState(
    years.find((y) => y.is_active)?.id ?? years[0]?.id ?? ""
  );
  const [stageFilter, setStageFilter] = useState<StageFilterKey>("all");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!gradeId || !grades.some((g) => g.id === gradeId)) {
      setGradeId(grades[0]?.id ?? "");
    }
  }, [grades, gradeId]);

  useEffect(() => {
    if (!academicYearId || !years.some((y) => y.id === academicYearId)) {
      setAcademicYearId(years.find((y) => y.is_active)?.id ?? years[0]?.id ?? "");
    }
  }, [years, academicYearId]);

  const gradeGroups = useMemo(
    () => groupItemsByStage(grades, (g) => g.name),
    [grades]
  );

  const selectedGrade = useMemo(
    () => grades.find((g) => g.id === gradeId),
    [grades, gradeId]
  );

  const stageCounts = useMemo(() => {
    const counts: Record<StageFilterKey, number> = {
      all: classes.length,
      primary: 0,
      prep: 0,
      secondary: 0,
    };
    for (const cls of classes) {
      const stage = getGradeStage(cls.grade_name);
      if (stage !== "other") counts[stage] += 1;
    }
    return counts;
  }, [classes]);

  const filteredClasses = useMemo(() => {
    if (stageFilter === "all") return classes;
    return classes.filter((cls) => getGradeStage(cls.grade_name) === stageFilter);
  }, [classes, stageFilter]);

  const groupedClasses = useMemo(() => {
    const stageBuckets = groupItemsByStage(
      filteredClasses,
      (cls) => cls.grade_name
    );

    return stageBuckets.map((stageBucket) => {
      const byGradeMap = new Map<string, ClassItem[]>();
      for (const cls of stageBucket.items) {
        const list = byGradeMap.get(cls.grade_name) ?? [];
        list.push(cls);
        byGradeMap.set(cls.grade_name, list);
      }

      return {
        ...stageBucket,
        gradeEntries: Array.from(byGradeMap.entries()).map(
          ([gradeName, items]) => ({
            gradeName,
            items,
          })
        ),
      };
    });
  }, [filteredClasses]);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await createClass({
        name,
        grade_id: gradeId,
        academic_year_id: academicYearId,
      });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      setName("");
      onNotify({ type: "success", message: "تمت إضافة الفصل الدراسي بنجاح" });
      onSuccessRefresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-4 sm:items-end"
      >
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            الصف الدراسي
          </label>
          <select
            required
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          >
            <option value="">اختر الصف...</option>
            {gradeGroups.map((group) => (
              <optgroup key={group.stageKey} label={group.stageLabel}>
                {group.items.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            اسم الفصل
          </label>
          <input
            type="text"
            dir="ltr"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={suggestClassPlaceholder(selectedGrade?.name)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-left text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            السنة الدراسية
          </label>
          <select
            required
            value={academicYearId}
            onChange={(e) => setAcademicYearId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          >
            <option value="">اختر السنة...</option>
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || grades.length === 0 || years.length === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>إضافة فصل</span>
        </button>
      </form>

      {(grades.length === 0 || years.length === 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          لإضافة فصل دراسي، يجب إضافة سنة دراسية وصف دراسي واحد على الأقل أولاً.
        </div>
      )}

      <StageFilterPills
        value={stageFilter}
        onChange={setStageFilter}
        counts={stageCounts}
      />

      {groupedClasses.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-slate-500">
          لا توجد فصول دراسية مطابقة لهذا الفلتر.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedClasses.map((stageGroup) => (
            <div
              key={stageGroup.stageKey}
              className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <h3 className="text-sm font-bold text-slate-900">
                  {stageGroup.stageLabel}
                </h3>
                <span className="rounded-lg bg-white px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8] shadow-xs">
                  {stageGroup.items.length} فصل
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {stageGroup.gradeEntries.map(({ gradeName, items }) => (
                  <div
                    key={gradeName}
                    className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs"
                  >
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                      <span
                        dir="ltr"
                        className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8]"
                      >
                        {gradeName}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {items.length} فصول
                      </span>
                    </div>

                    <div className="space-y-2">
                      {items.map((cls) => (
                        <div
                          key={cls.id}
                          className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              dir="ltr"
                              className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-slate-900 ring-1 ring-slate-200"
                            >
                              {cls.name}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {cls.academic_year_name}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onRequestDelete({
                                id: cls.id,
                                label: `${cls.name} (${cls.grade_name})`,
                              })
                            }
                            aria-label={`حذف ${cls.name}`}
                            className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
