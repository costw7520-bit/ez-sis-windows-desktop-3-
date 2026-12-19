import React from 'react';
import type { FeeTransaction, SchoolConfig, Student } from '../types/sis';
import { aggregateReceiptTotals, getStudentNameAm, getStudentNameEn } from '../utils/calculations';

interface PaymentReceiptA4Props {
  school: SchoolConfig;
  student?: Student;
  receiptNumber: string;
  transactions: FeeTransaction[];
}

export const PaymentReceiptA4: React.FC<PaymentReceiptA4Props> = ({
  school,
  student,
  receiptNumber,
  transactions,
}) => {
  const { lines, totalDue, totalPaid, totalBalance } = aggregateReceiptTotals(transactions, receiptNumber);
  const firstLine = lines[0];
  const nameEn = student ? getStudentNameEn(student) : '';
  const nameAm = student ? getStudentNameAm(student) : '';

  return (
    <div className="a4-sheet p-8 bg-[#FFFFFF] text-[#000000] border border-[#000000] flex flex-col justify-between">
      <div>
        {/* School Banner */}
        <div className="flex items-center justify-between gap-4 border-b-4 border-[#060E22] pb-4 mb-5">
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
              <h1 className="text-2xl font-black text-[#060E22]">{school.name_en}</h1>
              <p className="text-base font-black text-[#000000]">{school.name_am}</p>
              <p className="text-xs font-extrabold text-[#4B5563]">
                {school.region_am} ({school.region_en}) · {school.zone_am} ({school.zone_en}) · {school.city_am} ({school.city_en}) · {school.kebele_am} ({school.kebele_en})
              </p>
              <p className="text-sm font-black text-[#000000] mt-1">
                OFFICIAL FEE PAYMENT RECEIPT / የትምህርት ክፍያ ደረሰኝ
              </p>
            </div>
          </div>

          <div className="text-right border-2 border-[#000000] bg-[#F9FAFB] px-4 py-2.5 rounded-lg shrink-0">
            <p className="text-[11px] font-black text-[#4B5563]">RECEIPT NO.</p>
            <p className="text-base font-mono-num text-[#060E22]">{receiptNumber}</p>
            <p className="text-xs font-mono-num text-[#000000] mt-0.5">
              Date: {firstLine?.payment_date || new Date().toISOString().slice(0, 10)}
            </p>
          </div>
        </div>

        {/* Payer / Student Details */}
        <div className="grid grid-cols-2 gap-4 border-2 border-[#000000] bg-[#F9FAFB] p-4 mb-5 text-sm">
          <div>
            <p className="text-xs font-black text-[#4B5563]">STUDENT NAME / የተማሪ ስም</p>
            {student ? (
              <>
                {nameEn && <p className="text-base font-black text-[#000000]">{nameEn}</p>}
                {nameAm && <p className="text-sm font-black text-[#060E22]">{nameAm}</p>}
              </>
            ) : (
              <p className="text-base font-black text-[#000000]">{firstLine?.student_id}</p>
            )}
            <p className="text-xs font-bold text-[#4B5563] mt-1">
              Student ID: <span className="font-mono-num text-[#000000]">{student?.student_id || firstLine?.student_id}</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-black text-[#4B5563]">GRADE &amp; ADDRESS / ክፍል እና አድራሻ</p>
            <p className="text-base font-black text-[#000000]">
              {student ? `${student.grade} (Section ${student.section})` : '-'}
            </p>
            <p className="text-xs font-bold text-[#4B5563] mt-1">
              City: <span className="text-[#000000]">{student?.city || 'ቡታጅራ (Butajira)'}</span> · Method:{' '}
              <span className="text-[#000000]">{firstLine?.payment_method || 'Cash'}</span>
            </p>
          </div>
        </div>

        {/* Line Items Table */}
        <table className="w-full border-collapse border-2 border-[#000000] mb-6">
          <thead>
            <tr className="bg-[#060E22] text-[#FFFFFF]">
              <th className="border border-[#000000] px-3 py-2.5 text-left text-xs font-black">Month / ወር</th>
              <th className="border border-[#000000] px-3 py-2.5 text-left text-xs font-black">Fee Type / የክፍያ ዓይነት</th>
              <th className="border border-[#000000] px-3 py-2.5 text-right text-xs font-black">Amount Due (ETB)</th>
              <th className="border border-[#000000] px-3 py-2.5 text-right text-xs font-black">Amount Paid (ETB)</th>
              <th className="border border-[#000000] px-3 py-2.5 text-right text-xs font-black">Balance (ETB)</th>
              <th className="border border-[#000000] px-3 py-2.5 text-center text-xs font-black">Status</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.line_id} className="border-b border-[#000000]">
                <td className="border border-[#000000] px-3 py-2.5 text-sm font-black">{line.month}</td>
                <td className="border border-[#000000] px-3 py-2.5 text-sm font-bold">{line.fee_type}</td>
                <td className="border border-[#000000] px-3 py-2.5 text-sm font-mono-num text-right">
                  {line.amount_due.toLocaleString()}
                </td>
                <td className="border border-[#000000] px-3 py-2.5 text-sm font-mono-num text-right">
                  {line.amount_paid.toLocaleString()}
                </td>
                <td className="border border-[#000000] px-3 py-2.5 text-sm font-mono-num text-right">
                  {line.balance.toLocaleString()}
                </td>
                <td className="border border-[#000000] px-3 py-2.5 text-xs font-black text-center">
                  {line.payment_status}
                </td>
              </tr>
            ))}
            <tr className="bg-[#E5E7EB]">
              <td colSpan={2} className="border border-[#000000] px-3 py-3 text-sm font-black">
                TOTAL / ጠቅላላ ድምር (ETB)
              </td>
              <td className="border border-[#000000] px-3 py-3 text-sm font-mono-num text-right">
                {totalDue.toLocaleString()} ETB
              </td>
              <td className="border border-[#000000] px-3 py-3 text-base font-mono-num text-right text-[#060E22]">
                {totalPaid.toLocaleString()} ETB
              </td>
              <td className="border border-[#000000] px-3 py-3 text-sm font-mono-num text-right">
                {totalBalance.toLocaleString()} ETB
              </td>
              <td className="border border-[#000000] px-3 py-3 text-xs font-black text-center">
                {totalBalance === 0 ? 'PAID' : 'PARTIAL'}
              </td>
            </tr>
          </tbody>
        </table>

        {firstLine?.notes && (
          <div className="border border-[#000000] bg-[#F9FAFB] p-3 text-xs font-bold mb-6">
            <strong>Notes / ማስታወሻ:</strong> {firstLine.notes}
          </div>
        )}
      </div>

      <div>
        <div className="grid grid-cols-2 gap-8 pt-6 border-t-2 border-[#000000] text-xs">
          <div>
            <p className="font-black">Cashier / ገንዘብ ተቀባይ ({firstLine?.cashier_name || 'School Cashier'}):</p>
            <div className="border-b-2 border-[#000000] h-8 mt-2" />
          </div>
          <div>
            <p className="font-black">Payer / Parent Signature &amp; Stamp:</p>
            <div className="border-b-2 border-[#000000] h-8 mt-2" />
          </div>
        </div>
        <p className="text-[10px] font-black text-[#4B5563] text-center mt-4">
          ZE Software and AI Development Center · By Eyob Zewdie · +251976956895 · Butajir
        </p>
      </div>
    </div>
  );
};
