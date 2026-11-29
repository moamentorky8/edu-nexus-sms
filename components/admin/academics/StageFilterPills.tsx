"use client";

import { STAGE_FILTER_TABS, type StageFilterKey } from "@/lib/utils/academics";

interface StageFilterPillsProps {
  value: StageFilterKey;
  onChange: (stage: StageFilterKey) => void;
  counts: Record<StageFilterKey, number>;
}

export function StageFilterPills({
  value,
  onChange,
  counts,
}: StageFilterPillsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {STAGE_FILTER_TABS.map((tab) => {
        const active = value === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              active
                ? "bg-[#1D4ED8] text-white shadow-sm"
                : "border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                active ? "bg-white/20 text-white" : "bg-white text-slate-500"
              }`}
            >
              {counts[tab.key]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
