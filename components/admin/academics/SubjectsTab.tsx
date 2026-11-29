"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { SubjectFormModal } from "@/components/admin/academics/SubjectFormModal";
import type {
  FeedbackMessage,
  GradeItem,
  SubjectItem,
  SubjectStage,
  SubjectTrack,
} from "@/lib/admin/academics-types";
import { getSubjectStageLabel } from "@/lib/utils/academics";

type SubjectStageFilter = "all" | SubjectStage;
type SubjectTrackFilter = "all" | SubjectTrack;

interface SubjectsTabProps {
  subjects: SubjectItem[];
  grades: GradeItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
  onNavigateGradeSubjects: () => void;
}

const STAGE_PILLS: ReadonlyArray<{ key: SubjectStageFilter; label: string }> = [
  { key: "all", label: "الكل" },
  { key: "Primary", label: "الابتدائي Primary" },
  { key: "Preparatory", label: "الإعدادي Preparatory" },
  { key: "Secondary", label: "الثانوي Secondary" },
  { key: "All", label: "مشترك All" },
];

const TRACK_PILLS: ReadonlyArray<{ key: SubjectTrackFilter; label: string }> = [
  { key: "all", label: "كل المسارات" },
  { key: "General", label: "عام General" },
  { key: "Science", label: "علمي Science" },
  { key: "Arts", label: "أدبي Arts" },
];

const TRACK_BADGE_CLASSES: Record<SubjectTrack, string> = {
  General: "bg-slate-100 text-slate-700 border-slate-200",
  Science: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Arts: "bg-amber-50 text-amber-800 border-amber-200",
};

const STAGE_BADGE_CLASSES: Record<SubjectStage, string> = {
  All: "bg-blue-50 text-[#1D4ED8]",
  Primary: "bg-sky-50 text-sky-700",
  Preparatory: "bg-violet-50 text-violet-700",
  Secondary: "bg-purple-50 text-purple-700",
};

export function SubjectsTab({
  subjects,
  grades,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
  onNavigateGradeSubjects,
}: SubjectsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<SubjectStageFilter>("all");
  const [trackFilter, setTrackFilter] = useState<SubjectTrackFilter>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(
    null
  );

  const stageCounts = useMemo(() => {
    const counts: Record<SubjectStageFilter, number> = {
      all: subjects.length,
      Primary: 0,
      Preparatory: 0,
      Secondary: 0,
      All: 0,
    };
    for (const subject of subjects) {
      counts[subject.stage] += 1;
    }
    return counts;
  }, [subjects]);

  const trackCounts = useMemo(() => {
    const counts: Record<SubjectTrackFilter, number> = {
      all: subjects.length,
      General: 0,
      Science: 0,
      Arts: 0,
    };
    for (const subject of subjects) {
      counts[subject.track] += 1;
    }
    return counts;
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return subjects.filter((subject) => {
      if (stageFilter !== "all" && subject.stage !== stageFilter) {
        return false;
      }
      if (trackFilter !== "all" && subject.track !== trackFilter) {
        return false;
      }
      if (normalizedSearch.length > 0) {
        const matchName = subject.name.toLowerCase().includes(normalizedSearch);
        const matchCode = subject.code.toLowerCase().includes(normalizedSearch);
        if (!matchName && !matchCode) {
          return false;
        }
      }
      return true;
    });
  }, [subjects, searchQuery, stageFilter, trackFilter]);

  function openCreateModal() {
    setEditingSubject(null);
    setIsModalOpen(true);
  }

  function openEditModal(subject: SubjectItem) {
    setEditingSubject(subject);
    setIsModalOpen(true);
  }

  function handleSaved(mode: "create" | "edit") {
    setIsModalOpen(false);
    setEditingSubject(null);
    onNotify({
      type: "success",
      message:
        mode === "create"
          ? "تمت إضافة المادة الدراسية بنجاح"
          : "تم تحديث بيانات المادة الدراسية بنجاح",
    });
    onSuccessRefresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم المادة أو الكود (مثال: Physics أو PHY)..."
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-4 pr-10 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateGradeSubjects}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            ربط المواد بالصفوف
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E40AF]"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة مادة جديدة</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {STAGE_PILLS.map((pill) => {
            const active = stageFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStageFilter(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#1D4ED8] text-white shadow-sm"
                    : "border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-500"
                  }`}
                >
                  {stageCounts[pill.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TRACK_PILLS.map((pill) => {
            const active = trackFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setTrackFilter(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#F8FAFC] text-slate-500"
                  }`}
                >
                  {trackCounts[pill.key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[760px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">الكود</th>
              <th className="px-4 py-3">المادة الدراسية</th>
              <th className="px-4 py-3">المرحلة</th>
              <th className="px-4 py-3">المسار</th>
              <th className="px-4 py-3">التقييم</th>
              <th className="px-4 py-3">الصفوف المرتبطة</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {filteredSubjects.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد مواد دراسية مطابقة لخيارات البحث والفلترة الحالية.
                </td>
              </tr>
            ) : (
              filteredSubjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3">
                    <span
                      dir="ltr"
                      className="inline-block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-bold text-slate-800"
                    >
                      {subject.code || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    <span dir="ltr" className="inline-block">
                      {subject.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-lg px-2.5 py-0.5 text-xs font-semibold ${
                        STAGE_BADGE_CLASSES[subject.stage]
                      }`}
                    >
                      {getSubjectStageLabel(subject.stage)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${
                        TRACK_BADGE_CLASSES[subject.track]
                      }`}
                    >
                      {subject.track}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {subject.is_graded ? (
                      <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        Graded • تضاف للمجموع
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        Non-Graded • غير مضافة
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-lg px-2.5 py-0.5 text-xs font-semibold ${
                        subject.grade_ids.length > 0
                          ? "bg-blue-50 text-[#1D4ED8]"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {subject.grade_ids.length > 0
                        ? `${subject.grade_ids.length} صفوف`
                        : "غير مربوطة"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-left">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(subject)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1D4ED8]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestDelete({
                            id: subject.id,
                            label: subject.code
                              ? `${subject.name} (${subject.code})`
                              : subject.name,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <SubjectFormModal
        isOpen={isModalOpen}
        editingSubject={editingSubject}
        grades={grades}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSubject(null);
        }}
        onSaved={handleSaved}
      />
    </div>
  );
}
