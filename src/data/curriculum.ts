import type { EducationLevel, EthMonthKey, FeeType, GradeName } from '../types/sis';

export interface SubjectDef {
  id: string;
  name_en: string;
  name_am: string;
}

export const ALL_GRADES: GradeName[] = [
  'KG 1',
  'KG 2',
  'KG 3',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
];

export const GRADE_LABELS_AM: Record<GradeName, string> = {
  'KG 1': 'ኬጂ 1 (KG 1)',
  'KG 2': 'ኬጂ 2 (KG 2)',
  'KG 3': 'ኬጂ 3 (KG 3)',
  'Grade 1': '1ኛ ክፍል',
  'Grade 2': '2ኛ ክፍል',
  'Grade 3': '3ኛ ክፍል',
  'Grade 4': '4ኛ ክፍል',
  'Grade 5': '5ኛ ክፍል',
  'Grade 6': '6ኛ ክፍል',
  'Grade 7': '7ኛ ክፍል',
  'Grade 8': '8ኛ ክፍል',
};

export function getEducationLevelForGrade(grade: GradeName): EducationLevel {
  if (grade === 'KG 1' || grade === 'KG 2' || grade === 'KG 3') {
    return 'KG';
  }
  if (grade === 'Grade 7' || grade === 'Grade 8') {
    return 'MIDDLE_7_8';
  }
  return 'PRIMARY_1_6';
}

// 1. Kindergarten (KG 1–KG 3) — 6 Integrated Learning Areas
export const KG_SUBJECTS: SubjectDef[] = [
  {
    id: 'kg_first_lang',
    name_en: 'First Language Development',
    name_am: 'የመጀመሪያ ቋንቋ እድገት',
  },
  {
    id: 'kg_env_science',
    name_en: 'Environmental Science',
    name_am: 'አካባቢ ሳይንስ',
  },
  {
    id: 'kg_personal_social',
    name_en: 'Personal and Social-Emotional Development',
    name_am: 'ግላዊና ማህበራዊ-ስሜታዊ እድገት',
  },
  {
    id: 'kg_math_numeracy',
    name_en: 'Mathematics and Early Numeracy',
    name_am: 'ሒሳብና ቀደምት የቁጥር ክህሎት',
  },
  {
    id: 'kg_arts',
    name_en: 'Performing and Visual Arts',
    name_am: 'የትወናና የምስል ጥበባት',
  },
  {
    id: 'kg_hpe',
    name_en: 'Health and Physical Education',
    name_am: 'ጤናና ሰውነት ማጎልመሻ',
  },
];

// 2. Lower and Upper Primary (Grades 1–6) — 8 Subjects
export const PRIMARY_1_6_SUBJECTS: SubjectDef[] = [
  {
    id: 'p_native_lang',
    name_en: 'Native Language',
    name_am: 'የአፍ መፍቻ ቋንቋ',
  },
  {
    id: 'p_federal_lang',
    name_en: 'Federal Language',
    name_am: 'የፌዴራል የሥራ ቋንቋ',
  },
  {
    id: 'p_english',
    name_en: 'English Language',
    name_am: 'እንግሊዝኛ ቋንቋ',
  },
  {
    id: 'p_math',
    name_en: 'Mathematics',
    name_am: 'ሒሳብ',
  },
  {
    id: 'p_env_science',
    name_en: 'Environmental Science',
    name_am: 'አካባቢ ሳይንስ',
  },
  {
    id: 'p_moral',
    name_en: 'Moral Education',
    name_am: 'ሥነ ምግባር ትምህርት',
  },
  {
    id: 'p_arts',
    name_en: 'Performing and Visual Arts',
    name_am: 'የትወናና የምስል ጥበባት',
  },
  {
    id: 'p_hpe',
    name_en: 'Health and Physical Education',
    name_am: 'ጤናና ሰውነት ማጎልመሻ',
  },
];

// 3. Middle-Level Primary (Grades 7–8) — 11 Subjects
export const MIDDLE_7_8_SUBJECTS: SubjectDef[] = [
  {
    id: 'm_native_lang',
    name_en: 'Native Language',
    name_am: 'የአፍ መፍቻ ቋንቋ',
  },
  {
    id: 'm_federal_lang',
    name_en: 'Federal Language',
    name_am: 'የፌዴራል የሥራ ቋንቋ',
  },
  {
    id: 'm_english',
    name_en: 'English Language',
    name_am: 'እንግሊዝኛ ቋንቋ',
  },
  {
    id: 'm_math',
    name_en: 'Mathematics',
    name_am: 'ሒሳብ',
  },
  {
    id: 'm_gen_science',
    name_en: 'General Science',
    name_am: 'አጠቃላይ ሳይንስ',
  },
  {
    id: 'm_social_science',
    name_en: 'Social Science',
    name_am: 'ማህበራዊ ሳይንስ',
  },
  {
    id: 'm_citizenship',
    name_en: 'Citizenship Education',
    name_am: 'የዜግነት ትምህርት',
  },
  {
    id: 'm_arts',
    name_en: 'Performing and Visual Arts',
    name_am: 'የትወናና የምስል ጥበባት',
  },
  {
    id: 'm_it',
    name_en: 'Information Technology (IT)',
    name_am: 'የኢንፎርሜሽን ቴክኖሎጂ',
  },
  {
    id: 'm_hpe',
    name_en: 'Health and Physical Education',
    name_am: 'ጤናና ሰውነት ማጎልመሻ',
  },
  {
    id: 'm_cte',
    name_en: 'Career and Technical Education',
    name_am: 'የሙያና ቴክኒክ ትምህርት',
  },
];

export function getSubjectsForLevel(level: EducationLevel): SubjectDef[] {
  switch (level) {
    case 'KG':
      return KG_SUBJECTS;
    case 'PRIMARY_1_6':
      return PRIMARY_1_6_SUBJECTS;
    case 'MIDDLE_7_8':
      return MIDDLE_7_8_SUBJECTS;
  }
}

export function getSubjectsForGrade(grade: GradeName): SubjectDef[] {
  return getSubjectsForLevel(getEducationLevelForGrade(grade));
}

export interface MonthDef {
  key: EthMonthKey;
  order: number;
  label_en: string;
  label_am: string;
  bilingual: string;
}

export const ACADEMIC_MONTHS: MonthDef[] = [
  { key: 'September', order: 1, label_en: 'September', label_am: 'መስከረም', bilingual: 'September / መስከረም' },
  { key: 'October', order: 2, label_en: 'October', label_am: 'ጥቅምት', bilingual: 'October / ጥቅምት' },
  { key: 'November', order: 3, label_en: 'November', label_am: 'ህዳር', bilingual: 'November / ህዳር' },
  { key: 'December', order: 4, label_en: 'December', label_am: 'ታህሳስ', bilingual: 'December / ታህሳስ' },
  { key: 'January', order: 5, label_en: 'January', label_am: 'ጥር', bilingual: 'January / ጥር' },
  { key: 'February', order: 6, label_en: 'February', label_am: 'የካቲት', bilingual: 'February / የካቲት' },
  { key: 'March', order: 7, label_en: 'March', label_am: 'መጋቢት', bilingual: 'March / መጋቢት' },
  { key: 'April', order: 8, label_en: 'April', label_am: 'ሚያዝያ', bilingual: 'April / ሚያዝያ' },
  { key: 'May', order: 9, label_en: 'May', label_am: 'ግንቦት', bilingual: 'May / ግንቦት' },
  { key: 'June', order: 10, label_en: 'June', label_am: 'ሰኔ', bilingual: 'June / ሰኔ' },
];

export interface FeeTypeDef {
  key: FeeType;
  label_en: string;
  label_am: string;
}

export const FEE_TYPES: FeeTypeDef[] = [
  { key: 'Registration', label_en: 'Registration Fee', label_am: 'የምዝገባ ክፍያ' },
  { key: 'Monthly Tuition', label_en: 'Monthly Tuition', label_am: 'ወርሃዊ የትምህርት ክፍያ' },
  { key: 'Transport', label_en: 'School Transport', label_am: 'የትራንስፖርት ክፍያ' },
  { key: 'Lunch', label_en: 'Lunch / Meal Fee', label_am: 'የምሳ ክፍያ' },
  { key: 'Educational Materials', label_en: 'Educational Materials', label_am: 'የትምህርት ቁሳቁስ ክፍያ' },
  { key: 'Examination', label_en: 'Examination Fee', label_am: 'የፈተና ክፍያ' },
  { key: 'Uniform', label_en: 'Uniform Fee', label_am: 'የደንብ ልብስ ክፍያ' },
  { key: 'Other Service Fees', label_en: 'Other Service Fees', label_am: 'ሌሎች የአገልግሎት ክፍያዎች' },
];
