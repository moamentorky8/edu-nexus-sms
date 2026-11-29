"use client";

import { useMemo } from "react";
import type { TeacherClassSubjectOption } from "@/lib/teacher/queries";
import { groupItemsByStage } from "@/lib/utils/academics";

interface ClassSubjectSelectProps {
  value: string;
  onChange: (value: string) => void;
  classSubjects: TeacherClassSubjectOption[];
}

export function ClassSubjectSelect({
  value,
  onChange,
  classSubjects,
}: ClassSubjectSelectProps) {
  const stageGroups = useMemo(
    () => groupItemsByStage(classSubjects, (cs) => cs.gradeName),
    [classSubjects]
  );

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
    >
      {classSubjects.length === 0 ? (
        <option value="">لا توجد فصول ومواد مسندة لك</option>
      ) : (
        stageGroups.map((group) => (
          <optgroup key={group.stageKey} label={group.stageLabel}>
            {group.items.map((cs) => (
              <option key={cs.id} value={cs.id}>
                {cs.label}
              </option>
            ))}
          </optgroup>
        ))
      )}
    </select>
  );
}
