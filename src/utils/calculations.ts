import { ACADEMIC_MONTHS, getEducationLevelForGrade, getSubjectsForGrade } from '../data/curriculum';
import type {
  AcademicRecord,
  EthMonthKey,
  FeeTransaction,
  GradeName,
  Language,
  MonthlyStudentFeeSummary,
  PaymentStatus,
  SchoolConfig,
  SISDatabase,
  Student,
} from '../types/sis';

// --- Sanitization & Validation ---
export function sanitizeText(value: unknown, maxLen = 240): string {
  if (typeof value !== 'string') return '';
  // Strip control characters and angle brackets to avoid markup injection
  let cleaned = value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim();
  // Neutralize spreadsheet formula-injection prefixes when importing/exporting
  if (/^[=+\-@\t\r]/.test(cleaned) && !/^\+\d/.test(cleaned)) {
    cleaned = `'${cleaned}`;
  }
  return cleaned.slice(0, maxLen);
}

export function sanitizePhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, 24);
}

export function clampScore(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num * 10) / 10));
}

export function splitMixedBilingualName(value: string): { en: string; am: string } {
  const trimmed = value.trim();
  if (!trimmed) return { en: '', am: '' };
  const amParts = trimmed.match(/[\u1200-\u137F\u1380-\u139F\u2D80-\u2DDF]+/g) || [];
  const enParts = trimmed.match(/[A-Za-z][A-Za-z' -]*/g) || [];
  return {
    en: enParts.map((s) => s.trim()).filter(Boolean).join(' '),
    am: amParts.map((s) => s.trim()).filter(Boolean).join(' '),
  };
}

export function normalizeStudentNames(student: Student): Student {
  const firstSplit = splitMixedBilingualName(student.first_name || '');
  const fatherSplit = splitMixedBilingualName(student.father_name || '');
  const grandSplit = splitMixedBilingualName(student.grandfather_name || '');

  const firstEn = firstSplit.en || (student.first_name_am ? '' : sanitizeText(student.first_name || '', 80));
  const fatherEn = fatherSplit.en || (student.father_name_am ? '' : sanitizeText(student.father_name || '', 80));
  const grandEn = grandSplit.en || (student.grandfather_name_am ? '' : sanitizeText(student.grandfather_name || '', 80));

  const firstAm = sanitizeText(student.first_name_am || '', 80) || firstSplit.am;
  const fatherAm = sanitizeText(student.father_name_am || '', 80) || fatherSplit.am;
  const grandAm = sanitizeText(student.grandfather_name_am || '', 80) || grandSplit.am;

  return {
    ...student,
    first_name: firstEn,
    father_name: fatherEn,
    grandfather_name: grandEn,
    first_name_am: firstAm,
    father_name_am: fatherAm,
    grandfather_name_am: grandAm,
  };
}

export function getStudentNameEn(
  student: Pick<Student, 'first_name' | 'father_name' | 'grandfather_name'>,
  includeGrandfather = true
): string {
  return [student.first_name, student.father_name, includeGrandfather ? student.grandfather_name : '']
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' ');
}

export function getStudentNameAm(
  student: Pick<Student, 'first_name_am' | 'father_name_am' | 'grandfather_name_am'>,
  includeGrandfather = true
): string {
  return [student.first_name_am, student.father_name_am, includeGrandfather ? student.grandfather_name_am : '']
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' ');
}

export function getStudentDisplayName(
  student: Pick<
    Student,
    'first_name' | 'father_name' | 'grandfather_name' | 'first_name_am' | 'father_name_am' | 'grandfather_name_am'
  >,
  lang: Language,
  includeGrandfather = true
): { en: string; am: string; primary: string; secondary: string } {
  const en = getStudentNameEn(student, includeGrandfather);
  const am = getStudentNameAm(student, includeGrandfather);
  if (lang === 'am') {
    return {
      en,
      am,
      primary: am || en,
      secondary: am && en ? en : '',
    };
  }
  return {
    en,
    am,
    primary: en || am,
    secondary: en && am ? am : '',
  };
}

export function validateStudentInput(student: Partial<Student>): string[] {
  const errors: string[] = [];
  if (!student.first_name?.trim() && !student.first_name_am?.trim()) {
    errors.push('Student first name (English or Amharic) is required.');
  }
  if (!student.father_name?.trim() && !student.father_name_am?.trim()) {
    errors.push("Father's name (English or Amharic) is required.");
  }
  if (!student.student_id?.trim()) errors.push('Student ID is required.');
  if (!student.grade) errors.push('Grade is required.');
  if (!student.city?.trim()) errors.push('Residential city is required (defaults to ቡታጅራ / Butajira).');
  return errors;
}

// --- Academic Calculations ---
export function computeSubjectAnnual(sem1: number | null, sem2: number | null): number | null {
  if (sem1 !== null && sem2 !== null) {
    return Math.round(((sem1 + sem2) / 2) * 10) / 10;
  }
  if (sem1 !== null) return sem1;
  if (sem2 !== null) return sem2;
  return null;
}

export interface AcademicComputedSummary {
  student_id: string;
  sem1Total: number;
  sem1Avg: number;
  sem2Total: number;
  sem2Avg: number;
  annualTotal: number;
  annualAvg: number;
  subjectCount: number;
  sem1Rank: number;
  sem2Rank: number;
  annualRank: number;
  letterGrade: string;
}

export function getEthiopianGradeDescriptor(avg: number): { letter: string; label_en: string; label_am: string } {
  if (avg >= 90) return { letter: 'A+', label_en: 'Excellent', label_am: 'እጅግ በጣም ጥሩ' };
  if (avg >= 80) return { letter: 'A', label_en: 'Very Good', label_am: 'በጣም ጥሩ' };
  if (avg >= 70) return { letter: 'B', label_en: 'Good', label_am: 'ጥሩ' };
  if (avg >= 60) return { letter: 'C', label_en: 'Satisfactory', label_am: 'አጥጋቢ' };
  if (avg >= 50) return { letter: 'D', label_en: 'Pass', label_am: 'ማለፊያ' };
  return { letter: 'F', label_en: 'Needs Improvement', label_am: 'መሻሻል ያለበት' };
}

export function computeRecordTotals(record: AcademicRecord | undefined, grade: GradeName) {
  const subjects = getSubjectsForGrade(grade);
  const subjectCount = subjects.length;
  let sem1Total = 0;
  let sem1Count = 0;
  let sem2Total = 0;
  let sem2Count = 0;
  let annualTotal = 0;
  let annualCount = 0;

  for (const subj of subjects) {
    const entry = record?.subject_scores.find((s) => s.subject_id === subj.id);
    const s1 = entry?.sem1 ?? null;
    const s2 = entry?.sem2 ?? null;
    const ann = computeSubjectAnnual(s1, s2);
    if (s1 !== null) {
      sem1Total += s1;
      sem1Count += 1;
    }
    if (s2 !== null) {
      sem2Total += s2;
      sem2Count += 1;
    }
    if (ann !== null) {
      annualTotal += ann;
      annualCount += 1;
    }
  }

  const sem1Avg = sem1Count > 0 ? Math.round((sem1Total / sem1Count) * 10) / 10 : 0;
  const sem2Avg = sem2Count > 0 ? Math.round((sem2Total / sem2Count) * 10) / 10 : 0;
  const annualAvg = annualCount > 0 ? Math.round((annualTotal / annualCount) * 10) / 10 : 0;

  return {
    sem1Total: Math.round(sem1Total * 10) / 10,
    sem1Avg,
    sem2Total: Math.round(sem2Total * 10) / 10,
    sem2Avg,
    annualTotal: Math.round(annualTotal * 10) / 10,
    annualAvg,
    subjectCount,
  };
}

export function computeClassRanks(
  students: Student[],
  records: AcademicRecord[],
  schoolId: string,
  grade: GradeName
): Record<string, AcademicComputedSummary> {
  const classmates = students.filter((s) => s.school_id === schoolId && s.grade === grade);
  const baseList = classmates.map((st) => {
    const rec = records.find((r) => r.student_id === st.student_id && r.school_id === schoolId);
    const totals = computeRecordTotals(rec, grade);
    return {
      student_id: st.student_id,
      ...totals,
      letterGrade: getEthiopianGradeDescriptor(totals.annualAvg).letter,
    };
  });

  const assignRanks = (items: typeof baseList, key: 'sem1Avg' | 'sem2Avg' | 'annualAvg') => {
    const sorted = [...items].sort((a, b) => b[key] - a[key]);
    const map: Record<string, number> = {};
    sorted.forEach((item, idx) => {
      if (idx > 0 && sorted[idx - 1][key] === item[key]) {
        map[item.student_id] = map[sorted[idx - 1].student_id];
      } else {
        map[item.student_id] = idx + 1;
      }
    });
    return map;
  };

  const r1 = assignRanks(baseList, 'sem1Avg');
  const r2 = assignRanks(baseList, 'sem2Avg');
  const rAnn = assignRanks(baseList, 'annualAvg');

  const out: Record<string, AcademicComputedSummary> = {};
  for (const item of baseList) {
    out[item.student_id] = {
      ...item,
      sem1Rank: r1[item.student_id] || 1,
      sem2Rank: r2[item.student_id] || 1,
      annualRank: rAnn[item.student_id] || 1,
    };
  }
  return out;
}

// --- Fee Formulas (Mirrors Excel SUMIFS, MAX, IF, SUM, COUNTIF) ---
export function getDefaultTuitionForGrade(school: SchoolConfig, grade: GradeName): number {
  const level = getEducationLevelForGrade(grade);
  if (level === 'KG') return school.fee_tariffs.kgTuition;
  if (level === 'PRIMARY_1_6') return school.fee_tariffs.primary1To6Tuition;
  return school.fee_tariffs.middle7To8Tuition;
}

export function derivePaymentStatus(
  totalDue: number,
  amountPaid: number,
  month: EthMonthKey,
  currentReferenceMonthOrder = 4 // December (4th month) as academic mid-year reference for overdue
): PaymentStatus {
  const balance = Math.max(0, totalDue - amountPaid);
  if (totalDue > 0 && balance <= 0) return 'PAID';
  if (amountPaid > 0 && balance > 0) return 'PARTIAL';
  const monthOrder = ACADEMIC_MONTHS.find((m) => m.key === month)?.order ?? 1;
  if (monthOrder < currentReferenceMonthOrder) return 'OVERDUE';
  return 'UNPAID';
}

export function computeMonthlyStudentFeeSummary(
  student: Student,
  school: SchoolConfig,
  month: EthMonthKey,
  transactions: FeeTransaction[],
  currentReferenceMonthOrder = 4
): MonthlyStudentFeeSummary {
  const matching = transactions.filter(
    (tx) => tx.school_id === school.school_id && tx.student_id === student.student_id && tx.month === month
  );

  // Tuition due defaults to grade tariff; additional non-tuition fees add to other_due
  const baseTuition = getDefaultTuitionForGrade(school, student.grade);
  const explicitOtherDue = matching
    .filter((tx) => tx.fee_type !== 'Monthly Tuition')
    .reduce((acc, tx) => acc + Math.max(0, tx.other_due || tx.amount_due || 0), 0);

  const tuitionDue =
    matching.some((tx) => tx.fee_type === 'Monthly Tuition' && tx.tuition_due > 0)
      ? Math.max(...matching.filter((tx) => tx.fee_type === 'Monthly Tuition').map((tx) => tx.tuition_due))
      : baseTuition;

  const totalDue = tuitionDue + explicitOtherDue;
  // SUMIFS equivalent: sum all payments for this student + month across split receipts
  const amountPaid = matching.reduce((acc, tx) => acc + Math.max(0, tx.amount_paid), 0);
  const balance = Math.max(0, totalDue - amountPaid);
  const status = derivePaymentStatus(totalDue, amountPaid, month, currentReferenceMonthOrder);

  const receiptNumbers = Array.from(new Set(matching.map((tx) => tx.receipt_number))).filter(Boolean);
  const sortedDates = matching.map((tx) => tx.payment_date).filter(Boolean).sort();
  const lastPaymentDate = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : '';

  return {
    student_id: student.student_id,
    student_name: getStudentNameEn(student, false) || getStudentNameAm(student, false),
    student_name_am: getStudentNameAm(student, false),
    grade: student.grade,
    section: student.section,
    month,
    tuition_due: tuitionDue,
    other_due: explicitOtherDue,
    total_due: totalDue,
    amount_paid: amountPaid,
    balance,
    status,
    receipt_numbers: receiptNumbers,
    last_payment_date: lastPaymentDate,
  };
}

export function aggregateReceiptTotals(transactions: FeeTransaction[], receiptNumber: string) {
  const lines = transactions.filter((tx) => tx.receipt_number === receiptNumber);
  const totalDue = lines.reduce((sum, l) => sum + Math.max(0, l.amount_due), 0);
  const totalPaid = lines.reduce((sum, l) => sum + Math.max(0, l.amount_paid), 0);
  const totalBalance = Math.max(0, totalDue - totalPaid);
  return { lines, totalDue, totalPaid, totalBalance };
}

export function computeMonthlyDashboardMetrics(
  students: Student[],
  school: SchoolConfig,
  transactions: FeeTransaction[],
  month: EthMonthKey
) {
  const schoolStudents = students.filter((s) => s.school_id === school.school_id);
  const summaries = schoolStudents.map((st) => computeMonthlyStudentFeeSummary(st, school, month, transactions));
  const totalDue = summaries.reduce((acc, s) => acc + s.total_due, 0);
  const totalPaid = summaries.reduce((acc, s) => acc + s.amount_paid, 0);
  const totalBalance = summaries.reduce((acc, s) => acc + s.balance, 0);
  const paidCount = summaries.filter((s) => s.status === 'PAID').length;
  const partialCount = summaries.filter((s) => s.status === 'PARTIAL').length;
  const unpaidCount = summaries.filter((s) => s.status === 'UNPAID').length;
  const overdueCount = summaries.filter((s) => s.status === 'OVERDUE').length;
  const collectionRate = totalDue > 0 ? Math.round((totalPaid / totalDue) * 1000) / 10 : 0;

  return {
    month,
    studentCount: schoolStudents.length,
    totalDue,
    totalPaid,
    totalBalance,
    paidCount,
    partialCount,
    unpaidCount,
    overdueCount,
    collectionRate,
    summaries,
  };
}

// --- Integrity Checksum & PIN Hashing ---
export function computeSyncChecksum(payload: unknown): string {
  const json = typeof payload === 'string' ? payload : JSON.stringify(payload);
  // Deterministic 64-bit dual-FNV-1a hex digest (runs cleanly in both Node & Browser)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < json.length; i++) {
    const ch = json.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `EZ-${h1.toString(16).padStart(8, '0').toUpperCase()}-${h2.toString(16).padStart(8, '0').toUpperCase()}`;
}

export async function hashPin(pin: string): Promise<string> {
  const normalized = `EZ-SIS-PIN-SALT:${pin.trim()}`;
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(normalized);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return computeSyncChecksum(normalized);
}

export function validateBackupPayload(raw: unknown): { valid: boolean; error?: string; db?: SISDatabase } {
  if (!raw || typeof raw !== 'object') return { valid: false, error: 'Backup payload is not a JSON object.' };
  const candidate = raw as Partial<SISDatabase> & { payload?: SISDatabase; checksum?: string };
  const db = candidate.payload ? candidate.payload : (candidate as SISDatabase);

  if (candidate.checksum && candidate.payload) {
    const expected = computeSyncChecksum(candidate.payload);
    if (expected !== candidate.checksum) {
      return { valid: false, error: `Integrity checksum mismatch (${candidate.checksum} != ${expected}).` };
    }
  }

  if (
    !Array.isArray(db.schools_config) ||
    !Array.isArray(db.students) ||
    !Array.isArray(db.academic_records) ||
    !Array.isArray(db.fee_transactions)
  ) {
    return { valid: false, error: 'Missing required relational tables in backup file.' };
  }

  return { valid: true, db };
}
