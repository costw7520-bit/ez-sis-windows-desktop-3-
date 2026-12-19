import test from 'node:test';
import assert from 'node:assert/strict';
import { getSubjectsForGrade, ACADEMIC_MONTHS, FEE_TYPES } from '../data/curriculum';
import { buildSeedDatabase } from '../data/seedData';
import {
  aggregateReceiptTotals,
  computeClassRanks,
  computeMonthlyDashboardMetrics,
  computeMonthlyStudentFeeSummary,
  computeSubjectAnnual,
  computeSyncChecksum,
  derivePaymentStatus,
  getStudentDisplayName,
  getStudentNameAm,
  getStudentNameEn,
  normalizeStudentNames,
  sanitizePhone,
  sanitizeText,
  splitMixedBilingualName,
  validateBackupPayload,
} from './calculations';

test('Ethiopian curriculum subject counts match KG (6), Grades 1-6 (8), and Grades 7-8 (11)', () => {
  assert.equal(getSubjectsForGrade('KG 1').length, 6);
  assert.equal(getSubjectsForGrade('KG 3').length, 6);
  assert.equal(getSubjectsForGrade('Grade 1').length, 8);
  assert.equal(getSubjectsForGrade('Grade 6').length, 8);
  assert.equal(getSubjectsForGrade('Grade 7').length, 11);
  assert.equal(getSubjectsForGrade('Grade 8').length, 11);
  assert.equal(ACADEMIC_MONTHS.length, 10);
  assert.equal(FEE_TYPES.length, 8);
});

test('Seed database contains both configured schools and Butajira addresses', () => {
  const db = buildSeedDatabase();
  assert.equal(db.schools_config.length, 2);
  assert.equal(db.schools_config[0].name_en, 'MS SCHOOL');
  assert.equal(db.schools_config[0].kebele_en, 'Eresha');
  assert.equal(db.schools_config[1].name_en, 'Enate KG and Primary School');
  assert.equal(db.schools_config[1].kebele_en, 'Erinza');
  assert.ok(db.students.length >= 12);
  for (const st of db.students) {
    assert.ok(st.city.includes('Butajira') && st.city.includes('ቡታጅራ'));
  }
});

test('Academic annual score and class ranking compute deterministically', () => {
  assert.equal(computeSubjectAnnual(80, 90), 85);
  assert.equal(computeSubjectAnnual(85, null), 85);
  assert.equal(computeSubjectAnnual(null, null), null);

  const db = buildSeedDatabase();
  const ranks = computeClassRanks(db.students, db.academic_records, 'MS-SCHOOL-01', 'Grade 8');
  assert.equal(ranks['MS-2018-008'].annualRank, 1);
  assert.equal(ranks['MS-2018-009'].annualRank, 2);
  assert.ok(ranks['MS-2018-008'].annualAvg > ranks['MS-2018-009'].annualAvg);
});

test('Monthly fee tracker formulas mirror SUMIFS, MAX(0, Due-Paid), and Status rules', () => {
  const db = buildSeedDatabase();
  const school = db.schools_config[0];
  const kgStudent = db.students.find((s) => s.student_id === 'MS-2018-001')!;
  const sepSummary = computeMonthlyStudentFeeSummary(kgStudent, school, 'September', db.fee_transactions);
  assert.equal(sepSummary.tuition_due, 800);
  assert.equal(sepSummary.other_due, 600);
  assert.equal(sepSummary.total_due, 1400);
  assert.equal(sepSummary.amount_paid, 1400);
  assert.equal(sepSummary.balance, 0);
  assert.equal(sepSummary.status, 'PAID');

  const receiptAgg = aggregateReceiptTotals(db.fee_transactions, 'RCP-MS-09-100');
  assert.equal(receiptAgg.lines.length, 2);
  assert.equal(receiptAgg.totalPaid, 1400);

  assert.equal(derivePaymentStatus(1500, 1500, 'December', 4), 'PAID');
  assert.equal(derivePaymentStatus(1500, 500, 'December', 4), 'PARTIAL');
  assert.equal(derivePaymentStatus(1500, 0, 'November', 4), 'OVERDUE');
  assert.equal(derivePaymentStatus(1500, 0, 'January', 4), 'UNPAID');

  const dash = computeMonthlyDashboardMetrics(db.students, school, db.fee_transactions, 'December');
  assert.ok(dash.totalDue > 0);
  assert.equal(dash.paidCount + dash.partialCount + dash.unpaidCount + dash.overdueCount, dash.studentCount);
});

test('Input sanitization and backup integrity checksums protect data', () => {
  assert.equal(sanitizeText('<script>alert(1)</script>Abebe'), 'scriptalert(1)/scriptAbebe');
  assert.equal(sanitizeText('=CMD|calc'), "'=CMD|calc");
  assert.equal(sanitizePhone('+251976956895'), '+251976956895');

  const db = buildSeedDatabase();
  const checksum = computeSyncChecksum(db);
  const validResult = validateBackupPayload({ checksum, payload: db });
  assert.equal(validResult.valid, true);

  const tampered = validateBackupPayload({
    checksum,
    payload: { ...db, active_school_id: 'TAMPERED' },
  });
  assert.equal(tampered.valid, false);
});

test('English and Amharic student names remain strictly separated without mixing', () => {
  const db = buildSeedDatabase();
  const abel = db.students.find((s) => s.student_id === 'MS-2018-001')!;
  assert.equal(abel.first_name, 'Abel');
  assert.equal(abel.first_name_am, 'አቤል');
  assert.equal(getStudentNameEn(abel), 'Abel Dawit Bekele');
  assert.equal(getStudentNameAm(abel), 'አቤል ዳዊት በቀለ');

  const enView = getStudentDisplayName(abel, 'en');
  assert.equal(enView.primary, 'Abel Dawit Bekele');
  assert.equal(enView.secondary, 'አቤል ዳዊት በቀለ');

  const amView = getStudentDisplayName(abel, 'am');
  assert.equal(amView.primary, 'አቤል ዳዊት በቀለ');
  assert.equal(amView.secondary, 'Abel Dawit Bekele');

  const split = splitMixedBilingualName('አቤል (Abel)');
  assert.equal(split.en, 'Abel');
  assert.equal(split.am, 'አቤል');

  const migrated = normalizeStudentNames({
    ...abel,
    first_name: 'ማርታ (Martha)',
    father_name: 'ተስፋዬ (Tesfaye)',
    grandfather_name: 'ገብሬ (Gebre)',
    first_name_am: '',
    father_name_am: '',
    grandfather_name_am: '',
  });
  assert.equal(migrated.first_name, 'Martha');
  assert.equal(migrated.first_name_am, 'ማርታ');
  assert.equal(getStudentNameEn(migrated), 'Martha Tesfaye Gebre');
  assert.equal(getStudentNameAm(migrated), 'ማርታ ተስፋዬ ገብሬ');
});
