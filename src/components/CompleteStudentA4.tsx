import React from 'react';
import { getSubjectsForGrade } from '../data/curriculum';
import type {
  AcademicRecord,
  HealthSpecialNeeds,
  ParentGuardianRecord,
  SchoolConfig,
  Student,
} from '../types/sis';
import {
  computeRecordTotals,
  computeSubjectAnnual,
  getStudentNameAm,
  getStudentNameEn,
} from '../utils/calculations';

interface CompleteStudentA4Props {
  school: SchoolConfig;
  student: Student;
  parentRecord?: ParentGuardianRecord;
  healthRecord?: HealthSpecialNeeds;
  academicRecord?: AcademicRecord;
}

export const CompleteStudentA4: React.FC<CompleteStudentA4Props> = ({
  school,
  student,
  parentRecord,
  healthRecord,
  academicRecord,
}) => {
  const subjects = getSubjectsForGrade(student.grade);
  const totals = computeRecordTotals(academicRecord, student.grade);
  const nameEn = getStudentNameEn(student);
  const nameAm = getStudentNameAm(student);

  return (
    <div className="a4-sheet p-6 bg-[#FFFFFF] text-[#000000] border border-[#000000] text-xs leading-snug">
      {/* Official School Header with Very Large Logo */}
      <div className="flex items-center justify-between gap-4 border-b-4 border-[#060E22] pb-3 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-20 h-20 rounded-full border-2 border-[#060E22] overflow-hidden shrink-0 bg-[#FFFFFF]">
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
            <h1 className="text-xl font-black text-[#060E22]">{school.name_en}</h1>
            <p className="text-sm font-black text-[#000000]">{school.name_am}</p>
            <p className="text-[11px] font-bold text-[#4B5563]">
              {school.region_am} ({school.region_en}) · {school.zone_am} ({school.zone_en}) · {school.city_am} ({school.city_en}) · {school.kebele_am} ({school.kebele_en})
            </p>
            <p className="text-[11px] font-black text-[#000000] mt-0.5">
              COMPLETE STUDENT RECORD FORM / የተማሪው ሙሉ የግል እና የትምህርት መዝገብ ({school.academic_year})
            </p>
          </div>
        </div>

        {/* Student Photo */}
        <div className="w-20 h-24 border-2 border-[#000000] bg-[#F9FAFB] flex items-center justify-center shrink-0 overflow-hidden">
          {student.photo ? (
            <img
              src={student.photo}
              alt={nameEn || nameAm}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[10px] font-black text-[#4B5563] text-center px-1">
              PHOTO
              <br />
              {student.student_id}
            </span>
          )}
        </div>
      </div>

      {/* Part 1: Basic Student Information */}
      <div className="mb-2.5">
        <div className="bg-[#060E22] text-[#FFFFFF] px-2.5 py-1 text-[11px] font-black">
          PART 1: የተማሪው መሠረታዊ የግል መረጃ (Basic Student Information)
        </div>
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Student Name (English)</td>
              <td className="border border-[#000000] px-2 py-1 font-extrabold w-1/4">
                {nameEn || '-'}
              </td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Student ID / መለያ</td>
              <td className="border border-[#000000] px-2 py-1 font-mono-num w-1/4">{student.student_id}</td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">የተማሪ ሙሉ ስም (አማርኛ)</td>
              <td className="border border-[#000000] px-2 py-1 font-extrabold" colSpan={3}>
                {nameAm || '-'}
              </td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Sex / ጾታ</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">{student.sex}</td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">DOB / የትውልድ ቀን</td>
              <td className="border border-[#000000] px-2 py-1 font-mono-num">{student.dob}</td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Nationality / ዜግነት</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">{student.nationality}</td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Birthplace / የትውልድ ቦታ</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">{student.birthplace}</td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">National ID / ብሔራዊ መታወቂያ</td>
              <td className="border border-[#000000] px-2 py-1 font-mono-num" colSpan={3}>
                {student.national_id || 'N/A'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Part 2: Current Residential Address */}
      <div className="mb-2.5">
        <div className="bg-[#060E22] text-[#FFFFFF] px-2.5 py-1 text-[11px] font-black">
          PART 2: የአሁኑ የመኖሪያ አድራሻ (Current Residential Address)
        </div>
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">City / ከተማ</td>
              <td className="border border-[#000000] px-2 py-1 font-black w-1/4">{student.city}</td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Sub-City / ክፍለ ከተማ</td>
              <td className="border border-[#000000] px-2 py-1 font-bold w-1/4">{student.sub_city}</td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Woreda / Kebele</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">
                {student.woreda} / {student.kebele}
              </td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">House No. / Urban-Rural</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">
                #{student.house_no} ({student.urban_rural})
              </td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Home Telephone / የቤት ስልክ</td>
              <td className="border border-[#000000] px-2 py-1 font-mono-num" colSpan={3}>
                {student.home_tel}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Part 3: Parent / Guardian Info */}
      <div className="mb-2.5">
        <div className="bg-[#060E22] text-[#FFFFFF] px-2.5 py-1 text-[11px] font-black">
          PART 3: የወላጅ ወይም የአሳዳጊ መረጃ (Parent or Guardian Information)
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr className="bg-[#E5E7EB] text-[#000000]">
              <th className="border border-[#000000] px-2 py-1 text-left font-black">Role</th>
              <th className="border border-[#000000] px-2 py-1 text-left font-black">Full Name</th>
              <th className="border border-[#000000] px-2 py-1 text-left font-black">Education / Occupation</th>
              <th className="border border-[#000000] px-2 py-1 text-left font-black">Phone &amp; Address</th>
            </tr>
          </thead>
          <tbody>
            {[
              { role: 'Father / አባት', data: parentRecord?.father },
              { role: 'Mother / እናት', data: parentRecord?.mother },
              { role: 'Guardian / አሳዳጊ', data: parentRecord?.guardian },
            ].map((row) => (
              <tr key={row.role}>
                <td className="border border-[#000000] px-2 py-1 font-black bg-[#F9FAFB]">{row.role}</td>
                <td className="border border-[#000000] px-2 py-1 font-bold">{row.data?.full_name || '-'}</td>
                <td className="border border-[#000000] px-2 py-1 font-bold">
                  {row.data?.education_level || '-'} / {row.data?.occupation || '-'} ({row.data?.workplace || '-'})
                </td>
                <td className="border border-[#000000] px-2 py-1 font-bold">
                  {row.data?.phone || '-'} · {row.data?.residential_address || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Part 4: School & Registration Information */}
      <div className="mb-2.5">
        <div className="bg-[#060E22] text-[#FFFFFF] px-2.5 py-1 text-[11px] font-black">
          PART 4: የትምህርት ቤትና የምዝገባ መረጃ (School &amp; Registration Information)
        </div>
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Grade &amp; Section / ክፍል</td>
              <td className="border border-[#000000] px-2 py-1 font-black w-1/4">
                {student.grade} — Section {student.section}
              </td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Admission Date</td>
              <td className="border border-[#000000] px-2 py-1 font-mono-num w-1/4">{student.admission_date}</td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Admission Type / Status</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">
                {student.admission_type} ({student.enrollment_status})
              </td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Class Teacher / መምህር</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">{student.class_teacher}</td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Previous School / ID</td>
              <td className="border border-[#000000] px-2 py-1 font-bold" colSpan={3}>
                {student.previous_school || 'N/A'} (ID: {student.previous_student_id || 'N/A'})
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Part 5: Academic Performance & Monitoring (with Center-Aligned Extra-Bold Scores) */}
      <div className="mb-2.5">
        <div className="bg-[#060E22] text-[#FFFFFF] px-2.5 py-1 text-[11px] font-black">
          PART 5: የትምህርት ክንውንና የተማሪ ክትትል መረጃ (Academic Performance &amp; Monitoring)
        </div>
        <table className="w-full border-collapse text-[10px] mb-1">
          <thead>
            <tr className="bg-[#E5E7EB] text-[#000000]">
              <th className="border border-[#000000] px-2 py-1 text-left font-black">Subject / Learning Area</th>
              <th className="border border-[#000000] px-2 py-1 score-cell-bold">1ኛ ሲሚስተር (Sem 1)</th>
              <th className="border border-[#000000] px-2 py-1 score-cell-bold">2ኛ ሲሚስተር (Sem 2)</th>
              <th className="border border-[#000000] px-2 py-1 score-cell-bold">ዓመታዊ አማካይ (Annual)</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((subj) => {
              const sc = academicRecord?.subject_scores.find((s) => s.subject_id === subj.id);
              const ann = computeSubjectAnnual(sc?.sem1 ?? null, sc?.sem2 ?? null);
              return (
                <tr key={subj.id}>
                  <td className="border border-[#000000] px-2 py-0.5 font-bold">
                    {subj.name_am} ({subj.name_en})
                  </td>
                  <td className="border border-[#000000] px-2 py-0.5 score-cell-bold">{sc?.sem1 ?? '-'}</td>
                  <td className="border border-[#000000] px-2 py-0.5 score-cell-bold">{sc?.sem2 ?? '-'}</td>
                  <td className="border border-[#000000] px-2 py-0.5 score-cell-bold">{ann ?? '-'}</td>
                </tr>
              );
            })}
            <tr className="bg-[#F9FAFB]">
              <td className="border border-[#000000] px-2 py-1 font-black">Average (%) / አማካይ ውጤት</td>
              <td className="border border-[#000000] px-2 py-1 score-cell-bold">{totals.sem1Avg}%</td>
              <td className="border border-[#000000] px-2 py-1 score-cell-bold">{totals.sem2Avg}%</td>
              <td className="border border-[#000000] px-2 py-1 score-cell-bold">{totals.annualAvg}%</td>
            </tr>
          </tbody>
        </table>
        <div className="grid grid-cols-2 gap-1 text-[10px] border border-[#000000] p-1.5 bg-[#F9FAFB]">
          <div><strong>Attendance:</strong> {academicRecord?.attendance_days_present ?? 0} / {academicRecord?.attendance_days_total ?? 180} days</div>
          <div><strong>Grade Repetition:</strong> {academicRecord?.grade_repetition || 'No'}</div>
          <div><strong>Strengths:</strong> {academicRecord?.strengths || '-'}</div>
          <div><strong>Behavioral Development:</strong> {academicRecord?.behavioral_development || '-'}</div>
          <div><strong>Participation:</strong> {academicRecord?.participation || '-'}</div>
          <div><strong>Awards:</strong> {academicRecord?.awards_recognition || '-'}</div>
        </div>
      </div>

      {/* Part 6: Health & Special Support Needs */}
      <div className="mb-3">
        <div className="bg-[#060E22] text-[#FFFFFF] px-2.5 py-1 text-[11px] font-black">
          PART 6: የጤናና የልዩ ድጋፍ ፍላጎት መረጃ (Health &amp; Special Support Needs)
        </div>
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Blood Group / Allergies</td>
              <td className="border border-[#000000] px-2 py-1 font-bold w-1/4">
                {healthRecord?.blood_group || 'Unknown'} · {healthRecord?.allergies || 'None'}
              </td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black w-1/4">Chronic / Disability</td>
              <td className="border border-[#000000] px-2 py-1 font-bold w-1/4">
                {healthRecord?.chronic_conditions || 'None'} / {healthRecord?.disability_status || 'None'} ({healthRecord?.disability_type || 'N/A'})
              </td>
            </tr>
            <tr>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Special Needs</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">{healthRecord?.special_educational_needs || 'None'}</td>
              <td className="border border-[#000000] px-2 py-1 bg-[#F9FAFB] font-black">Emergency Contact</td>
              <td className="border border-[#000000] px-2 py-1 font-bold">
                {healthRecord?.emergency_contact_name || '-'} ({healthRecord?.emergency_contact_relationship || '-'}) · {healthRecord?.emergency_contact_phone || '-'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Signatures & Attribution */}
      <div className="grid grid-cols-3 gap-4 pt-3 border-t-2 border-[#000000] text-[10px]">
        <div>
          <p className="font-black">Class Teacher Signature:</p>
          <div className="border-b border-[#000000] h-5 mt-1" />
        </div>
        <div>
          <p className="font-black">Parent / Guardian Signature:</p>
          <div className="border-b border-[#000000] h-5 mt-1" />
        </div>
        <div>
          <p className="font-black">School Director Seal &amp; Date:</p>
          <div className="border-b border-[#000000] h-5 mt-1" />
        </div>
      </div>
      <p className="text-[9px] font-black text-[#4B5563] text-center mt-2">
        ZE Software and AI Development Center · By Eyob Zewdie · +251976956895 · Butajir
      </p>
    </div>
  );
};
