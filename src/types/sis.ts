export type Language = 'en' | 'am';

export type EducationLevel = 'KG' | 'PRIMARY_1_6' | 'MIDDLE_7_8';

export type GradeName =
  | 'KG 1'
  | 'KG 2'
  | 'KG 3'
  | 'Grade 1'
  | 'Grade 2'
  | 'Grade 3'
  | 'Grade 4'
  | 'Grade 5'
  | 'Grade 6'
  | 'Grade 7'
  | 'Grade 8';

export type EthMonthKey =
  | 'September'
  | 'October'
  | 'November'
  | 'December'
  | 'January'
  | 'February'
  | 'March'
  | 'April'
  | 'May'
  | 'June';

export type FeeType =
  | 'Registration'
  | 'Monthly Tuition'
  | 'Transport'
  | 'Lunch'
  | 'Educational Materials'
  | 'Examination'
  | 'Uniform'
  | 'Other Service Fees';

export type PaymentMethod = 'Cash' | 'Bank' | 'Telebirr';

export type PaymentStatus = 'PAID' | 'PARTIAL' | 'UNPAID' | 'OVERDUE';

export type AcademicTerm = 'Sem 1' | 'Sem 2' | 'Annual';

export interface FeeTariffConfig {
  kgTuition: number;
  primary1To6Tuition: number;
  middle7To8Tuition: number;
  registrationFee: number;
  transportFee: number;
  lunchFee: number;
  materialsFee: number;
  examFee: number;
  uniformFee: number;
  otherServiceFee: number;
}

// 1. schools_config (PK: school_id)
export interface SchoolConfig {
  school_id: string;
  name_en: string;
  name_am: string;
  motto_en: string;
  motto_am: string;
  logo: string;
  region_en: string;
  region_am: string;
  zone_en: string;
  zone_am: string;
  city_en: string;
  city_am: string;
  kebele_en: string;
  kebele_am: string;
  address_detail: string;
  phone: string;
  academic_year: string;
  active_grades: GradeName[];
  fee_tariffs: FeeTariffConfig;
}

// 2. students (PK: student_id, FK: school_id)
export interface Student {
  student_id: string;
  school_id: string;
  // Part 1: Basic Student Info (Separated English & Amharic Name fields)
  first_name: string;
  father_name: string;
  grandfather_name: string;
  first_name_am: string;
  father_name_am: string;
  grandfather_name_am: string;
  sex: 'Male' | 'Female';
  dob: string;
  nationality: string;
  birthplace: string;
  national_id: string;
  photo: string; // Base64 or image path
  // Part 2: Current Residential Address (7 fields)
  city: string; // Defaults to ቡታጅራ / Butajira
  sub_city: string;
  woreda: string;
  kebele: string;
  house_no: string;
  urban_rural: 'Urban' | 'Rural';
  home_tel: string;
  // Part 4: School & Registration Info (12 fields; school_name & student_id linked)
  academic_year: string;
  admission_date: string;
  education_level: EducationLevel;
  grade: GradeName;
  section: string;
  admission_type: 'Regular' | 'Transfer' | 'Scholarship';
  enrollment_status: 'New' | 'Returning';
  previous_school: string;
  previous_student_id: string;
  class_teacher: string;
  created_at: string;
  updated_at: string;
}

export interface PersonContact {
  full_name: string;
  education_level: string;
  occupation: string;
  workplace: string;
  phone: string;
  residential_address: string;
  relationship_or_sex: string;
}

// 3. parents_guardians (PK: guardian_id, FK: student_id)
export interface ParentGuardianRecord {
  guardian_id: string;
  student_id: string;
  father: PersonContact;
  mother: PersonContact;
  guardian: PersonContact;
}

// 4. health_special_needs (PK: health_id, FK: student_id)
export interface HealthSpecialNeeds {
  health_id: string;
  student_id: string;
  blood_group: string;
  allergies: string;
  chronic_conditions: string;
  disability_status: 'None' | 'Yes';
  disability_type: string;
  special_educational_needs: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relationship: string;
  medical_notes: string;
}

export interface SubjectScore {
  subject_id: string;
  sem1: number | null;
  sem2: number | null;
}

// 5. academic_records (PK: record_id, FK: student_id, school_id)
export interface AcademicRecord {
  record_id: string;
  student_id: string;
  school_id: string;
  academic_year: string;
  subject_scores: SubjectScore[];
  // Part 5: Academic Performance & Monitoring (10 fields)
  previous_results: string;
  current_results_summary: string;
  academic_progress: string;
  attendance_days_present: number;
  attendance_days_total: number;
  grade_repetition: 'No' | 'Yes';
  strengths: string;
  areas_for_improvement: string;
  behavioral_development: string;
  participation: string;
  awards_recognition: string;
  teacher_comment: string;
  director_comment: string;
}

// 6. fee_transactions (PK: receipt_number, FK: student_id, school_id)
export interface FeeTransaction {
  receipt_number: string; // PK (supports split payments sharing or distinct receipt line IDs)
  line_id: string;
  student_id: string;
  school_id: string;
  academic_year: string;
  month: EthMonthKey;
  fee_type: FeeType;
  tuition_due: number;
  other_due: number;
  amount_due: number;
  amount_paid: number;
  balance: number;
  payment_date: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  cashier_name: string;
  notes: string;
}

export interface MonthlyStudentFeeSummary {
  student_id: string;
  student_name: string;
  student_name_am: string;
  grade: GradeName;
  section: string;
  month: EthMonthKey;
  tuition_due: number;
  other_due: number;
  total_due: number;
  amount_paid: number;
  balance: number;
  status: PaymentStatus;
  receipt_numbers: string[];
  last_payment_date: string;
}

export interface BackupSnapshot {
  snapshot_id: string;
  created_at: string;
  label: string;
  kind: 'auto' | 'manual';
  checksum: string;
  record_counts: {
    schools: number;
    students: number;
    academics: number;
    fees: number;
  };
  payload: SISDatabase;
}

export interface SyncConfig {
  apps_script_url: string;
  last_sync_at: string;
  last_sync_status: string;
  auto_snapshot_enabled: boolean;
}

export interface SecurityConfig {
  pin_hash: string;
  pin_enabled: boolean;
  lock_timeout_minutes: number;
}

export interface SISDatabase {
  version: string;
  active_school_id: string;
  schools_config: SchoolConfig[];
  students: Student[];
  parents_guardians: ParentGuardianRecord[];
  health_special_needs: HealthSpecialNeeds[];
  academic_records: AcademicRecord[];
  fee_transactions: FeeTransaction[];
  sync_config: SyncConfig;
  security_config: SecurityConfig;
}

export type ActiveTab =
  | 'dashboard'
  | 'students'
  | 'academics'
  | 'finance'
  | 'health'
  | 'settings';
