import React, { useEffect, useState } from 'react';
import { Eye, FileDown, Printer } from 'lucide-react';
import { ALL_GRADES, getSubjectsForGrade } from '../data/curriculum';
import { t } from '../data/i18n';
import type { AcademicRecord, GradeName, Language, SchoolConfig, SISDatabase, Student } from '../types/sis';
import {
  clampScore,
  computeClassRanks,
  computeSubjectAnnual,
  getStudentDisplayName,
} from '../utils/calculations';

interface AcademicsViewProps {
  lang: Language;
  db: SISDatabase;
  school: SchoolConfig;
  onUpdateAcademicRecord: (record: AcademicRecord) => void;
  onPreviewReportCard: (student: Student) => void;
  onDownloadReportPdf: (student: Student) => void;
  onBatchGradeReportCards: (grade: GradeName) => void;
}

export const AcademicsView: React.FC<AcademicsViewProps> = ({
  lang,
  db,
  school,
  onUpdateAcademicRecord,
  onPreviewReportCard,
  onDownloadReportPdf,
  onBatchGradeReportCards,
}) => {
  const dict = t(lang);
  const schoolStudents = db.students.filter((s) => s.school_id === school.school_id);
  const availableGrades = ALL_GRADES.filter((g) => schoolStudents.some((s) => s.grade === g));
  const [selectedGrade, setSelectedGrade] = useState<GradeName>(availableGrades[0] || 'KG 1');

  const gradeStudents = schoolStudents.filter((s) => s.grade === selectedGrade);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(gradeStudents[0]?.student_id || '');

  useEffect(() => {
    const nextStudents = schoolStudents.filter((s) => s.grade === selectedGrade);
    if (nextStudents.length > 0 && !nextStudents.some((s) => s.student_id === selectedStudentId)) {
      setSelectedStudentId(nextStudents[0].student_id);
    } else if (nextStudents.length === 0 && availableGrades.length > 0) {
      setSelectedGrade(availableGrades[0]);
    }
  }, [school.school_id, selectedGrade, schoolStudents.length]);

  const activeStudent =
    gradeStudents.find((s) => s.student_id === selectedStudentId) || gradeStudents[0];

  const subjects = getSubjectsForGrade(selectedGrade);
  const classRanks = computeClassRanks(schoolStudents, db.academic_records, school.school_id, selectedGrade);

  const activeRecord: AcademicRecord | undefined = activeStudent
    ? db.academic_records.find(
        (r) => r.student_id === activeStudent.student_id && r.school_id === school.school_id
      ) || {
        record_id: `ACA-${activeStudent.student_id}`,
        student_id: activeStudent.student_id,
        school_id: school.school_id,
        academic_year: school.academic_year,
        subject_scores: subjects.map((s) => ({ subject_id: s.id, sem1: null, sem2: null })),
        previous_results: '',
        current_results_summary: '',
        academic_progress: '',
        attendance_days_present: 175,
        attendance_days_total: 180,
        grade_repetition: 'No',
        strengths: '',
        areas_for_improvement: '',
        behavioral_development: 'Good',
        participation: '',
        awards_recognition: '',
        teacher_comment: '',
        director_comment: '',
      }
    : undefined;

  const activeSummary = activeStudent ? classRanks[activeStudent.student_id] : undefined;

  const handleScoreEdit = (subjectId: string, term: 'sem1' | 'sem2', rawValue: string) => {
    if (!activeRecord) return;
    const score = clampScore(rawValue);
    const hasEntry = activeRecord.subject_scores.some((s) => s.subject_id === subjectId);
    const nextScores = hasEntry
      ? activeRecord.subject_scores.map((s) =>
          s.subject_id === subjectId ? { ...s, [term]: score } : s
        )
      : [
          ...activeRecord.subject_scores,
          { subject_id: subjectId, sem1: term === 'sem1' ? score : null, sem2: term === 'sem2' ? score : null },
        ];
    onUpdateAcademicRecord({
      ...activeRecord,
      subject_scores: nextScores,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-[#000000]">{dict.academics.title}</h2>
            <p className="text-xs sm:text-sm font-extrabold text-[#4B5563]">
              {selectedGrade} · {subjects.length} Curriculum Subjects · Center-Aligned Extra-Bold Scores
            </p>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
            {activeStudent && (
              <>
                <button
                  type="button"
                  onClick={() => onPreviewReportCard(activeStudent)}
                  className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
                >
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>{dict.academics.previewReportCard}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDownloadReportPdf(activeStudent)}
                  className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
                >
                  <FileDown className="w-4 h-4 shrink-0" />
                  <span>{dict.academics.downloadReportPdf}</span>
                </button>
              </>
            )}
            {gradeStudents.length > 0 && (
              <button
                type="button"
                onClick={() => onBatchGradeReportCards(selectedGrade)}
                className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 min-h-[44px] bg-[#030712] text-[#FFFFFF] hover:bg-[#4B5563] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>{dict.academics.batchReportCards}</span>
              </button>
            )}
          </div>
        </div>

        {/* Grade Pills & Student Dropdown */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ALL_GRADES.map((g) => {
              const count = schoolStudents.filter((s) => s.grade === g).length;
              const isSelected = selectedGrade === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#060E22] text-[#FFFFFF]'
                      : count > 0
                        ? 'bg-[#FFFFFF] text-[#000000] border border-[#000000] hover:bg-[#E5E7EB]'
                        : 'bg-[#F9FAFB] text-[#9CA3AF] border border-[#E5E7EB]'
                  }`}
                >
                  {g} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {gradeStudents.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label htmlFor="academic-student-select" className="text-sm font-black text-[#000000] shrink-0">
              {dict.academics.selectStudent}:
            </label>
            <select
              id="academic-student-select"
              value={activeStudent?.student_id || ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="flex-1 max-w-md px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black text-[#000000]"
            >
              {gradeStudents.map((st) => {
                const dn = getStudentDisplayName(st, lang);
                return (
                  <option key={st.student_id} value={st.student_id}>
                    {st.student_id} — {dn.primary}
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {!activeStudent || !activeRecord || !activeSummary ? (
        <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-10 text-center">
          <p className="text-base font-black text-[#4B5563]">
            No students enrolled in {selectedGrade} yet. Register a student in this grade to enter scores.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Score Entry & Live Center-Aligned Bold Matrix */}
          <div className="lg:col-span-8 bg-[#FFFFFF] border-2 border-[#000000] rounded-xl overflow-hidden">
            <div className="bg-[#060E22] text-[#FFFFFF] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-black">
                  {getStudentDisplayName(activeStudent, lang).primary} · {activeStudent.grade}
                </h3>
                {getStudentDisplayName(activeStudent, lang).secondary && (
                  <p className="text-xs font-extrabold text-[#E5E7EB]">
                    {getStudentDisplayName(activeStudent, lang).secondary}
                  </p>
                )}
              </div>
              <span className="text-xs sm:text-sm font-black text-[#E5E7EB]">
                Rank #{activeSummary.annualRank} / {gradeStudents.length} · Annual Avg: {activeSummary.annualAvg}% ({activeSummary.letterGrade})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#E5E7EB] text-[#000000]">
                    <th className="px-2.5 sm:px-4 py-2.5 sm:py-3 text-left text-[11px] sm:text-xs font-black border-b-2 border-[#000000]">
                      {dict.academics.subjectCol}
                    </th>
                    <th className="px-1.5 sm:px-3 py-2.5 sm:py-3 text-[11px] sm:text-xs score-cell-bold border-b-2 border-l border-[#000000]">
                      {dict.academics.sem1Header}
                    </th>
                    <th className="px-1.5 sm:px-3 py-2.5 sm:py-3 text-[11px] sm:text-xs score-cell-bold border-b-2 border-l border-[#000000]">
                      {dict.academics.sem2Header}
                    </th>
                    <th className="px-2 sm:px-3 py-2.5 sm:py-3 text-[11px] sm:text-xs score-cell-bold border-b-2 border-l border-[#000000]">
                      {dict.academics.annualHeader}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((subj) => {
                    const sc = activeRecord.subject_scores.find((s) => s.subject_id === subj.id);
                    const ann = computeSubjectAnnual(sc?.sem1 ?? null, sc?.sem2 ?? null);
                    return (
                      <tr key={subj.id} className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]">
                        <td className="px-2.5 sm:px-4 py-2 sm:py-2.5">
                          <p className="text-xs sm:text-sm font-black text-[#000000] leading-snug">{subj.name_am}</p>
                          <p className="text-[11px] sm:text-xs font-bold text-[#4B5563] leading-snug">{subj.name_en}</p>
                        </td>
                        <td className="px-1 sm:px-2 py-1.5 sm:py-2 border-l border-[#E5E7EB] text-center">
                          <input
                            type="number"
                            aria-label={`${subj.name_en} Sem 1`}
                            min={0}
                            max={100}
                            step={0.5}
                            value={sc?.sem1 ?? ''}
                            onChange={(e) => handleScoreEdit(subj.id, 'sem1', e.target.value)}
                            className="w-14 sm:w-20 md:w-24 px-1.5 sm:px-2 py-1.5 min-h-[40px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-xs sm:text-sm score-cell-bold text-[#000000]"
                          />
                        </td>
                        <td className="px-1 sm:px-2 py-1.5 sm:py-2 border-l border-[#E5E7EB] text-center">
                          <input
                            type="number"
                            aria-label={`${subj.name_en} Sem 2`}
                            min={0}
                            max={100}
                            step={0.5}
                            value={sc?.sem2 ?? ''}
                            onChange={(e) => handleScoreEdit(subj.id, 'sem2', e.target.value)}
                            className="w-14 sm:w-20 md:w-24 px-1.5 sm:px-2 py-1.5 min-h-[40px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-xs sm:text-sm score-cell-bold text-[#000000]"
                          />
                        </td>
                        <td className="px-2 sm:px-3 py-2 border-l border-[#E5E7EB] text-sm sm:text-base score-cell-bold text-[#060E22] bg-[#F9FAFB]">
                          {ann !== null ? ann : '-'}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-[#060E22] text-[#FFFFFF]">
                    <td className="px-2.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-black">Total / Avg / Rank</td>
                    <td className="px-1.5 sm:px-3 py-2.5 sm:py-3 text-xs sm:text-sm score-cell-bold">
                      {activeSummary.sem1Total} ({activeSummary.sem1Avg}%) · #{activeSummary.sem1Rank}
                    </td>
                    <td className="px-1.5 sm:px-3 py-2.5 sm:py-3 text-xs sm:text-sm score-cell-bold">
                      {activeSummary.sem2Total} ({activeSummary.sem2Avg}%) · #{activeSummary.sem2Rank}
                    </td>
                    <td className="px-2 sm:px-3 py-2.5 sm:py-3 text-sm sm:text-base score-cell-bold">
                      {activeSummary.annualTotal} ({activeSummary.annualAvg}%) · #{activeSummary.annualRank}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Part 5 Academic Performance & Monitoring Panel */}
          <div className="lg:col-span-4 bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-5 space-y-3.5">
            <h3 className="text-base font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
              {dict.academics.monitoringTitle}
            </h3>

            <div>
              <label className="block text-xs font-black text-[#000000] mb-1">
                Attendance Days Present (/{activeRecord.attendance_days_total})
              </label>
              <input
                type="number"
                value={activeRecord.attendance_days_present}
                onChange={(e) =>
                  onUpdateAcademicRecord({
                    ...activeRecord,
                    attendance_days_present: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 min-h-[42px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#000000] mb-1">
                Strengths / ጠንካራ ጎኖች
              </label>
              <input
                value={activeRecord.strengths}
                onChange={(e) =>
                  onUpdateAcademicRecord({ ...activeRecord, strengths: e.target.value })
                }
                className="w-full px-3 py-2 min-h-[42px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#000000] mb-1">
                Areas for Improvement / መሻሻል ያለባቸው
              </label>
              <input
                value={activeRecord.areas_for_improvement}
                onChange={(e) =>
                  onUpdateAcademicRecord({ ...activeRecord, areas_for_improvement: e.target.value })
                }
                className="w-full px-3 py-2 min-h-[42px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#000000] mb-1">
                Behavioral Development / ሥነ ምግባር
              </label>
              <input
                value={activeRecord.behavioral_development}
                onChange={(e) =>
                  onUpdateAcademicRecord({ ...activeRecord, behavioral_development: e.target.value })
                }
                className="w-full px-3 py-2 min-h-[42px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#000000] mb-1">
                Teacher Comment / የመምህር አስተያየት
              </label>
              <textarea
                rows={2}
                value={activeRecord.teacher_comment}
                onChange={(e) =>
                  onUpdateAcademicRecord({ ...activeRecord, teacher_comment: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
