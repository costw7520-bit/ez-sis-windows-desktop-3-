import React, { useState } from 'react';
import { Edit3, FileDown, Eye, Search, UserPlus } from 'lucide-react';
import { ALL_GRADES } from '../data/curriculum';
import { t } from '../data/i18n';
import type { GradeName, Language, SchoolConfig, SISDatabase, Student } from '../types/sis';
import { getStudentDisplayName } from '../utils/calculations';

interface StudentsViewProps {
  lang: Language;
  db: SISDatabase;
  school: SchoolConfig;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onPreviewStudentA4: (student: Student) => void;
  onDownloadStudentPdf: (student: Student) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  lang,
  db,
  school,
  onAddStudent,
  onEditStudent,
  onPreviewStudentA4,
  onDownloadStudentPdf,
}) => {
  const dict = t(lang);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | GradeName>('ALL');

  const schoolStudents = db.students.filter((s) => s.school_id === school.school_id);
  const filtered = schoolStudents.filter((s) => {
    if (gradeFilter !== 'ALL' && s.grade !== gradeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.first_name.toLowerCase().includes(q) ||
      s.father_name.toLowerCase().includes(q) ||
      s.grandfather_name.toLowerCase().includes(q) ||
      (s.first_name_am || '').toLowerCase().includes(q) ||
      (s.father_name_am || '').toLowerCase().includes(q) ||
      (s.grandfather_name_am || '').toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q) ||
      s.home_tel.toLowerCase().includes(q) ||
      s.kebele.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-[#000000]">{dict.students.title}</h2>
          <p className="text-xs sm:text-sm font-extrabold text-[#4B5563]">
            {school.name_en} · {filtered.length} Students · Default City: ቡታጅራ (Butajira)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="relative w-full sm:w-auto sm:flex-initial min-w-0 sm:min-w-[240px]">
            <Search className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label={dict.students.searchPlaceholder}
              placeholder={dict.students.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold text-[#000000] focus:outline-none focus:bg-[#FFFFFF]"
            />
          </div>

          <select
            aria-label={dict.academics.selectGrade}
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as 'ALL' | GradeName)}
            className="flex-1 sm:flex-initial px-3 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] rounded-lg text-sm font-black text-[#000000]"
          >
            <option value="ALL">{dict.students.allGrades}</option>
            {ALL_GRADES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onAddStudent}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{dict.students.registerNew}</span>
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-[#FFFFFF] border-2 border-[#000000] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#060E22] text-[#FFFFFF]">
                <th className="px-4 py-3 text-xs font-black border-r border-[#4B5563]">Student ID</th>
                <th className="px-4 py-3 text-xs font-black border-r border-[#4B5563]">Full Name</th>
                <th className="px-4 py-3 text-xs font-black border-r border-[#4B5563]">Grade</th>
                <th className="px-4 py-3 text-xs font-black border-r border-[#4B5563]">Residential Address</th>
                <th className="px-4 py-3 text-xs font-black border-r border-[#4B5563]">Parent Phone</th>
                <th className="px-4 py-3 text-xs font-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-base font-black text-[#4B5563]">
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => {
                  const parent = db.parents_guardians.find((p) => p.student_id === st.student_id);
                  const displayName = getStudentDisplayName(st, lang);
                  return (
                    <tr key={st.student_id} className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3 text-sm font-mono-num text-[#000000] whitespace-nowrap">
                        {st.student_id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-black text-[#000000]">{displayName.primary}</p>
                        {displayName.secondary && (
                          <p className="text-xs font-extrabold text-[#060E22]">{displayName.secondary}</p>
                        )}
                        <p className="text-xs font-bold text-[#4B5563]">
                          {st.sex} · DOB: {st.dob}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm font-black text-[#000000] whitespace-nowrap">
                        {st.grade} ({st.section})
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-[#000000]">
                        {st.city} · {st.kebele}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono-num text-[#000000] whitespace-nowrap">
                        {parent?.father.phone || st.home_tel || '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditStudent(st)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer hover:bg-[#000000]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewStudentA4(st)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] bg-[#FFFFFF] text-[#000000] border border-[#000000] rounded-lg text-xs font-black cursor-pointer hover:bg-[#E5E7EB]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>A4 Form</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadStudentPdf(st)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] bg-[#FFFFFF] text-[#000000] border border-[#000000] rounded-lg text-xs font-black cursor-pointer hover:bg-[#E5E7EB]"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile / Tablet Card Stack */}
      <div className="md:hidden space-y-3">
        {filtered.map((st) => {
          const displayName = getStudentDisplayName(st, lang);
          return (
          <div key={st.student_id} className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-base font-black text-[#000000]">
                  {displayName.primary}
                </p>
                {displayName.secondary && (
                  <p className="text-sm font-extrabold text-[#060E22]">{displayName.secondary}</p>
                )}
                <p className="text-xs font-mono-num text-[#4B5563]">
                  {st.student_id} · {st.grade} ({st.section})
                </p>
              </div>
            </div>
            <p className="text-xs font-bold text-[#000000]">
              {st.city} · {st.kebele} · {st.home_tel}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onEditStudent(st)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onPreviewStudentA4(st)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] rounded-lg text-xs font-black"
              >
                <Eye className="w-4 h-4" />
                <span>A4 Form</span>
              </button>
              <button
                type="button"
                onClick={() => onDownloadStudentPdf(st)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] rounded-lg text-xs font-black"
              >
                <FileDown className="w-4 h-4" />
                <span>PDF</span>
              </button>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};
