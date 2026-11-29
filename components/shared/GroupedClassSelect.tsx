"use client";

import { useMemo } from "react";
import type { ClassSelectOption } from "@/app/admin/users/actions";
import { groupItemsByStage } from "@/lib/utils/academics";

interface GroupedClassSelectProps {
  id?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  classOptions: ClassSelectOption[];
  placeholder?: string;
  showYear?: boolean;
  className?: string;
}

export function GroupedClassSelect({
  id,
  required,
  value,
  onChange,
  classOptions,
  placeholder = "اختر الفصل الدراسي...",
  showYear = true,
  className = "h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-slate-900 outline-none focus:border-[#1D4ED8]",
}: GroupedClassSelectProps) {
  const stageGroups = useMemo(
    () => groupItemsByStage(classOptions, (cls) => cls.grade_name),
    [classOptions]
  );

  return (
    <select
      id={id}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
    >
      <option value="">{placeholder}</option>
      {stageGroups.map((group) => (
        <optgroup key={group.stageKey} label={group.stageLabel}>
          {group.items.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {showYear
                ? cls.label
                : `${cls.grade_name} — ${cls.name}`}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
