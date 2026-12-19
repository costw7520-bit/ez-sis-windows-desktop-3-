import React, { useState } from 'react';
import { FileSpreadsheet, Lock, Plus, Printer, Receipt } from 'lucide-react';
import { ACADEMIC_MONTHS, ALL_GRADES, FEE_TYPES } from '../data/curriculum';
import { t } from '../data/i18n';
import type {
  EthMonthKey,
  FeeTariffConfig,
  FeeTransaction,
  FeeType,
  Language,
  PaymentMethod,
  PaymentStatus,
  SchoolConfig,
  SISDatabase,
} from '../types/sis';
import {
  computeMonthlyDashboardMetrics,
  computeMonthlyStudentFeeSummary,
  getDefaultTuitionForGrade,
  getStudentDisplayName,
  sanitizeText,
} from '../utils/calculations';

interface FinanceViewProps {
  lang: Language;
  db: SISDatabase;
  school: SchoolConfig;
  onAddTransaction: (tx: FeeTransaction) => void;
  onUpdateTariffs: (tariffs: FeeTariffConfig) => void;
  onPreviewReceipt: (receiptNumber: string) => void;
  onExportExcel: () => void;
  onLock: () => void;
}

type FinanceSubTab = 'tracker' | 'receipts' | 'outstanding' | 'dashboard' | 'structure';

export const FinanceView: React.FC<FinanceViewProps> = ({
  lang,
  db,
  school,
  onAddTransaction,
  onUpdateTariffs,
  onPreviewReceipt,
  onExportExcel,
  onLock,
}) => {
  const dict = t(lang);
  const [subTab, setSubTab] = useState<FinanceSubTab>('tracker');
  const [selectedMonth, setSelectedMonth] = useState<EthMonthKey>('December');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [showPayModal, setShowPayModal] = useState(false);

  const schoolStudents = db.students.filter((s) => s.school_id === school.school_id);
  const schoolReceipts = db.fee_transactions.filter((tx) => tx.school_id === school.school_id);

  // Form state for new / split payment
  const [payStudentId, setPayStudentId] = useState(schoolStudents[0]?.student_id || '');
  const [payMonth, setPayMonth] = useState<EthMonthKey>('December');
  const [payFeeType, setPayFeeType] = useState<FeeType>('Monthly Tuition');
  const [payReceiptNo, setPayReceiptNo] = useState(
    `RCP-${school.school_id.slice(0, 2)}-${Math.floor(1000 + Math.random() * 8999)}`
  );
  const [payAmountDue, setPayAmountDue] = useState<number>(school.fee_tariffs.kgTuition);
  const [payAmountPaid, setPayAmountPaid] = useState<number>(school.fee_tariffs.kgTuition);
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Telebirr');
  const [payCashier, setPayCashier] = useState<string>('ወ/ሮ ዘይነባ ከድር');
  const [payNotes, setPayNotes] = useState<string>('');

  const openPaymentModal = (studentId?: string, month?: EthMonthKey, suggestedDue?: number) => {
    const sid = studentId || schoolStudents[0]?.student_id || '';
    const st = schoolStudents.find((s) => s.student_id === sid);
    const due = suggestedDue ?? (st ? getDefaultTuitionForGrade(school, st.grade) : 1500);
    setPayStudentId(sid);
    setPayMonth(month || selectedMonth);
    setPayFeeType('Monthly Tuition');
    setPayReceiptNo(`RCP-${school.school_id.slice(0, 2)}-${Math.floor(1000 + Math.random() * 8999)}`);
    setPayAmountDue(due);
    setPayAmountPaid(due);
    setPayNotes('');
    setShowPayModal(true);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const st = schoolStudents.find((s) => s.student_id === payStudentId);
    if (!st) return;
    const due = Math.max(0, Number(payAmountDue) || 0);
    const paid = Math.max(0, Number(payAmountPaid) || 0);
    const balance = Math.max(0, due - paid);
    const status: PaymentStatus = paid >= due && due > 0 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'UNPAID';

    onAddTransaction({
      receipt_number: sanitizeText(payReceiptNo, 40) || `RCP-${Date.now()}`,
      line_id: `LN-${st.student_id}-${Date.now()}`,
      student_id: st.student_id,
      school_id: school.school_id,
      academic_year: school.academic_year,
      month: payMonth,
      fee_type: payFeeType,
      tuition_due: payFeeType === 'Monthly Tuition' ? due : 0,
      other_due: payFeeType === 'Monthly Tuition' ? 0 : due,
      amount_due: due,
      amount_paid: paid,
      balance,
      payment_date: payDate,
      payment_method: payMethod,
      payment_status: status,
      cashier_name: sanitizeText(payCashier, 60) || 'School Cashier',
      notes: sanitizeText(payNotes, 160),
    });
    setShowPayModal(false);
  };

  const monthMetrics = computeMonthlyDashboardMetrics(
    schoolStudents,
    school,
    schoolReceipts,
    selectedMonth
  );

  const filteredSummaries = monthMetrics.summaries.filter((s) =>
    statusFilter === 'ALL' ? true : s.status === statusFilter
  );

  // Outstanding across all Sept - Dec months
  const outstandingAllMonths = ACADEMIC_MONTHS.slice(0, 4).flatMap((m) =>
    schoolStudents
      .map((st) => computeMonthlyStudentFeeSummary(st, school, m.key, schoolReceipts))
      .filter((sum) => sum.balance > 0)
  );

  const allMonthlyMetrics = ACADEMIC_MONTHS.map((m) =>
    computeMonthlyDashboardMetrics(schoolStudents, school, schoolReceipts, m.key)
  );

  const statusBadgeClass = (status: PaymentStatus) => {
    if (status === 'PAID') return 'bg-[#060E22] text-[#FFFFFF] border-[#060E22]';
    if (status === 'PARTIAL') return 'bg-[#E5E7EB] text-[#000000] border-[#000000]';
    if (status === 'OVERDUE') return 'bg-[#000000] text-[#FFFFFF] border-[#000000]';
    return 'bg-[#FFFFFF] text-[#000000] border-[#4B5563]';
  };

  return (
    <div className="space-y-6">
      {/* Finance Header & Sub-Tabs */}
      <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#000000]">{dict.finance.title}</h2>
            <p className="text-xs sm:text-sm font-extrabold text-[#4B5563]">
              {school.name_en} · KG Default: {school.fee_tariffs.kgTuition} ETB · Grades 1–6 Default: {school.fee_tariffs.primary1To6Tuition} ETB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openPaymentModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#000000] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{dict.finance.recordPayment}</span>
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={onLock}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#E5E7EB] text-[#000000] border-2 border-[#000000] hover:bg-[#9CA3AF] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{dict.finance.lockModule}</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-[#E5E7EB]">
          {(
            [
              { id: 'tracker', label: dict.finance.monthlyTracker },
              { id: 'receipts', label: dict.finance.receiptRegister },
              { id: 'outstanding', label: `${dict.finance.outstandingFees} (${outstandingAllMonths.length})` },
              { id: 'dashboard', label: dict.finance.monthlyDashboard },
              { id: 'structure', label: dict.finance.feeStructure },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 min-h-[42px] rounded-lg text-xs sm:text-sm font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subTab === tab.id
                  ? 'bg-[#060E22] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#000000] border border-[#000000] hover:bg-[#E5E7EB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SubTab 1: Monthly Payment Tracker */}
      {subTab === 'tracker' && (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor="finance-month-select" className="block text-xs font-black text-[#4B5563] mb-1">
                  {dict.finance.monthFilter}
                </label>
                <select
                  id="finance-month-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value as EthMonthKey)}
                  className="px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
                >
                  {ACADEMIC_MONTHS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.bilingual}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="finance-status-select" className="block text-xs font-black text-[#4B5563] mb-1">
                  {dict.finance.statusFilter}
                </label>
                <select
                  id="finance-status-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'ALL' | PaymentStatus)}
                  className="px-3 py-2 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PAID">PAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="UNPAID">UNPAID</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-black">
              <span>Due: {monthMetrics.totalDue.toLocaleString()} ETB</span>
              <span>Paid: {monthMetrics.totalPaid.toLocaleString()} ETB</span>
              <span>Balance: {monthMetrics.totalBalance.toLocaleString()} ETB</span>
              <span>Rate: {monthMetrics.collectionRate}%</span>
            </div>
          </div>

          <div className="hidden md:block bg-[#FFFFFF] border-2 border-[#000000] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#060E22] text-[#FFFFFF]">
                    <th className="px-3 py-3 text-xs font-black">Student ID</th>
                    <th className="px-3 py-3 text-xs font-black">Student Name</th>
                    <th className="px-3 py-3 text-xs font-black">Grade</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Tuition</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Other</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Total Due</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Amount Paid</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Balance</th>
                    <th className="px-3 py-3 text-xs font-black text-center">Status</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSummaries.map((row) => {
                    const primary = lang === 'am' ? row.student_name_am || row.student_name : row.student_name;
                    const secondary = lang === 'am' ? row.student_name : row.student_name_am;
                    return (
                    <tr key={row.student_id} className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]">
                      <td className="px-3 py-2.5 text-xs font-mono-num">{row.student_id}</td>
                      <td className="px-3 py-2.5">
                        <p className="text-sm font-black text-[#000000]">{primary}</p>
                        {secondary && secondary !== primary && (
                          <p className="text-xs font-bold text-[#4B5563]">{secondary}</p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs font-black">{row.grade}</td>
                      <td className="px-3 py-2.5 text-sm font-mono-num text-right">{row.tuition_due.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-sm font-mono-num text-right">{row.other_due.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-sm font-mono-num text-right">{row.total_due.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-sm font-mono-num text-right">{row.amount_paid.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-sm font-mono-num text-right">{row.balance.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`inline-block px-2.5 py-1 border rounded text-xs font-black ${statusBadgeClass(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        {row.balance > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(row.student_id, selectedMonth, row.balance)}
                            className="px-3 py-1.5 min-h-[36px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                          >
                            Pay Balance
                          </button>
                        ) : row.receipt_numbers[0] ? (
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(row.receipt_numbers[0])}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] bg-[#FFFFFF] text-[#000000] border border-[#000000] rounded-lg text-xs font-black cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Receipt</span>
                          </button>
                        ) : null}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {filteredSummaries.map((row) => {
              const primary = lang === 'am' ? row.student_name_am || row.student_name : row.student_name;
              const secondary = lang === 'am' ? row.student_name : row.student_name_am;
              return (
              <div key={row.student_id} className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-black text-[#000000]">{primary}</p>
                    {secondary && secondary !== primary && (
                      <p className="text-xs font-bold text-[#4B5563]">{secondary}</p>
                    )}
                    <p className="text-xs font-mono-num text-[#4B5563]">
                      {row.student_id} · {row.grade}
                    </p>
                  </div>
                  <span className={`inline-block px-2.5 py-1 border rounded text-xs font-black ${statusBadgeClass(row.status)}`}>
                    {row.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs bg-[#F9FAFB] border border-[#000000] rounded-lg p-2.5">
                  <div>
                    <span className="text-[#4B5563] block">Due</span>
                    <span className="font-mono-num">{row.total_due.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] block">Paid</span>
                    <span className="font-mono-num">{row.amount_paid.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] block">Balance</span>
                    <span className="font-mono-num">{row.balance.toLocaleString()}</span>
                  </div>
                </div>
                {row.balance > 0 ? (
                  <button
                    type="button"
                    onClick={() => openPaymentModal(row.student_id, selectedMonth, row.balance)}
                    className="w-full py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black"
                  >
                    Pay Balance ({row.balance.toLocaleString()} ETB)
                  </button>
                ) : row.receipt_numbers[0] ? (
                  <button
                    type="button"
                    onClick={() => onPreviewReceipt(row.receipt_numbers[0])}
                    className="w-full py-2.5 min-h-[44px] bg-[#FFFFFF] text-[#000000] border-2 border-[#000000] rounded-lg text-xs font-black"
                  >
                    View Receipt ({row.receipt_numbers[0]})
                  </button>
                ) : null}
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 2: Receipt Register */}
      {subTab === 'receipts' && (
        <>
          <div className="hidden md:block bg-[#FFFFFF] border-2 border-[#000000] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#060E22] text-[#FFFFFF]">
                    <th className="px-3 py-3 text-xs font-black">Receipt No.</th>
                    <th className="px-3 py-3 text-xs font-black">Student</th>
                    <th className="px-3 py-3 text-xs font-black">Month</th>
                    <th className="px-3 py-3 text-xs font-black">Fee Type</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Due</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Paid</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Balance</th>
                    <th className="px-3 py-3 text-xs font-black">Date / Method</th>
                    <th className="px-3 py-3 text-xs font-black text-right">Print</th>
                  </tr>
                </thead>
                <tbody>
                  {schoolReceipts.map((tx) => {
                    const st = schoolStudents.find((s) => s.student_id === tx.student_id);
                    const dn = st ? getStudentDisplayName(st, lang, false) : null;
                    return (
                      <tr key={tx.line_id} className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]">
                        <td className="px-3 py-2.5 text-xs font-mono-num">{tx.receipt_number}</td>
                        <td className="px-3 py-2.5">
                          <p className="text-sm font-black text-[#000000]">{dn ? dn.primary : tx.student_id}</p>
                          {dn?.secondary && <p className="text-xs font-bold text-[#4B5563]">{dn.secondary}</p>}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-black">{tx.month}</td>
                        <td className="px-3 py-2.5 text-xs font-bold">{tx.fee_type}</td>
                        <td className="px-3 py-2.5 text-sm font-mono-num text-right">{tx.amount_due.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-sm font-mono-num text-right">{tx.amount_paid.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-sm font-mono-num text-right">{tx.balance.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-xs font-bold">
                          {tx.payment_date} · {tx.payment_method}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(tx.receipt_number)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>{dict.finance.previewReceipt}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {schoolReceipts.map((tx) => {
              const st = schoolStudents.find((s) => s.student_id === tx.student_id);
              const dn = st ? getStudentDisplayName(st, lang, false) : null;
              return (
                <div key={tx.line_id} className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#000000] truncate">{dn ? dn.primary : tx.student_id}</p>
                      <p className="text-xs font-mono-num text-[#4B5563]">
                        {tx.receipt_number} · {tx.month}
                      </p>
                      <p className="text-xs font-bold text-[#4B5563]">
                        {tx.fee_type} · {tx.payment_date} ({tx.payment_method})
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-black text-[#000000] shrink-0">
                      {tx.amount_paid.toLocaleString()} ETB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPreviewReceipt(tx.receipt_number)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>{dict.finance.previewReceipt}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* SubTab 3: Outstanding Fees */}
      {subTab === 'outstanding' && (
        <>
          <div className="hidden md:block bg-[#FFFFFF] border-2 border-[#000000] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#060E22] text-[#FFFFFF]">
                    <th className="px-4 py-3 text-xs font-black">Student ID</th>
                    <th className="px-4 py-3 text-xs font-black">Student Name</th>
                    <th className="px-4 py-3 text-xs font-black">Grade</th>
                    <th className="px-4 py-3 text-xs font-black">Month</th>
                    <th className="px-4 py-3 text-xs font-black text-right">Balance (ETB)</th>
                    <th className="px-4 py-3 text-xs font-black text-center">Status</th>
                    <th className="px-4 py-3 text-xs font-black text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {outstandingAllMonths.map((item) => {
                    const primary = lang === 'am' ? item.student_name_am || item.student_name : item.student_name;
                    const secondary = lang === 'am' ? item.student_name : item.student_name_am;
                    return (
                    <tr key={`${item.student_id}-${item.month}`} className="border-b border-[#E5E7EB]">
                      <td className="px-4 py-2.5 text-xs font-mono-num">{item.student_id}</td>
                      <td className="px-4 py-2.5">
                        <p className="text-sm font-black text-[#000000]">{primary}</p>
                        {secondary && secondary !== primary && (
                          <p className="text-xs font-bold text-[#4B5563]">{secondary}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-black">{item.grade}</td>
                      <td className="px-4 py-2.5 text-xs font-black">{item.month}</td>
                      <td className="px-4 py-2.5 text-sm font-mono-num text-right">{item.balance.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`inline-block px-2.5 py-1 border rounded text-xs font-black ${statusBadgeClass(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => openPaymentModal(item.student_id, item.month, item.balance)}
                          className="px-3 py-1.5 bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                        >
                          Collect
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {outstandingAllMonths.map((item) => {
              const primary = lang === 'am' ? item.student_name_am || item.student_name : item.student_name;
              return (
                <div key={`${item.student_id}-${item.month}`} className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#000000] truncate">{primary}</p>
                      <p className="text-xs font-mono-num text-[#4B5563]">
                        {item.student_id} · {item.grade} · {item.month}
                      </p>
                    </div>
                    <span className={`inline-block px-2 py-0.5 border rounded text-[11px] font-black shrink-0 ${statusBadgeClass(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPaymentModal(item.student_id, item.month, item.balance)}
                    className="w-full py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                  >
                    Collect {item.balance.toLocaleString()} ETB
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* SubTab 4: Monthly & Annual Dashboard */}
      {subTab === 'dashboard' && (
        <>
          <div className="hidden md:block bg-[#FFFFFF] border-2 border-[#000000] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#060E22] text-[#FFFFFF]">
                    <th className="px-4 py-3 text-xs font-black">Month</th>
                    <th className="px-4 py-3 text-xs font-black text-right">Total Due (ETB)</th>
                    <th className="px-4 py-3 text-xs font-black text-right">Collected (ETB)</th>
                    <th className="px-4 py-3 text-xs font-black text-right">Outstanding (ETB)</th>
                    <th className="px-4 py-3 text-xs font-black text-center">PAID / PARTIAL / UNPAID</th>
                    <th className="px-4 py-3 text-xs font-black text-right">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {allMonthlyMetrics.map((m, idx) => (
                    <tr key={m.month} className="border-b border-[#E5E7EB]">
                      <td className="px-4 py-2.5 text-sm font-black">
                        {ACADEMIC_MONTHS[idx].bilingual}
                      </td>
                      <td className="px-4 py-2.5 text-sm font-mono-num text-right">{m.totalDue.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-sm font-mono-num text-right">{m.totalPaid.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-sm font-mono-num text-right">{m.totalBalance.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-xs font-black text-center tabular-nums">
                        {m.paidCount} / {m.partialCount} / {m.unpaidCount + m.overdueCount}
                      </td>
                      <td className="px-4 py-2.5 text-sm font-mono-num text-right">{m.collectionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-2.5">
            {allMonthlyMetrics.map((m, idx) => (
              <div key={m.month} className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-[#000000]">{ACADEMIC_MONTHS[idx].bilingual}</span>
                  <span className="text-xs font-mono-num font-black text-[#060E22]">{m.collectionRate}%</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs bg-[#F9FAFB] border border-[#000000] rounded-lg p-2">
                  <div>
                    <span className="text-[#4B5563] block">Due</span>
                    <span className="font-mono-num">{m.totalDue.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] block">Paid</span>
                    <span className="font-mono-num">{m.totalPaid.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[#4B5563] block">Balance</span>
                    <span className="font-mono-num">{m.totalBalance.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* SubTab 5: Fee Structure Tariffs */}
      {subTab === 'structure' && (
        <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-5 space-y-5">
          <h3 className="text-lg font-black text-[#000000]">
            Configurable Fee Tariffs — {school.name_en} (ETB)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                { key: 'kgTuition', label: 'KG 1–3 Monthly Tuition (Default 800)' },
                { key: 'primary1To6Tuition', label: 'Grades 1–6 Monthly Tuition (Default 1,500)' },
                { key: 'middle7To8Tuition', label: 'Grades 7–8 Monthly Tuition' },
                { key: 'registrationFee', label: 'Registration Fee' },
                { key: 'transportFee', label: 'Transport Fee' },
                { key: 'lunchFee', label: 'Lunch Fee' },
                { key: 'materialsFee', label: 'Educational Materials' },
                { key: 'examFee', label: 'Examination Fee' },
                { key: 'uniformFee', label: 'Uniform Fee' },
                { key: 'otherServiceFee', label: 'Other Service Fee' },
              ] as const
            ).map((item) => (
              <div key={item.key}>
                <label className="block text-xs font-black text-[#000000] mb-1">{item.label}</label>
                <input
                  type="number"
                  value={school.fee_tariffs[item.key]}
                  onChange={(e) =>
                    onUpdateTariffs({
                      ...school.fee_tariffs,
                      [item.key]: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-mono-num"
                />
              </div>
            ))}
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#060E22] text-[#FFFFFF]">
                  <th className="px-3 py-2 text-xs font-black">Grade</th>
                  <th className="px-3 py-2 text-xs font-black text-right">Monthly Tuition (ETB)</th>
                </tr>
              </thead>
              <tbody>
                {ALL_GRADES.map((g) => (
                  <tr key={g} className="border-b border-[#E5E7EB]">
                    <td className="px-3 py-2 text-sm font-black">{g}</td>
                    <td className="px-3 py-2 text-sm font-mono-num text-right">
                      {getDefaultTuitionForGrade(school, g).toLocaleString()} ETB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={dict.finance.recordPayment}
          className="fixed inset-0 z-50 bg-[#000000]/75 flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="bg-[#FFFFFF] border-4 border-[#000000] rounded-xl w-full max-w-xl p-4 sm:p-6 space-y-4 max-h-[94dvh] overflow-y-auto">
            <h3 className="text-lg sm:text-xl font-black text-[#060E22] border-b-2 border-[#000000] pb-2">
              {dict.finance.recordPayment}
            </h3>
            <form onSubmit={handlePaymentSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-black mb-1">Student</label>
                  <select
                    value={payStudentId}
                    onChange={(e) => {
                      const sid = e.target.value;
                      setPayStudentId(sid);
                      const st = schoolStudents.find((s) => s.student_id === sid);
                      if (st && payFeeType === 'Monthly Tuition') {
                        const d = getDefaultTuitionForGrade(school, st.grade);
                        setPayAmountDue(d);
                        setPayAmountPaid(d);
                      }
                    }}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
                  >
                    {schoolStudents.map((st) => (
                      <option key={st.student_id} value={st.student_id}>
                        {st.student_id} — {getStudentDisplayName(st, lang, false).primary} ({st.grade})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Receipt Number (Supports Split Payment)</label>
                  <input
                    value={payReceiptNo}
                    onChange={(e) => setPayReceiptNo(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Month (መስከረም–ሰኔ)</label>
                  <select
                    value={payMonth}
                    onChange={(e) => setPayMonth(e.target.value as EthMonthKey)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
                  >
                    {ACADEMIC_MONTHS.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.bilingual}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Fee Type (8 Types)</label>
                  <select
                    value={payFeeType}
                    onChange={(e) => setPayFeeType(e.target.value as FeeType)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
                  >
                    {FEE_TYPES.map((ft) => (
                      <option key={ft.key} value={ft.key}>
                        {ft.label_en} ({ft.label_am})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Payment Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-black"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                    <option value="Telebirr">Telebirr</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Amount Due (ETB)</label>
                  <input
                    type="number"
                    min={0}
                    value={payAmountDue}
                    onChange={(e) => setPayAmountDue(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Amount Paid (ETB)</label>
                  <input
                    type="number"
                    min={0}
                    value={payAmountPaid}
                    onChange={(e) => setPayAmountPaid(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Payment Date</label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Cashier Name</label>
                  <input
                    value={payCashier}
                    onChange={(e) => setPayCashier(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-black mb-1">Notes</label>
                  <input
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] rounded-lg text-sm font-black cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-sm font-black cursor-pointer"
                >
                  Save Payment &amp; Issue Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
