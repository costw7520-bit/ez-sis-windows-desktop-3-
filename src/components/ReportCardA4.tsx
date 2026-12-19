import React from 'react';
import { getSubjectsForGrade } from '../data/curriculum';
import type { AcademicRecord, SchoolConfig, Student } from '../types/sis';
import {
  computeSubjectAnnual,
  getEthiopianGradeDescriptor,
  getStudentNameAm,
  getStudentNameEn,
  type AcademicComputedSummary,
} from '../utils/calculations';

interface ReportCardA4Props {
  school: SchoolConfig;
  student: Student;
  academicRecord?: AcademicRecord;
  summary: AcademicComputedSummary;
  totalClassmates: number;
}

export const ReportCardA4: React.FC<ReportCardA4Props> = ({
  school,
  student,
  academicRecord,
  summary,
  totalClassmates,
}) => {
  const subjects = getSubjectsForGrade(student.grade);
  const descriptor = getEthiopianGradeDescriptor(summary.annualAvg);
  const nameEn = getStudentNameEn(student);
  const nameAm = getStudentNameAm(student);

  return (
    <div className="a4-sheet p-7 bg-[#FFFFFF] text-[#000000] border border-[#000000] flex flex-col justify-between">
      <div>
        {/* Official School Banner with Very Large Logo */}
        <div className="flex items-center justify-between gap-4 border-b-4 border-[#060E22] pb-4 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-24 h-24 rounded-full border-4 border-[#060E22] overflow-hidden shrink-0 bg-[#FFFFFF]">
              {school.logo && (
                <img
                  src={school.logo}
                  alt={school.name_en}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#060E22] tracking-tight">{school.name_en}</h1>
              <p className="text-base font-black text-[#000000]">{school.name_am}</p>
              <p className="text-[11px] font-extrabold text-[#4B5563] leading-snug">
                {school.region_am} ({school.region_en}) — {school.zone_am} ({school.zone_en})
                <br />
                {school.city_am} ({school.city_en}) — {school.kebele_am} ({school.kebele_en})
              </p>
              <p className="text-xs font-black text-[#000000] mt-1 leading-snug">
                OFFICIAL STUDENT ACADEMIC REPORT CARD
                <span className="block text-[11px] font-black text-[#060E22]">
                  የተማሪ የትምህርት ውጤት ሪፖርት ካርድ
                </span>
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-black text-[#4B5563]">ACADEMIC YEAR</p>
            <p className="text-sm font-black text-[#060E22]">{school.academic_year}</p>
            <p className="text-xs font-mono-num text-[#000000] mt-1">{student.student_id}</p>
          </div>
        </div>

        {/* Student Metadata Grid */}
        <div className="grid grid-cols-3 gap-2 border-2 border-[#000000] bg-[#F9FAFB] p-3 mb-4 text-xs">
          <div>
            <span className="text-[#4B5563] font-black">Student Name / የተማሪ ስም:</span>
            {nameEn && <p className="font-black text-sm text-[#000000]">{nameEn}</p>}
            {nameAm && <p className="font-black text-sm text-[#060E22]">{nameAm}</p>}
          </div>
          <div>
            <span className="text-[#4B5563] font-black">Grade &amp; Section / ክፍል:</span>
            <p className="font-black text-sm text-[#000000]">
              {student.grade} — Section {student.section}
            </p>
          </div>
          <div>
            <span className="text-[#4B5563] font-black">Sex &amp; Residential City / ከተማ:</span>
            <p className="font-black text-sm text-[#000000]">
              {student.sex} · {student.city}
            </p>
          </div>
        </div>

        {/* Curriculum Subjects Score Table (Strict Center-Aligned & Extra-Bold Score Columns) */}
        <table className="w-full border-collapse border-2 border-[#000000] mb-4">
          <thead>
            <tr className="bg-[#060E22] text-[#FFFFFF]">
              <th className="border border-[#000000] px-3 py-2.5 text-left text-xs font-black w-10">#</th>
              <th className="border border-[#000000] px-3 py-2.5 text-left text-xs font-black">
                Subject / የትምህርት ዓይነት ({subjects.length})
              </th>
              <th className="border border-[#000000] px-3 py-2.5 text-xs score-cell-bold w-32">
                1ኛ ሲሚስተር (Sem 1)
              </th>
              <th className="border border-[#000000] px-3 py-2.5 text-xs score-cell-bold w-32">
                2ኛ ሲሚስተር (Sem 2)
              </th>
              <th className="border border-[#000000] px-3 py-2.5 text-xs score-cell-bold w-32">
                ዓመታዊ አማካይ (Annual)
              </th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((subj, idx) => {
              const sc = academicRecord?.subject_scores.find((s) => s.subject_id === subj.id);
              const sem1 = sc?.sem1 ?? null;
              const sem2 = sc?.sem2 ?? null;
              const annual = computeSubjectAnnual(sem1, sem2);
              return (
                <tr key={subj.id} className={idx % 2 === 0 ? 'bg-[#FFFFFF]' : 'bg-[#F9FAFB]'}>
                  <td className="border border-[#000000] px-3 py-2 text-xs font-black text-center">
                    {idx + 1}
                  </td>
                  <td className="border border-[#000000] px-3 py-2 text-xs sm:text-sm font-black">
                    <span>{subj.name_am}</span>
                    <span className="block text-[11px] font-bold text-[#4B5563]">{subj.name_en}</span>
                  </td>
                  <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">
                    {sem1 !== null ? sem1 : '-'}
                  </td>
                  <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">
                    {sem2 !== null ? sem2 : '-'}
                  </td>
                  <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">
                    {annual !== null ? annual : '-'}
                  </td>
                </tr>
              );
            })}
            {/* Summary Rows */}
            <tr className="bg-[#E5E7EB]">
              <td colSpan={2} className="border border-[#000000] px-3 py-2 text-xs sm:text-sm font-black">
                Total Score / ጠቅላላ ውጤት
              </td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">{summary.sem1Total}</td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">{summary.sem2Total}</td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">{summary.annualTotal}</td>
            </tr>
            <tr className="bg-[#FFFFFF]">
              <td colSpan={2} className="border border-[#000000] px-3 py-2 text-xs sm:text-sm font-black">
                Average (%) / አማካይ ውጤት
              </td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">{summary.sem1Avg}%</td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">{summary.sem2Avg}%</td>
              <td className="border border-[#000000] px-3 py-2 text-base score-cell-bold">{summary.annualAvg}%</td>
            </tr>
            <tr className="bg-[#060E22] text-[#FFFFFF]">
              <td colSpan={2} className="border border-[#000000] px-3 py-2 text-xs sm:text-sm font-black">
                Class Rank / የክፍል ደረጃ (out of {totalClassmates})
              </td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">#{summary.sem1Rank}</td>
              <td className="border border-[#000000] px-3 py-2 text-sm score-cell-bold">#{summary.sem2Rank}</td>
              <td className="border border-[#000000] px-3 py-2 text-base score-cell-bold">#{summary.annualRank}</td>
            </tr>
          </tbody>
        </table>

        {/* Descriptor, Attendance & Behavioral Monitoring */}
        <div className="grid grid-cols-2 gap-3 border-2 border-[#000000] p-3 bg-[#F9FAFB] text-xs mb-4">
          <div>
            <p className="font-black">Standing / ደረጃ: {descriptor.letter} — {descriptor.label_am} ({descriptor.label_en})</p>
            <p className="font-bold mt-1">
              Attendance / ክትትል: {academicRecord?.attendance_days_present ?? 0} / {academicRecord?.attendance_days_total ?? 180} Days
            </p>
            <p className="font-bold mt-1">
              Behavioral Development / ሥነ ምግባር: {academicRecord?.behavioral_development || 'Good'}
            </p>
          </div>
          <div>
            <p className="font-black">Strengths / ጠንካራ ጎኖች:</p>
            <p className="font-bold">{academicRecord?.strengths || 'Consistent classroom participation'}</p>
            <p className="font-black mt-1">Teacher Comment / የመምህር አስተያየት:</p>
            <p className="font-bold">{academicRecord?.teacher_comment || 'Promoted with strong standing.'}</p>
          </div>
        </div>
      </div>

      {/* Official Signatures & Footer */}
      <div>
        <div className="grid grid-cols-3 gap-5 pt-4 border-t-2 border-[#000000] text-xs">
          <div>
            <p className="font-black">Class Teacher ({student.class_teacher || 'Assigned'}):</p>
            <div className="border-b-2 border-[#000000] h-6 mt-2" />
          </div>
          <div>
            <p className="font-black">School Director / ርዕሰ መምህር:</p>
            <div className="border-b-2 border-[#000000] h-6 mt-2" />
          </div>
          <div>
            <p className="font-black">Parent / Guardian Signature:</p>
            <div className="border-b-2 border-[#000000] h-6 mt-2" />
          </div>
        </div>
        <p className="text-[10px] font-black text-[#4B5563] text-center mt-3">
          ZE Software and AI Development Center · By Eyob Zewdie · +251976956895 · Butajir
        </p>
      </div>
    </div>
  );
};
