import React, { useState } from 'react';
import { Lock, Save, Upload, X } from 'lucide-react';
import { ALL_GRADES, getEducationLevelForGrade, getSubjectsForGrade } from '../data/curriculum';
import { t } from '../data/i18n';
import type {
  AcademicRecord,
  GradeName,
  HealthSpecialNeeds,
  Language,
  ParentGuardianRecord,
  SchoolConfig,
  Student,
} from '../types/sis';
import { clampScore, sanitizePhone, sanitizeText, validateStudentInput } from '../utils/calculations';

interface StudentFormModalProps {
  lang: Language;
  school: SchoolConfig;
  existingStudent?: Student;
  existingParent?: ParentGuardianRecord;
  existingHealth?: HealthSpecialNeeds;
  existingAcademic?: AcademicRecord;
  isUnlocked: boolean;
  onRequestUnlock: () => void;
  onSave: (payload: {
    student: Student;
    parent: ParentGuardianRecord;
    health: HealthSpecialNeeds;
    academic: AcademicRecord;
  }) => void;
  onClose: () => void;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  lang,
  school,
  existingStudent,
  existingParent,
  existingHealth,
  existingAcademic,
  isUnlocked,
  onRequestUnlock,
  onSave,
  onClose,
}) => {
  const dict = t(lang);
  const [activePart, setActivePart] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [errors, setErrors] = useState<string[]>([]);

  const generatedId =
    existingStudent?.student_id ||
    `${school.school_id.slice(0, 2)}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;

  const [student, setStudent] = useState<Student>(
    existingStudent || {
      student_id: generatedId,
      school_id: school.school_id,
      first_name: '',
      father_name: '',
      grandfather_name: '',
      first_name_am: '',
      father_name_am: '',
      grandfather_name_am: '',
      sex: 'Male',
      dob: '2016-01-01',
      nationality: 'Ethiopian (ኢትዮጵያዊ)',
      birthplace: 'ቡታጅራ (Butajira)',
      national_id: '',
      photo: '',
      city: 'ቡታጅራ (Butajira)',
      sub_city: 'ቡታጅራ ከተማ አስተዳደር (Butajira City Admin)',
      woreda: 'ቡታጅራ (Butajira)',
      kebele: `${school.kebele_am} (${school.kebele_en})`,
      house_no: '',
      urban_rural: 'Urban',
      home_tel: '',
      academic_year: school.academic_year,
      admission_date: new Date().toISOString().slice(0, 10),
      education_level: 'PRIMARY_1_6',
      grade: 'Grade 1',
      section: 'A',
      admission_type: 'Regular',
      enrollment_status: 'New',
      previous_school: '',
      previous_student_id: '',
      class_teacher: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  );

  const [parent, setParent] = useState<ParentGuardianRecord>(
    existingParent || {
      guardian_id: `GRD-${generatedId}`,
      student_id: generatedId,
      father: {
        full_name: '',
        education_level: '',
        occupation: '',
        workplace: 'ቡታጅራ (Butajira)',
        phone: '',
        residential_address: 'ቡታጅራ (Butajira)',
        relationship_or_sex: 'Father / Male',
      },
      mother: {
        full_name: '',
        education_level: '',
        occupation: '',
        workplace: 'ቡታጅራ (Butajira)',
        phone: '',
        residential_address: 'ቡታጅራ (Butajira)',
        relationship_or_sex: 'Mother / Female',
      },
      guardian: {
        full_name: '',
        education_level: '',
        occupation: '',
        workplace: 'ቡታጅራ (Butajira)',
        phone: '',
        residential_address: 'ቡታጅራ (Butajira)',
        relationship_or_sex: 'Guardian',
      },
    }
  );

  const [health, setHealth] = useState<HealthSpecialNeeds>(
    existingHealth || {
      health_id: `HLT-${generatedId}`,
      student_id: generatedId,
      blood_group: 'O+',
      allergies: 'None',
      chronic_conditions: 'None',
      disability_status: 'None',
      disability_type: 'N/A',
      special_educational_needs: 'None',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      emergency_contact_relationship: 'Parent',
      medical_notes: '',
    }
  );

  const [academic, setAcademic] = useState<AcademicRecord>(
    existingAcademic || {
      record_id: `ACA-${generatedId}`,
      student_id: generatedId,
      school_id: school.school_id,
      academic_year: school.academic_year,
      subject_scores: getSubjectsForGrade(student.grade).map((s) => ({
        subject_id: s.id,
        sem1: null,
        sem2: null,
      })),
      previous_results: '',
      current_results_summary: '',
      academic_progress: 'Steady progress',
      attendance_days_present: 175,
      attendance_days_total: 180,
      grade_repetition: 'No',
      strengths: '',
      areas_for_improvement: '',
      behavioral_development: 'Good conduct',
      participation: 'Active in class',
      awards_recognition: '',
      teacher_comment: '',
      director_comment: '',
    }
  );

  const handleGradeChange = (nextGrade: GradeName) => {
    const level = getEducationLevelForGrade(nextGrade);
    const nextSubjects = getSubjectsForGrade(nextGrade);
    setStudent((prev) => ({ ...prev, grade: nextGrade, education_level: level }));
    setAcademic((prev) => ({
      ...prev,
      subject_scores: nextSubjects.map((s) => {
        const match = prev.subject_scores.find((old) => old.subject_id === s.id);
        return match || { subject_id: s.id, sem1: null, sem2: null };
      }),
    }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setStudent((prev) => ({ ...prev, photo: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedStudent: Student = {
      ...student,
      student_id: sanitizeText(student.student_id, 40),
      first_name: sanitizeText(student.first_name, 80),
      father_name: sanitizeText(student.father_name, 80),
      grandfather_name: sanitizeText(student.grandfather_name, 80),
      first_name_am: sanitizeText(student.first_name_am || '', 80),
      father_name_am: sanitizeText(student.father_name_am || '', 80),
      grandfather_name_am: sanitizeText(student.grandfather_name_am || '', 80),
      nationality: sanitizeText(student.nationality, 60),
      birthplace: sanitizeText(student.birthplace, 80),
      national_id: sanitizeText(student.national_id, 60),
      city: sanitizeText(student.city, 80) || 'ቡታጅራ (Butajira)',
      sub_city: sanitizeText(student.sub_city, 80),
      woreda: sanitizeText(student.woreda, 80),
      kebele: sanitizeText(student.kebele, 80),
      house_no: sanitizeText(student.house_no, 40),
      home_tel: sanitizePhone(student.home_tel),
      previous_school: sanitizeText(student.previous_school, 100),
      previous_student_id: sanitizeText(student.previous_student_id, 40),
      class_teacher: sanitizeText(student.class_teacher, 80),
      updated_at: new Date().toISOString(),
    };

    const validationErrors = validateStudentInput(cleanedStudent);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setActivePart(1);
      return;
    }

    const cleanedParent: ParentGuardianRecord = {
      ...parent,
      student_id: cleanedStudent.student_id,
      guardian_id: `GRD-${cleanedStudent.student_id}`,
      father: { ...parent.father, phone: sanitizePhone(parent.father.phone) },
      mother: { ...parent.mother, phone: sanitizePhone(parent.mother.phone) },
      guardian: { ...parent.guardian, phone: sanitizePhone(parent.guardian.phone) },
    };

    const cleanedHealth: HealthSpecialNeeds = {
      ...health,
      student_id: cleanedStudent.student_id,
      health_id: `HLT-${cleanedStudent.student_id}`,
      emergency_contact_phone: sanitizePhone(health.emergency_contact_phone),
    };

    const cleanedAcademic: AcademicRecord = {
      ...academic,
      student_id: cleanedStudent.student_id,
      record_id: `ACA-${cleanedStudent.student_id}`,
      school_id: school.school_id,
    };

    onSave({
      student: cleanedStudent,
      parent: cleanedParent,
      health: cleanedHealth,
      academic: cleanedAcademic,
    });
  };

  const parts = [
    { id: 1 as const, label: dict.students.part1 },
    { id: 2 as const, label: dict.students.part2 },
    { id: 3 as const, label: dict.students.part3 },
    { id: 4 as const, label: dict.students.part4 },
    { id: 5 as const, label: dict.students.part5 },
    { id: 6 as const, label: dict.students.part6 },
  ];

  const inputClass =
    'w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold text-[#000000] focus:outline-none focus:bg-[#FFFFFF]';
  const labelClass = 'block text-xs sm:text-sm font-black text-[#000000] mb-1';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={existingStudent ? dict.students.editStudent : dict.students.registerNew}
      className="no-print fixed inset-0 z-50 bg-[#000000]/75 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="bg-[#FFFFFF] border-4 border-[#000000] rounded-xl w-full max-w-5xl max-h-[94dvh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#060E22] text-[#FFFFFF] px-4 sm:px-5 py-3 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-black truncate">
              {existingStudent ? dict.students.editStudent : dict.students.registerNew}
            </h2>
            <p className="text-xs font-extrabold text-[#E5E7EB] truncate">
              {school.name_en} · {student.student_id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center bg-[#FFFFFF] text-[#000000] rounded-lg hover:bg-[#E5E7EB] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 6-Part Navigation Tabs */}
        <div className="bg-[#E5E7EB] border-b-2 border-[#000000] px-3 sm:px-4 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {parts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePart(p.id)}
              className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activePart === p.id
                  ? 'bg-[#060E22] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#000000] border border-[#000000] hover:bg-[#F9FAFB]'
              }`}
            >
              Part {p.id}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 sm:space-y-5">
          {errors.length > 0 && (
            <div role="alert" className="p-3 bg-[#060E22] text-[#FFFFFF] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black space-y-1">
              {errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          {activePart === 1 && (
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
                {dict.students.part1}
              </h3>
              <div className="p-3.5 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl space-y-3">
                <h4 className="text-xs sm:text-sm font-black text-[#060E22]">
                  {dict.students.englishNameSection}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="student-first-name-en" className={labelClass}>
                      {dict.students.firstName} *
                    </label>
                    <input
                      id="student-first-name-en"
                      className={inputClass}
                      placeholder="e.g. Abel"
                      value={student.first_name}
                      onChange={(e) => setStudent({ ...student, first_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="student-father-name-en" className={labelClass}>
                      {dict.students.fatherName} *
                    </label>
                    <input
                      id="student-father-name-en"
                      className={inputClass}
                      placeholder="e.g. Dawit"
                      value={student.father_name}
                      onChange={(e) => setStudent({ ...student, father_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="student-grandfather-name-en" className={labelClass}>
                      {dict.students.grandfatherName}
                    </label>
                    <input
                      id="student-grandfather-name-en"
                      className={inputClass}
                      placeholder="e.g. Bekele"
                      value={student.grandfather_name}
                      onChange={(e) => setStudent({ ...student, grandfather_name: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl space-y-3">
                <h4 className="text-xs sm:text-sm font-black text-[#060E22]">
                  {dict.students.amharicNameSection}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="student-first-name-am" className={labelClass}>
                      {dict.students.firstNameAm}
                    </label>
                    <input
                      id="student-first-name-am"
                      className={inputClass}
                      placeholder="ለምሳሌ፡ አቤል"
                      value={student.first_name_am || ''}
                      onChange={(e) => setStudent({ ...student, first_name_am: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="student-father-name-am" className={labelClass}>
                      {dict.students.fatherNameAm}
                    </label>
                    <input
                      id="student-father-name-am"
                      className={inputClass}
                      placeholder="ለምሳሌ፡ ዳዊት"
                      value={student.father_name_am || ''}
                      onChange={(e) => setStudent({ ...student, father_name_am: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="student-grandfather-name-am" className={labelClass}>
                      {dict.students.grandfatherNameAm}
                    </label>
                    <input
                      id="student-grandfather-name-am"
                      className={inputClass}
                      placeholder="ለምሳሌ፡ በቀለ"
                      value={student.grandfather_name_am || ''}
                      onChange={(e) => setStudent({ ...student, grandfather_name_am: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>{dict.students.sex}</label>
                  <select
                    className={inputClass}
                    value={student.sex}
                    onChange={(e) => setStudent({ ...student, sex: e.target.value as 'Male' | 'Female' })}
                  >
                    <option value="Male">Male / ወንድ</option>
                    <option value="Female">Female / ሴት</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{dict.students.dob}</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={student.dob}
                    onChange={(e) => setStudent({ ...student, dob: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.nationality}</label>
                  <input
                    className={inputClass}
                    value={student.nationality}
                    onChange={(e) => setStudent({ ...student, nationality: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.birthplace}</label>
                  <input
                    className={inputClass}
                    value={student.birthplace}
                    onChange={(e) => setStudent({ ...student, birthplace: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.studentId} *</label>
                  <input
                    className={inputClass}
                    value={student.student_id}
                    onChange={(e) => setStudent({ ...student, student_id: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.nationalId}</label>
                  <input
                    className={inputClass}
                    value={student.national_id}
                    onChange={(e) => setStudent({ ...student, national_id: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-4 pt-2">
                  <div className="w-20 h-20 rounded-lg border-2 border-[#000000] bg-[#F9FAFB] overflow-hidden flex items-center justify-center shrink-0">
                    {student.photo ? (
                      <img src={student.photo} alt="Student" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs font-black text-[#4B5563]">No Photo</span>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer hover:bg-[#000000]">
                    <Upload className="w-4 h-4" />
                    <span>{dict.students.photo}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                </div>
              </div>
            </div>
          )}

          {activePart === 2 && (
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
                {dict.students.part2}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>{dict.students.city} *</label>
                  <input
                    className={inputClass}
                    value={student.city}
                    onChange={(e) => setStudent({ ...student, city: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.subCity}</label>
                  <input
                    className={inputClass}
                    value={student.sub_city}
                    onChange={(e) => setStudent({ ...student, sub_city: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.woreda}</label>
                  <input
                    className={inputClass}
                    value={student.woreda}
                    onChange={(e) => setStudent({ ...student, woreda: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.kebele}</label>
                  <input
                    className={inputClass}
                    value={student.kebele}
                    onChange={(e) => setStudent({ ...student, kebele: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.houseNo}</label>
                  <input
                    className={inputClass}
                    value={student.house_no}
                    onChange={(e) => setStudent({ ...student, house_no: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.urbanRural}</label>
                  <select
                    className={inputClass}
                    value={student.urban_rural}
                    onChange={(e) => setStudent({ ...student, urban_rural: e.target.value as 'Urban' | 'Rural' })}
                  >
                    <option value="Urban">Urban / ከተማ</option>
                    <option value="Rural">Rural / ገጠር</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{dict.students.homeTel}</label>
                  <input
                    className={inputClass}
                    value={student.home_tel}
                    onChange={(e) => setStudent({ ...student, home_tel: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {activePart === 3 && (
            <div className="space-y-6">
              <h3 className="text-base sm:text-lg font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
                {dict.students.part3}
              </h3>
              {(['father', 'mother', 'guardian'] as const).map((roleKey) => {
                const sectionTitle =
                  roleKey === 'father'
                    ? dict.students.fatherSection
                    : roleKey === 'mother'
                      ? dict.students.motherSection
                      : dict.students.guardianSection;
                const data = parent[roleKey];
                const updateRole = (field: keyof typeof data, val: string) => {
                  setParent((prev) => ({
                    ...prev,
                    [roleKey]: { ...prev[roleKey], [field]: val },
                  }));
                };
                return (
                  <div key={roleKey} className="p-4 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl space-y-3">
                    <h4 className="text-sm font-black text-[#060E22]">{sectionTitle}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className={labelClass}>{dict.students.fullName}</label>
                        <input
                          className={inputClass}
                          value={data.full_name}
                          onChange={(e) => updateRole('full_name', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{dict.students.educationLevel}</label>
                        <input
                          className={inputClass}
                          value={data.education_level}
                          onChange={(e) => updateRole('education_level', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{dict.students.occupation}</label>
                        <input
                          className={inputClass}
                          value={data.occupation}
                          onChange={(e) => updateRole('occupation', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{dict.students.workplace}</label>
                        <input
                          className={inputClass}
                          value={data.workplace}
                          onChange={(e) => updateRole('workplace', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{dict.students.phone}</label>
                        <input
                          className={inputClass}
                          value={data.phone}
                          onChange={(e) => updateRole('phone', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{dict.students.address}</label>
                        <input
                          className={inputClass}
                          value={data.residential_address}
                          onChange={(e) => updateRole('residential_address', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{dict.students.relationshipOrSex}</label>
                        <input
                          className={inputClass}
                          value={data.relationship_or_sex}
                          onChange={(e) => updateRole('relationship_or_sex', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activePart === 4 && (
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
                {dict.students.part4}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>{dict.students.schoolName}</label>
                  <input className={inputClass} value={school.name_en} disabled />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.academicYear}</label>
                  <input
                    className={inputClass}
                    value={student.academic_year}
                    onChange={(e) => setStudent({ ...student, academic_year: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.admissionDate}</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={student.admission_date}
                    onChange={(e) => setStudent({ ...student, admission_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.grade}</label>
                  <select
                    className={inputClass}
                    value={student.grade}
                    onChange={(e) => handleGradeChange(e.target.value as GradeName)}
                  >
                    {ALL_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{dict.students.section}</label>
                  <input
                    className={inputClass}
                    value={student.section}
                    onChange={(e) => setStudent({ ...student, section: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.eduLevel}</label>
                  <input className={inputClass} value={student.education_level} disabled />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.admissionType}</label>
                  <select
                    className={inputClass}
                    value={student.admission_type}
                    onChange={(e) =>
                      setStudent({
                        ...student,
                        admission_type: e.target.value as 'Regular' | 'Transfer' | 'Scholarship',
                      })
                    }
                  >
                    <option value="Regular">Regular / መደበኛ</option>
                    <option value="Transfer">Transfer / ዝውውር</option>
                    <option value="Scholarship">Scholarship / ነጻ ትምህርት</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{dict.students.enrollmentStatus}</label>
                  <select
                    className={inputClass}
                    value={student.enrollment_status}
                    onChange={(e) =>
                      setStudent({ ...student, enrollment_status: e.target.value as 'New' | 'Returning' })
                    }
                  >
                    <option value="New">New Student / አዲስ ተማሪ</option>
                    <option value="Returning">Returning Student / ነባር ተማሪ</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{dict.students.classTeacher}</label>
                  <input
                    className={inputClass}
                    value={student.class_teacher}
                    onChange={(e) => setStudent({ ...student, class_teacher: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.previousSchool}</label>
                  <input
                    className={inputClass}
                    value={student.previous_school}
                    onChange={(e) => setStudent({ ...student, previous_school: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>{dict.students.previousStudentId}</label>
                  <input
                    className={inputClass}
                    value={student.previous_student_id}
                    onChange={(e) => setStudent({ ...student, previous_student_id: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {activePart === 5 && (
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
                {dict.students.part5}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-[#060E22] text-[#FFFFFF]">
                      <th className="px-3 py-2 text-xs font-black text-left border border-[#000000]">
                        {dict.academics.subjectCol}
                      </th>
                      <th className="px-3 py-2 text-xs score-cell-bold border border-[#000000]">
                        {dict.academics.sem1Header}
                      </th>
                      <th className="px-3 py-2 text-xs score-cell-bold border border-[#000000]">
                        {dict.academics.sem2Header}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {getSubjectsForGrade(student.grade).map((subj) => {
                      const entry = academic.subject_scores.find((s) => s.subject_id === subj.id);
                      const updateScore = (term: 'sem1' | 'sem2', val: string) => {
                        const clamped = clampScore(val);
                        setAcademic((prev) => ({
                          ...prev,
                          subject_scores: prev.subject_scores.map((s) =>
                            s.subject_id === subj.id ? { ...s, [term]: clamped } : s
                          ),
                        }));
                      };
                      return (
                        <tr key={subj.id} className="border-b border-[#E5E7EB]">
                          <td className="px-3 py-2 text-xs sm:text-sm font-black border border-[#E5E7EB]">
                            {subj.name_am} ({subj.name_en})
                          </td>
                          <td className="px-2 py-1.5 border border-[#E5E7EB] text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.5}
                              value={entry?.sem1 ?? ''}
                              onChange={(e) => updateScore('sem1', e.target.value)}
                              className="w-24 px-2 py-1.5 bg-[#F9FAFB] border-2 border-[#000000] rounded score-cell-bold text-sm"
                            />
                          </td>
                          <td className="px-2 py-1.5 border border-[#E5E7EB] text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.5}
                              value={entry?.sem2 ?? ''}
                              onChange={(e) => updateScore('sem2', e.target.value)}
                              className="w-24 px-2 py-1.5 bg-[#F9FAFB] border-2 border-[#000000] rounded score-cell-bold text-sm"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className={labelClass}>Previous Results / የቀድሞ ውጤት</label>
                  <input
                    className={inputClass}
                    value={academic.previous_results}
                    onChange={(e) => setAcademic({ ...academic, previous_results: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Current Results / የአሁን ውጤት</label>
                  <input
                    className={inputClass}
                    value={academic.current_results_summary}
                    onChange={(e) => setAcademic({ ...academic, current_results_summary: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Attendance Days Present (out of {academic.attendance_days_total})</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={academic.attendance_days_present}
                    onChange={(e) =>
                      setAcademic({ ...academic, attendance_days_present: Number(e.target.value) || 0 })
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Grade Repetition / ክፍል መድገም</label>
                  <select
                    className={inputClass}
                    value={academic.grade_repetition}
                    onChange={(e) =>
                      setAcademic({ ...academic, grade_repetition: e.target.value as 'No' | 'Yes' })
                    }
                  >
                    <option value="No">No / አይ</option>
                    <option value="Yes">Yes / አዎ</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Strengths / ጠንካራ ጎኖች</label>
                  <input
                    className={inputClass}
                    value={academic.strengths}
                    onChange={(e) => setAcademic({ ...academic, strengths: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Areas for Improvement / መሻሻል ያለባቸው</label>
                  <input
                    className={inputClass}
                    value={academic.areas_for_improvement}
                    onChange={(e) => setAcademic({ ...academic, areas_for_improvement: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Behavioral Development / የሥነ ምግባር እድገት</label>
                  <input
                    className={inputClass}
                    value={academic.behavioral_development}
                    onChange={(e) => setAcademic({ ...academic, behavioral_development: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Participation &amp; Awards / ተሳትፎ እና ሽልማት</label>
                  <input
                    className={inputClass}
                    value={academic.awards_recognition}
                    onChange={(e) => setAcademic({ ...academic, awards_recognition: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {activePart === 6 && (
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
                {dict.students.part6}
              </h3>
              {!isUnlocked ? (
                <div className="p-6 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl text-center space-y-3">
                  <Lock className="w-8 h-8 mx-auto text-[#060E22]" />
                  <p className="text-sm font-black text-[#000000]">
                    Health &amp; Special Needs records are protected by Security PIN.
                  </p>
                  <button
                    type="button"
                    onClick={onRequestUnlock}
                    className="px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-sm font-black cursor-pointer"
                  >
                    Unlock in Health Module
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>{dict.health.bloodGroup}</label>
                    <input
                      className={inputClass}
                      value={health.blood_group}
                      onChange={(e) => setHealth({ ...health, blood_group: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.allergies}</label>
                    <input
                      className={inputClass}
                      value={health.allergies}
                      onChange={(e) => setHealth({ ...health, allergies: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.chronicConditions}</label>
                    <input
                      className={inputClass}
                      value={health.chronic_conditions}
                      onChange={(e) => setHealth({ ...health, chronic_conditions: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.disabilityStatus}</label>
                    <select
                      className={inputClass}
                      value={health.disability_status}
                      onChange={(e) =>
                        setHealth({ ...health, disability_status: e.target.value as 'None' | 'Yes' })
                      }
                    >
                      <option value="None">None / የለም</option>
                      <option value="Yes">Yes / አለ</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.disabilityType}</label>
                    <input
                      className={inputClass}
                      value={health.disability_type}
                      onChange={(e) => setHealth({ ...health, disability_type: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.specialNeeds}</label>
                    <input
                      className={inputClass}
                      value={health.special_educational_needs}
                      onChange={(e) => setHealth({ ...health, special_educational_needs: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.emergencyName}</label>
                    <input
                      className={inputClass}
                      value={health.emergency_contact_name}
                      onChange={(e) => setHealth({ ...health, emergency_contact_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.emergencyPhone}</label>
                    <input
                      className={inputClass}
                      value={health.emergency_contact_phone}
                      onChange={(e) => setHealth({ ...health, emergency_contact_phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{dict.health.emergencyRel}</label>
                    <input
                      className={inputClass}
                      value={health.emergency_contact_relationship}
                      onChange={(e) => setHealth({ ...health, emergency_contact_relationship: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className={labelClass}>{dict.health.medicalNotes}</label>
                    <textarea
                      rows={2}
                      className={inputClass}
                      value={health.medical_notes}
                      onChange={(e) => setHealth({ ...health, medical_notes: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer */}
          <div className="pt-4 border-t-2 border-[#000000] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2">
              {activePart > 1 && (
                <button
                  type="button"
                  onClick={() => setActivePart((p) => (p > 1 ? ((p - 1) as 1 | 2 | 3 | 4 | 5 | 6) : p))}
                  className="flex-1 sm:flex-initial px-4 py-2.5 min-h-[44px] bg-[#E5E7EB] text-[#000000] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
                >
                  Previous Part
                </button>
              )}
              {activePart < 6 && (
                <button
                  type="button"
                  onClick={() => setActivePart((p) => (p < 6 ? ((p + 1) as 1 | 2 | 3 | 4 | 5 | 6) : p))}
                  className="flex-1 sm:flex-initial px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
                >
                  Next Part
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
              >
                {dict.students.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>{dict.students.saveStudent}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
