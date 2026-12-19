import * as XLSX from 'xlsx';
import { ACADEMIC_MONTHS, ALL_GRADES, FEE_TYPES } from '../data/curriculum';
import type {
  EthMonthKey,
  FeeTransaction,
  FeeType,
  GradeName,
  PaymentMethod,
  SchoolConfig,
  SISDatabase,
  Student,
} from '../types/sis';
import {
  computeMonthlyDashboardMetrics,
  computeMonthlyStudentFeeSummary,
  getDefaultTuitionForGrade,
  getStudentNameAm,
  getStudentNameEn,
  normalizeStudentNames,
  sanitizePhone,
  sanitizeText,
} from './calculations';

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * EZ Student Information System — Google Apps Script Web App Sync
 * Supports GET (pull all sheets) and POST (sync_all / upsert_sheet) with LockService.
 * Developed by ZE Software and AI Development Center (Eyob Zewdie, +251976956895, Butajir)
 */
const SHEET_NAMES = [
  'Student Register',
  'Fee Structure',
  'Monthly Payment Tracker',
  'Receipt Register',
  'Outstanding Fees',
  'Monthly Dashboard',
  'Annual Financial Summary'
];

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const payload = {};
  SHEET_NAMES.forEach(function(name) {
    const sheet = ss.getSheetByName(name);
    if (!sheet) {
      payload[name] = [];
      return;
    }
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      payload[name] = [];
      return;
    }
    const headers = values[0];
    payload[name] = values.slice(1).map(function(row) {
      const obj = {};
      headers.forEach(function(h, i) { obj[h] = row[i]; });
      return obj;
    });
  });
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, synced_at: new Date().toISOString(), sheets: payload }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = body.action || 'sync_all';

    if (action === 'sync_all' && body.sheets) {
      Object.keys(body.sheets).forEach(function(sheetName) {
        writeSheetRows_(ss, sheetName, body.sheets[sheetName]);
      });
    } else if (action === 'upsert_sheet' && body.sheetName && Array.isArray(body.rows)) {
      writeSheetRows_(ss, body.sheetName, body.rows);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, action: action, synced_at: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function writeSheetRows_(ss, name, rows) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  sheet.clearContents();
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const matrix = [headers];
  rows.forEach(function(r) {
    matrix.push(headers.map(function(h) { return r[h] !== undefined ? r[h] : ''; }));
  });
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
}`;

function build7SheetsPayload(db: SISDatabase, school: SchoolConfig) {
  const schoolStudents = db.students.filter((s) => s.school_id === school.school_id);
  const schoolReceipts = db.fee_transactions.filter((tx) => tx.school_id === school.school_id);

  // 1. Student Register
  const studentRegisterRows = schoolStudents.map((s) => {
    const parent = db.parents_guardians.find((p) => p.student_id === s.student_id);
    const health = db.health_special_needs.find((h) => h.student_id === s.student_id);
    return {
      'Student ID': s.student_id,
      'School': school.name_en,
      'First Name (English)': s.first_name,
      "Father's Name (English)": s.father_name,
      "Grandfather's Name (English)": s.grandfather_name,
      'First Name (Amharic)': s.first_name_am,
      "Father's Name (Amharic)": s.father_name_am,
      "Grandfather's Name (Amharic)": s.grandfather_name_am,
      'Sex': s.sex,
      'Date of Birth': s.dob,
      'Grade': s.grade,
      'Section': s.section,
      'Academic Year': s.academic_year,
      'City': s.city,
      'Sub-City': s.sub_city,
      'Woreda': s.woreda,
      'Kebele': s.kebele,
      'House No': s.house_no,
      'Urban/Rural': s.urban_rural,
      'Home Tel': s.home_tel,
      'Father Name': parent?.father.full_name || '',
      'Father Phone': parent?.father.phone || '',
      'Mother Name': parent?.mother.full_name || '',
      'Mother Phone': parent?.mother.phone || '',
      'Class Teacher': s.class_teacher,
      'Blood Group': health?.blood_group || '',
      'Allergies': health?.allergies || '',
    };
  });

  // 2. Fee Structure
  const feeStructureRows = ALL_GRADES.map((g) => ({
    'Grade': g,
    'Education Level': g.startsWith('KG') ? 'Kindergarten' : g === 'Grade 7' || g === 'Grade 8' ? 'Middle-Level Primary' : 'Primary (1–6)',
    'Monthly Tuition (ETB)': getDefaultTuitionForGrade(school, g),
    'Registration (ETB)': school.fee_tariffs.registrationFee,
    'Transport (ETB)': school.fee_tariffs.transportFee,
    'Lunch (ETB)': school.fee_tariffs.lunchFee,
    'Materials (ETB)': school.fee_tariffs.materialsFee,
    'Examination (ETB)': school.fee_tariffs.examFee,
    'Uniform (ETB)': school.fee_tariffs.uniformFee,
    'Other Service (ETB)': school.fee_tariffs.otherServiceFee,
  }));

  // 3. Monthly Payment Tracker (All Students x 10 Months, with dynamic Excel formulas)
  const monthlyTrackerRows: Record<string, unknown>[] = [];
  let rowIndex = 2;
  for (const st of schoolStudents) {
    for (const m of ACADEMIC_MONTHS) {
      const summary = computeMonthlyStudentFeeSummary(st, school, m.key, schoolReceipts);
      monthlyTrackerRows.push({
        'Student ID': st.student_id,
        'Student Name (English)': summary.student_name,
        'Student Name (Amharic)': summary.student_name_am,
        'Grade': st.grade,
        'Payment Month': m.key,
        'Month (Amharic)': m.label_am,
        'Tuition Due': summary.tuition_due,
        'Other Due': summary.other_due,
        'Total Due': { f: `G${rowIndex}+H${rowIndex}`, v: summary.total_due },
        'Amount Paid': {
          f: `SUMIFS('Receipt Register'!$J$2:$J$2000,'Receipt Register'!$B$2:$B$2000,A${rowIndex},'Receipt Register'!$E$2:$E$2000,E${rowIndex})`,
          v: summary.amount_paid,
        },
        'Balance': { f: `MAX(0,I${rowIndex}-J${rowIndex})`, v: summary.balance },
        'Status': {
          f: `IF(I${rowIndex}=0,"UNPAID",IF(K${rowIndex}=0,"PAID",IF(J${rowIndex}>0,"PARTIAL","OVERDUE")))`,
          v: summary.status,
        },
        'Receipts': summary.receipt_numbers.join(', '),
      });
      rowIndex += 1;
    }
  }

  // 4. Receipt Register
  const receiptRegisterRows = schoolReceipts.map((tx) => {
    const st = schoolStudents.find((s) => s.student_id === tx.student_id);
    return {
      'Receipt Number': tx.receipt_number,
      'Student ID': tx.student_id,
      'Student Name (English)': st ? getStudentNameEn(st, false) : tx.student_id,
      'Student Name (Amharic)': st ? getStudentNameAm(st, false) : '',
      'Payment Month': tx.month,
      'Fee Type': tx.fee_type,
      'Tuition Due': tx.tuition_due,
      'Other Due': tx.other_due,
      'Amount Due': tx.amount_due,
      'Amount Paid': tx.amount_paid,
      'Balance': tx.balance,
      'Payment Date': tx.payment_date,
      'Payment Method': tx.payment_method,
      'Status': tx.payment_status,
      'Cashier': tx.cashier_name,
    };
  });

  // 5. Outstanding Fees
  const outstandingRows = monthlyTrackerRows
    .filter((r) => {
      const statusObj = r['Status'] as { v?: string } | string;
      const status = typeof statusObj === 'object' ? statusObj.v : statusObj;
      return status !== 'PAID';
    })
    .map((r) => ({
      'Student ID': r['Student ID'],
      'Student Name (English)': r['Student Name (English)'],
      'Student Name (Amharic)': r['Student Name (Amharic)'],
      'Grade': r['Grade'],
      'Payment Month': r['Payment Month'],
      'Total Due': (r['Total Due'] as { v: number }).v,
      'Amount Paid': (r['Amount Paid'] as { v: number }).v,
      'Balance': (r['Balance'] as { v: number }).v,
      'Status': (r['Status'] as { v: string }).v,
    }));

  // 6. Monthly Dashboard
  const monthlyDashboardRows = ACADEMIC_MONTHS.map((m, i) => {
    const metrics = computeMonthlyDashboardMetrics(schoolStudents, school, schoolReceipts, m.key);
    const r = i + 2;
    return {
      'Month': m.key,
      'Month (Amharic)': m.label_am,
      'Enrolled Students': metrics.studentCount,
      'Total Due (ETB)': { f: `SUMIFS('Monthly Payment Tracker'!$I$2:$I$5000,'Monthly Payment Tracker'!$E$2:$E$5000,A${r})`, v: metrics.totalDue },
      'Total Paid (ETB)': { f: `SUMIFS('Monthly Payment Tracker'!$J$2:$J$5000,'Monthly Payment Tracker'!$E$2:$E$5000,A${r})`, v: metrics.totalPaid },
      'Outstanding (ETB)': { f: `MAX(0,D${r}-E${r})`, v: metrics.totalBalance },
      'PAID Count': { f: `COUNTIFS('Monthly Payment Tracker'!$E$2:$E$5000,A${r},'Monthly Payment Tracker'!$L$2:$L$5000,"PAID")`, v: metrics.paidCount },
      'PARTIAL Count': { f: `COUNTIFS('Monthly Payment Tracker'!$E$2:$E$5000,A${r},'Monthly Payment Tracker'!$L$2:$L$5000,"PARTIAL")`, v: metrics.partialCount },
      'UNPAID/OVERDUE Count': metrics.unpaidCount + metrics.overdueCount,
      'Collection Rate (%)': metrics.collectionRate,
    };
  });

  // 7. Annual Financial Summary
  const annualSummaryRows = FEE_TYPES.map((ft, idx) => {
    const matching = schoolReceipts.filter((tx) => tx.fee_type === ft.key);
    const due = matching.reduce((a, b) => a + b.amount_due, 0);
    const paid = matching.reduce((a, b) => a + b.amount_paid, 0);
    const r = idx + 2;
    return {
      'Fee Category': ft.key,
      'Amharic Label': ft.label_am,
      'Transactions': { f: `COUNTIF('Receipt Register'!$F$2:$F$2000,A${r})`, v: matching.length },
      'Billed Total (ETB)': { f: `SUMIF('Receipt Register'!$F$2:$F$2000,A${r},'Receipt Register'!$I$2:$I$2000)`, v: due },
      'Collected Total (ETB)': { f: `SUMIF('Receipt Register'!$F$2:$F$2000,A${r},'Receipt Register'!$J$2:$J$2000)`, v: paid },
      'Outstanding (ETB)': { f: `MAX(0,D${r}-E${r})`, v: Math.max(0, due - paid) },
    };
  });

  return {
    'Student Register': studentRegisterRows,
    'Fee Structure': feeStructureRows,
    'Monthly Payment Tracker': monthlyTrackerRows,
    'Receipt Register': receiptRegisterRows,
    'Outstanding Fees': outstandingRows,
    'Monthly Dashboard': monthlyDashboardRows,
    'Annual Financial Summary': annualSummaryRows,
  };
}

function toPlainRows(rows: Record<string, unknown>[]) {
  return rows.map((row) => {
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(row)) {
      if (v && typeof v === 'object' && 'v' in (v as Record<string, unknown>)) {
        out[k] = ((v as { v: string | number }).v ?? '') as string | number;
      } else {
        out[k] = (v ?? '') as string | number;
      }
    }
    return out;
  });
}

export function exportWorkbookXlsx(db: SISDatabase, school: SchoolConfig): void {
  const sheets = build7SheetsPayload(db, school);
  const wb = XLSX.utils.book_new();

  for (const [sheetName, rows] of Object.entries(sheets)) {
    const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: 'No records' }]);
    // Auto column widths
    const headers = rows.length > 0 ? Object.keys(rows[0]) : ['Info'];
    ws['!cols'] = headers.map((h) => ({ wch: Math.max(16, h.length + 4) }));
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  }

  const safeName = school.name_en.replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `EZ-SIS-${safeName}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportCsvSheet(db: SISDatabase, school: SchoolConfig, sheetKey: 'Student Register' | 'Receipt Register' | 'Monthly Payment Tracker'): void {
  const sheets = build7SheetsPayload(db, school);
  const plain = toPlainRows(sheets[sheetKey]);
  const ws = XLSX.utils.json_to_sheet(plain);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `EZ-SIS-${sheetKey.replace(/\s+/g, '_')}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importExcelOrCsvFile(
  file: File,
  currentDb: SISDatabase,
  school: SchoolConfig
): Promise<{ importedStudents: number; importedReceipts: number; nextDb: SISDatabase }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  let importedStudents = 0;
  let importedReceipts = 0;

  const nextStudents = [...currentDb.students];
  const nextReceipts = [...currentDb.fee_transactions];

  const studentSheet = wb.Sheets['Student Register'] || wb.Sheets[wb.SheetNames[0]];
  if (studentSheet) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(studentSheet);
    for (const row of rows) {
      const sid = sanitizeText(String(row['Student ID'] || row['student_id'] || ''));
      const first = sanitizeText(String(row['First Name (English)'] || row['First Name'] || row['first_name'] || ''));
      const father = sanitizeText(String(row["Father's Name (English)"] || row["Father's Name"] || row['father_name'] || ''));
      const firstAm = sanitizeText(String(row['First Name (Amharic)'] || row['first_name_am'] || ''));
      const fatherAm = sanitizeText(String(row["Father's Name (Amharic)"] || row['father_name_am'] || ''));
      const grandAm = sanitizeText(String(row["Grandfather's Name (Amharic)"] || row['grandfather_name_am'] || ''));
      if (!sid || (!first && !firstAm)) continue;

      const gradeRaw = sanitizeText(String(row['Grade'] || 'Grade 1')) as GradeName;
      const validGrade = ALL_GRADES.includes(gradeRaw) ? gradeRaw : 'Grade 1';
      const existingIdx = nextStudents.findIndex((s) => s.student_id === sid);
      const record: Student = normalizeStudentNames({
        student_id: sid,
        school_id: school.school_id,
        first_name: first,
        father_name: father || (fatherAm ? '' : 'Unknown'),
        grandfather_name: sanitizeText(String(row["Grandfather's Name (English)"] || row["Grandfather's Name"] || '')),
        first_name_am: firstAm,
        father_name_am: fatherAm,
        grandfather_name_am: grandAm,
        sex: String(row['Sex']).toLowerCase() === 'female' ? 'Female' : 'Male',
        dob: sanitizeText(String(row['Date of Birth'] || '2016-01-01')),
        nationality: 'Ethiopian (ኢትዮጵያዊ)',
        birthplace: 'ቡታጅራ (Butajira)',
        national_id: '',
        photo: '',
        city: sanitizeText(String(row['City'] || 'ቡታጅራ (Butajira)')) || 'ቡታጅራ (Butajira)',
        sub_city: sanitizeText(String(row['Sub-City'] || 'ቡታጅራ (Butajira)')),
        woreda: sanitizeText(String(row['Woreda'] || 'ቡታጅራ (Butajira)')),
        kebele: sanitizeText(String(row['Kebele'] || school.kebele_am)),
        house_no: sanitizeText(String(row['House No'] || '100')),
        urban_rural: 'Urban',
        home_tel: sanitizePhone(String(row['Home Tel'] || '')),
        academic_year: school.academic_year,
        admission_date: new Date().toISOString().slice(0, 10),
        education_level: validGrade.startsWith('KG')
          ? 'KG'
          : validGrade === 'Grade 7' || validGrade === 'Grade 8'
            ? 'MIDDLE_7_8'
            : 'PRIMARY_1_6',
        grade: validGrade,
        section: sanitizeText(String(row['Section'] || 'A')) || 'A',
        admission_type: 'Regular',
        enrollment_status: 'Returning',
        previous_school: school.name_en,
        previous_student_id: sid,
        class_teacher: sanitizeText(String(row['Class Teacher'] || '')),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (existingIdx >= 0) {
        nextStudents[existingIdx] = { ...nextStudents[existingIdx], ...record };
      } else {
        nextStudents.push(record);
      }
      importedStudents += 1;
    }
  }

  const receiptSheet = wb.Sheets['Receipt Register'];
  if (receiptSheet) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(receiptSheet);
    for (const row of rows) {
      const rcp = sanitizeText(String(row['Receipt Number'] || ''));
      const sid = sanitizeText(String(row['Student ID'] || ''));
      const month = sanitizeText(String(row['Payment Month'] || 'September')) as EthMonthKey;
      const paid = Number(row['Amount Paid'] || 0);
      const due = Number(row['Amount Due'] || paid);
      if (!rcp || !sid) continue;
      const line: FeeTransaction = {
        receipt_number: rcp,
        line_id: `IMP-${rcp}-${sid}-${month}`,
        student_id: sid,
        school_id: school.school_id,
        academic_year: school.academic_year,
        month,
        fee_type: (sanitizeText(String(row['Fee Type'] || 'Monthly Tuition')) as FeeType) || 'Monthly Tuition',
        tuition_due: Number(row['Tuition Due'] || due),
        other_due: Number(row['Other Due'] || 0),
        amount_due: due,
        amount_paid: paid,
        balance: Math.max(0, due - paid),
        payment_date: sanitizeText(String(row['Payment Date'] || new Date().toISOString().slice(0, 10))),
        payment_method: (sanitizeText(String(row['Payment Method'] || 'Cash')) as PaymentMethod) || 'Cash',
        payment_status: paid >= due ? 'PAID' : paid > 0 ? 'PARTIAL' : 'UNPAID',
        cashier_name: sanitizeText(String(row['Cashier'] || 'School Cashier')),
        notes: 'Imported from Excel',
      };
      if (!nextReceipts.some((r) => r.line_id === line.line_id)) {
        nextReceipts.push(line);
        importedReceipts += 1;
      }
    }
  }

  return {
    importedStudents,
    importedReceipts,
    nextDb: {
      ...currentDb,
      students: nextStudents,
      fee_transactions: nextReceipts,
    },
  };
}

export async function pushSyncToGoogleAppsScript(
  url: string,
  db: SISDatabase,
  school: SchoolConfig
): Promise<{ ok: boolean; message: string }> {
  if (!url.trim().startsWith('https://script.google.com/')) {
    return {
      ok: false,
      message: 'Please enter a valid Google Apps Script Web App URL (https://script.google.com/...).',
    };
  }
  const sheetsRaw = build7SheetsPayload(db, school);
  const plainSheets: Record<string, Record<string, string | number>[]> = {};
  for (const [k, rows] of Object.entries(sheetsRaw)) {
    plainSheets[k] = toPlainRows(rows);
  }

  const res = await fetch(url.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'sync_all',
      school_id: school.school_id,
      sheets: plainSheets,
    }),
  });
  if (!res.ok) {
    return { ok: false, message: `Sync request failed with HTTP ${res.status}.` };
  }
  return { ok: true, message: `Synced 7 sheets for ${school.name_en} to Google Sheets.` };
}

export async function pullSyncFromGoogleAppsScript(
  url: string
): Promise<{ ok: boolean; message: string; sheetCounts?: Record<string, number> }> {
  if (!url.trim().startsWith('https://script.google.com/')) {
    return {
      ok: false,
      message: 'Please enter a valid Google Apps Script Web App URL (https://script.google.com/...).',
    };
  }
  const res = await fetch(url.trim(), { method: 'GET' });
  if (!res.ok) {
    return { ok: false, message: `Pull failed with HTTP ${res.status}.` };
  }
  const data = (await res.json()) as { ok?: boolean; sheets?: Record<string, unknown[]> };
  const counts: Record<string, number> = {};
  if (data.sheets) {
    for (const [k, v] of Object.entries(data.sheets)) {
      counts[k] = Array.isArray(v) ? v.length : 0;
    }
  }
  return {
    ok: Boolean(data.ok),
    message: 'Successfully pulled latest Google Sheets snapshot.',
    sheetCounts: counts,
  };
}
