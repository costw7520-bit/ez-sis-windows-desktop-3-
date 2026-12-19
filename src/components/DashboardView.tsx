import React from 'react';
import {
  FileSpreadsheet,
  GraduationCap,
  Receipt,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { ACADEMIC_MONTHS, ALL_GRADES } from '../data/curriculum';
import { t } from '../data/i18n';
import type { ActiveTab, Language, SchoolConfig, SISDatabase } from '../types/sis';
import {
  computeClassRanks,
  computeMonthlyDashboardMetrics,
  getStudentDisplayName,
} from '../utils/calculations';

interface DashboardViewProps {
  lang: Language;
  db: SISDatabase;
  school: SchoolConfig;
  onNavigate: (tab: ActiveTab) => void;
  onOpenNewStudent: () => void;
  onExportExcel: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  db,
  school,
  onNavigate,
  onOpenNewStudent,
  onExportExcel,
}) => {
  const dict = t(lang);
  const schoolStudents = db.students.filter((s) => s.school_id === school.school_id);
  const schoolReceipts = db.fee_transactions.filter((tx) => tx.school_id === school.school_id);

  const kgCount = schoolStudents.filter((s) => s.education_level === 'KG').length;
  const primaryCount = schoolStudents.filter((s) => s.education_level === 'PRIMARY_1_6').length;
  const middleCount = schoolStudents.filter((s) => s.education_level === 'MIDDLE_7_8').length;

  const monthlyStats = ACADEMIC_MONTHS.map((m) =>
    computeMonthlyDashboardMetrics(schoolStudents, school, schoolReceipts, m.key)
  );
  const annualCollected = schoolReceipts.reduce((sum, tx) => sum + tx.amount_paid, 0);
  const decMetrics = monthlyStats.find((m) => m.month === 'December') || monthlyStats[0];
  const annualOutstanding = monthlyStats.slice(0, 4).reduce((sum, m) => sum + m.totalBalance, 0);

  const gradeStats = ALL_GRADES.map((g) => {
    const enrolled = schoolStudents.filter((s) => s.grade === g);
    const ranks = computeClassRanks(schoolStudents, db.academic_records, school.school_id, g);
    const avgList = Object.values(ranks).map((r) => r.annualAvg);
    const gradeAvg =
      avgList.length > 0
        ? Math.round((avgList.reduce((a, b) => a + b, 0) / avgList.length) * 10) / 10
        : 0;
    return {
      grade: g,
      count: enrolled.length,
      gradeAvg,
    };
  }).filter((row) => row.count > 0);

  const recentReceipts = [...schoolReceipts]
    .sort((a, b) => b.payment_date.localeCompare(a.payment_date))
    .slice(0, 6);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top 4-Column KPI Grid (2-up compact grid on phones) */}
      <section aria-label="Key School Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-1 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-sm font-black text-[#4B5563] uppercase leading-tight">
              {dict.dashboard.totalStudents}
            </span>
            <Users className="w-4 h-4 sm:w-5 sm:h-5 text-[#060E22] shrink-0" />
          </div>
          <p className="text-2xl sm:text-4xl font-black text-[#000000] tabular-nums">
            {schoolStudents.length}
          </p>
          <p className="text-[11px] sm:text-xs font-extrabold text-[#4B5563] mt-1.5 sm:mt-2">
            KG: {kgCount} · 1–6: {primaryCount} · 7–8: {middleCount}
          </p>
        </div>

        <div className="bg-[#060E22] text-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-1 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-sm font-black text-[#E5E7EB] uppercase leading-tight">
              {dict.dashboard.totalRevenue}
            </span>
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFFFFF] shrink-0" />
          </div>
          <p className="text-2xl sm:text-4xl font-black text-[#FFFFFF] tabular-nums">
            {annualCollected.toLocaleString()}
          </p>
          <p className="text-[11px] sm:text-xs font-extrabold text-[#9CA3AF] mt-1.5 sm:mt-2">
            ETB · {schoolReceipts.length} Receipts
          </p>
        </div>

        <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-1 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-sm font-black text-[#4B5563] uppercase leading-tight">
              {dict.dashboard.outstandingBalance}
            </span>
            <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-[#060E22] shrink-0" />
          </div>
          <p className="text-2xl sm:text-4xl font-black text-[#000000] tabular-nums">
            {annualOutstanding.toLocaleString()}
          </p>
          <p className="text-[11px] sm:text-xs font-extrabold text-[#4B5563] mt-1.5 sm:mt-2">
            Sep–Dec / መስከረም–ታህሳስ
          </p>
        </div>

        <div className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-1 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-sm font-black text-[#4B5563] uppercase leading-tight">
              {dict.dashboard.collectionRate} (Dec)
            </span>
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-[#060E22] shrink-0" />
          </div>
          <p className="text-2xl sm:text-4xl font-black text-[#000000] tabular-nums">
            {decMetrics.collectionRate}%
          </p>
          <p className="text-[11px] sm:text-xs font-extrabold text-[#4B5563] mt-1.5 sm:mt-2">
            Paid: {decMetrics.paidCount} · Partial: {decMetrics.partialCount} · Unpaid: {decMetrics.unpaidCount + decMetrics.overdueCount}
          </p>
        </div>
      </section>

      {/* Quick Action Bar */}
      <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5">
        <h2 className="text-base sm:text-xl font-black text-[#000000] mb-3 sm:mb-4">
          {dict.dashboard.quickActions}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenNewStudent}
            className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-3 min-h-[46px] sm:min-h-[48px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#000000] rounded-lg text-xs sm:text-sm font-black transition-colors cursor-pointer text-center"
          >
            <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{dict.dashboard.registerStudent}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('academics')}
            className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-3 min-h-[46px] sm:min-h-[48px] bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black transition-colors cursor-pointer text-center"
          >
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{dict.dashboard.generateReportCard}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-3 min-h-[46px] sm:min-h-[48px] bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black transition-colors cursor-pointer text-center"
          >
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{dict.dashboard.recordPayment}</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-3 min-h-[46px] sm:min-h-[48px] bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black transition-colors cursor-pointer text-center"
          >
            <FileSpreadsheet className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{dict.dashboard.exportExcel}</span>
          </button>
        </div>
      </section>

      {/* Main Split: 10-Month Fee Collection & Grade Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Monthly Collection Progress (Sep - Jun) */}
        <section className="lg:col-span-7 bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-4 sm:p-5">
          <h2 className="text-base sm:text-xl font-black text-[#000000] mb-3 sm:mb-4">
            {dict.dashboard.monthlyCollectionTitle}
          </h2>
          <div className="space-y-3">
            {ACADEMIC_MONTHS.map((m, idx) => {
              const stat = monthlyStats[idx];
              return (
                <div key={m.key} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs sm:text-sm font-black">
                    <span className="text-[#000000]">
                      {m.label_am} ({m.label_en})
                    </span>
                    <span className="font-mono-num text-[#000000]">
                      {stat.totalPaid.toLocaleString()} / {stat.totalDue.toLocaleString()} ETB ({stat.collectionRate}%)
                    </span>
                  </div>
                  <div className="w-full h-3 bg-[#E5E7EB] border border-[#000000] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#060E22]"
                      style={{ width: `${Math.min(100, stat.collectionRate)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Grade Breakdown & Recent Receipts */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-5">
            <h2 className="text-lg sm:text-xl font-black text-[#000000] mb-3">
              {dict.dashboard.gradeBreakdown}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#060E22] text-[#FFFFFF]">
                    <th className="px-3 py-2.5 text-xs font-black border border-[#000000]">Grade</th>
                    <th className="px-3 py-2.5 text-xs font-black text-center border border-[#000000]">Students</th>
                    <th className="px-3 py-2.5 text-xs font-black text-center border border-[#000000]">Avg (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {gradeStats.map((row) => (
                    <tr key={row.grade} className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]">
                      <td className="px-3 py-2.5 text-sm font-black text-[#000000] border border-[#E5E7EB]">
                        {row.grade}
                      </td>
                      <td className="px-3 py-2.5 text-sm font-black text-center tabular-nums border border-[#E5E7EB]">
                        {row.count}
                      </td>
                      <td className="px-3 py-2.5 text-sm score-cell-bold border border-[#E5E7EB]">
                        {row.gradeAvg}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-5">
            <h2 className="text-lg sm:text-xl font-black text-[#000000] mb-3">
              {dict.dashboard.recentReceipts}
            </h2>
            <div className="divide-y divide-[#E5E7EB]">
              {recentReceipts.map((tx) => {
                const st = schoolStudents.find((s) => s.student_id === tx.student_id);
                const dn = st ? getStudentDisplayName(st, lang, false) : null;
                return (
                  <div key={tx.line_id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#000000] truncate">
                        {dn ? dn.primary : tx.student_id}
                      </p>
                      {dn?.secondary && (
                        <p className="text-xs font-bold text-[#060E22] truncate">{dn.secondary}</p>
                      )}
                      <p className="text-xs font-bold text-[#4B5563]">
                        {tx.receipt_number} · {tx.month} · {tx.fee_type}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono-num text-[#000000]">
                        {tx.amount_paid.toLocaleString()} ETB
                      </p>
                      <p className="text-xs font-black text-[#4B5563]">{tx.payment_status}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
