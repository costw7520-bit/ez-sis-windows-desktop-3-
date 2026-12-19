import React, { useEffect, useRef, useState } from 'react';
import { AcademicsView } from './components/AcademicsView';
import { CompleteStudentA4 } from './components/CompleteStudentA4';
import { DashboardView } from './components/DashboardView';
import { DeveloperFooter } from './components/DeveloperFooter';
import { FinanceView } from './components/FinanceView';
import { HealthView } from './components/HealthView';
import { PaymentReceiptA4 } from './components/PaymentReceiptA4';
import { PinLockGate } from './components/PinLockGate';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { ReportCardA4 } from './components/ReportCardA4';
import { StudentFormModal } from './components/StudentFormModal';
import { StudentsView } from './components/StudentsView';
import { SyncSettingsView } from './components/SyncSettingsView';
import { WideHeaderBanner } from './components/WideHeaderBanner';
import { t } from './data/i18n';
import { buildSeedDatabase } from './data/seedData';
import type {
  AcademicRecord,
  ActiveTab,
  BackupSnapshot,
  FeeTariffConfig,
  FeeTransaction,
  GradeName,
  HealthSpecialNeeds,
  Language,
  ParentGuardianRecord,
  SchoolConfig,
  SISDatabase,
  Student,
} from './types/sis';
import { computeClassRanks, getStudentDisplayName } from './utils/calculations';
import { exportWorkbookXlsx, pushSyncToGoogleAppsScript } from './utils/excelSync';
import { downloadElementsAsA4Pdf } from './utils/pdfExport';
import {
  createSnapshot,
  exportJsonBackup,
  listSnapshots,
  loadDatabase,
  saveDatabase,
} from './utils/storage';

type PreviewDocState =
  | { type: 'student'; student: Student }
  | { type: 'report_single'; student: Student }
  | { type: 'report_batch'; grade: GradeName }
  | { type: 'receipt'; receiptNumber: string }
  | null;

export default function App() {
  const [db, setDb] = useState<SISDatabase>(() => buildSeedDatabase());
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>([]);
  const [toast, setToast] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocState>(null);

  // Hidden offscreen ref for one-click direct A4 PDF download without opening preview
  const offscreenPdfRef = useRef<HTMLDivElement>(null);
  const [directPdfDoc, setDirectPdfDoc] = useState<PreviewDocState>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const loaded = await loadDatabase();
      const snaps = await listSnapshots();
      if (mounted) {
        setDb(loaded);
        setSnapshots(snaps);
        setHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 4000);
  };

  const commitDb = (updater: (prev: SISDatabase) => SISDatabase, autoSnapshotLabel?: string) => {
    setDb((prev) => {
      const next = updater(prev);
      void saveDatabase(next);
      if (autoSnapshotLabel && next.sync_config.auto_snapshot_enabled) {
        void createSnapshot(next, autoSnapshotLabel, 'auto').then(() => {
          void listSnapshots().then(setSnapshots);
        });
      }
      return next;
    });
  };

  const activeSchool =
    db.schools_config.find((s) => s.school_id === db.active_school_id) || db.schools_config[0];

  const schoolStudents = db.students.filter((s) => s.school_id === activeSchool.school_id);

  // One-click PDF helper
  useEffect(() => {
    if (!directPdfDoc || !offscreenPdfRef.current) return;
    const timer = setTimeout(async () => {
      try {
        if (!offscreenPdfRef.current) return;
        const sheets = Array.from(offscreenPdfRef.current.querySelectorAll<HTMLElement>('.a4-sheet'));
        if (sheets.length > 0) {
          const name =
            directPdfDoc.type === 'student'
              ? `Complete-Student-${directPdfDoc.student.student_id}.pdf`
              : directPdfDoc.type === 'report_single'
                ? `Report-Card-${directPdfDoc.student.student_id}.pdf`
                : directPdfDoc.type === 'report_batch'
                  ? `Report-Cards-${directPdfDoc.grade.replace(/\s+/g, '-')}.pdf`
                  : `Receipt-${directPdfDoc.receiptNumber}.pdf`;
          await downloadElementsAsA4Pdf(sheets, name);
          notify(`Downloaded ${name}`);
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to generate A4 PDF.');
      } finally {
        setDirectPdfDoc(null);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [directPdfDoc]);

  const handleQuickPdf = () => {
    const firstStudent = schoolStudents[0];
    if (activeTab === 'academics' && firstStudent) {
      setDirectPdfDoc({ type: 'report_single', student: firstStudent });
    } else if (activeTab === 'finance') {
      const firstReceipt = db.fee_transactions.find((tx) => tx.school_id === activeSchool.school_id);
      if (firstReceipt) {
        setDirectPdfDoc({ type: 'receipt', receiptNumber: firstReceipt.receipt_number });
      }
    } else if (firstStudent) {
      setDirectPdfDoc({ type: 'student', student: firstStudent });
    }
  };

  const handleQuickPrintPreview = () => {
    const firstStudent = schoolStudents[0];
    if (activeTab === 'academics' && firstStudent) {
      setPreviewDoc({ type: 'report_single', student: firstStudent });
    } else if (activeTab === 'finance') {
      const firstReceipt = db.fee_transactions.find((tx) => tx.school_id === activeSchool.school_id);
      if (firstReceipt) {
        setPreviewDoc({ type: 'receipt', receiptNumber: firstReceipt.receipt_number });
      }
    } else if (firstStudent) {
      setPreviewDoc({ type: 'student', student: firstStudent });
    }
  };

  const handleQuickPrint = () => {
    if (!previewDoc && schoolStudents[0]) {
      setPreviewDoc({ type: 'report_single', student: schoolStudents[0] });
      setTimeout(() => window.print(), 200);
    } else {
      window.print();
    }
  };

  const handleQuickSync = async () => {
    if (!db.sync_config.apps_script_url) {
      setActiveTab('settings');
      notify('Configure your Google Apps Script Web App URL in Settings to sync.');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await pushSyncToGoogleAppsScript(db.sync_config.apps_script_url, db, activeSchool);
      commitDb((prev) => ({
        ...prev,
        sync_config: {
          ...prev.sync_config,
          last_sync_at: new Date().toISOString(),
          last_sync_status: res.message,
        },
      }));
      notify(res.message);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSaveCompleteStudent = (payload: {
    student: Student;
    parent: ParentGuardianRecord;
    health: HealthSpecialNeeds;
    academic: AcademicRecord;
  }) => {
    commitDb((prev) => {
      const upsert = <T,>(arr: T[], item: T, match: (x: T) => boolean) =>
        arr.some(match) ? arr.map((x) => (match(x) ? item : x)) : [item, ...arr];
      return {
        ...prev,
        students: upsert(prev.students, payload.student, (s) => s.student_id === payload.student.student_id),
        parents_guardians: upsert(
          prev.parents_guardians,
          payload.parent,
          (p) => p.student_id === payload.student.student_id
        ),
        health_special_needs: upsert(
          prev.health_special_needs,
          payload.health,
          (h) => h.student_id === payload.student.student_id
        ),
        academic_records: upsert(
          prev.academic_records,
          payload.academic,
          (a) => a.student_id === payload.student.student_id
        ),
      };
    }, `Student Saved: ${getStudentDisplayName(payload.student, lang, false).primary}`);
    setShowStudentModal(false);
    setEditingStudent(null);
    notify(`Saved complete record for ${getStudentDisplayName(payload.student, lang, false).primary}.`);
  };

  const renderPreviewSheets = (doc: PreviewDocState) => {
    if (!doc) return null;
    if (doc.type === 'student') {
      const st = doc.student;
      return (
        <CompleteStudentA4
          school={activeSchool}
          student={st}
          parentRecord={db.parents_guardians.find((p) => p.student_id === st.student_id)}
          healthRecord={db.health_special_needs.find((h) => h.student_id === st.student_id)}
          academicRecord={db.academic_records.find((a) => a.student_id === st.student_id)}
        />
      );
    }
    if (doc.type === 'report_single') {
      const st = doc.student;
      const ranks = computeClassRanks(schoolStudents, db.academic_records, activeSchool.school_id, st.grade);
      const classmatesCount = schoolStudents.filter((s) => s.grade === st.grade).length;
      return (
        <ReportCardA4
          school={activeSchool}
          student={st}
          academicRecord={db.academic_records.find((a) => a.student_id === st.student_id)}
          summary={ranks[st.student_id]}
          totalClassmates={classmatesCount}
        />
      );
    }
    if (doc.type === 'report_batch') {
      const gradeStudents = schoolStudents.filter((s) => s.grade === doc.grade);
      const ranks = computeClassRanks(schoolStudents, db.academic_records, activeSchool.school_id, doc.grade);
      return (
        <>
          {gradeStudents.map((st) => (
            <ReportCardA4
              key={st.student_id}
              school={activeSchool}
              student={st}
              academicRecord={db.academic_records.find((a) => a.student_id === st.student_id)}
              summary={ranks[st.student_id]}
              totalClassmates={gradeStudents.length}
            />
          ))}
        </>
      );
    }
    if (doc.type === 'receipt') {
      const lines = db.fee_transactions.filter((tx) => tx.receipt_number === doc.receiptNumber);
      const st = schoolStudents.find((s) => s.student_id === lines[0]?.student_id);
      return (
        <PaymentReceiptA4
          school={activeSchool}
          student={st}
          receiptNumber={doc.receiptNumber}
          transactions={db.fee_transactions}
        />
      );
    }
    return null;
  };

  const dict = t(lang);

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-[#000000]">
      <WideHeaderBanner
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
        schools={db.schools_config}
        activeSchool={activeSchool}
        onSelectSchool={(schoolId) =>
          commitDb((prev) => ({ ...prev, active_school_id: schoolId }))
        }
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickPdf={handleQuickPdf}
        onQuickPrintPreview={handleQuickPrintPreview}
        onQuickPrint={handleQuickPrint}
        onBackupJson={() => {
          exportJsonBackup(db);
          notify('Exported integrity-verified JSON backup.');
        }}
        onQuickSync={handleQuickSync}
        isSyncing={isSyncing}
        isUnlocked={isUnlocked}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          onClick={() => setToast('')}
          className="no-print fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] sm:w-auto max-w-md bg-[#060E22] text-[#FFFFFF] border-2 border-[#FFFFFF] rounded-xl px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-black shadow-2xl cursor-pointer text-center"
        >
          {toast}
        </div>
      )}

      <main className="no-print flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {!hydrated ? (
          <div className="p-10 bg-[#FFFFFF] border-2 border-[#000000] rounded-xl text-center font-black">
            Loading EZ Student Information System...
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                lang={lang}
                db={db}
                school={activeSchool}
                onNavigate={setActiveTab}
                onOpenNewStudent={() => {
                  setEditingStudent(null);
                  setShowStudentModal(true);
                }}
                onExportExcel={() => {
                  exportWorkbookXlsx(db, activeSchool);
                  notify('Exported 7-sheet Excel (.xlsx) workbook.');
                }}
              />
            )}

            {activeTab === 'students' && (
              <StudentsView
                lang={lang}
                db={db}
                school={activeSchool}
                onAddStudent={() => {
                  setEditingStudent(null);
                  setShowStudentModal(true);
                }}
                onEditStudent={(st) => {
                  setEditingStudent(st);
                  setShowStudentModal(true);
                }}
                onPreviewStudentA4={(st) => setPreviewDoc({ type: 'student', student: st })}
                onDownloadStudentPdf={(st) => setDirectPdfDoc({ type: 'student', student: st })}
              />
            )}

            {activeTab === 'academics' && (
              <AcademicsView
                lang={lang}
                db={db}
                school={activeSchool}
                onUpdateAcademicRecord={(rec) =>
                  commitDb((prev) => ({
                    ...prev,
                    academic_records: prev.academic_records.some((r) => r.student_id === rec.student_id)
                      ? prev.academic_records.map((r) => (r.student_id === rec.student_id ? rec : r))
                      : [rec, ...prev.academic_records],
                  }))
                }
                onPreviewReportCard={(st) => setPreviewDoc({ type: 'report_single', student: st })}
                onDownloadReportPdf={(st) => setDirectPdfDoc({ type: 'report_single', student: st })}
                onBatchGradeReportCards={(grade) => setPreviewDoc({ type: 'report_batch', grade })}
              />
            )}

            {activeTab === 'finance' &&
              (!isUnlocked ? (
                <PinLockGate
                  lang={lang}
                  expectedPinHash={db.security_config.pin_hash}
                  moduleTitle={dict.nav.finance}
                  onUnlock={() => {
                    setIsUnlocked(true);
                    notify('Protected Finance & Health modules unlocked.');
                  }}
                />
              ) : (
                <FinanceView
                  lang={lang}
                  db={db}
                  school={activeSchool}
                  onAddTransaction={(tx: FeeTransaction) => {
                    commitDb(
                      (prev) => ({
                        ...prev,
                        fee_transactions: [tx, ...prev.fee_transactions],
                      }),
                      `Fee Receipt: ${tx.receipt_number}`
                    );
                    notify(`Recorded ${tx.amount_paid.toLocaleString()} ETB (${tx.receipt_number}).`);
                  }}
                  onUpdateTariffs={(tariffs: FeeTariffConfig) => {
                    commitDb((prev) => ({
                      ...prev,
                      schools_config: prev.schools_config.map((s) =>
                        s.school_id === activeSchool.school_id ? { ...s, fee_tariffs: tariffs } : s
                      ),
                    }));
                    notify('Fee structure tariffs updated.');
                  }}
                  onPreviewReceipt={(receiptNumber) =>
                    setPreviewDoc({ type: 'receipt', receiptNumber })
                  }
                  onExportExcel={() => {
                    exportWorkbookXlsx(db, activeSchool);
                    notify('Exported 7-sheet Excel (.xlsx) workbook.');
                  }}
                  onLock={() => setIsUnlocked(false)}
                />
              ))}

            {activeTab === 'health' &&
              (!isUnlocked ? (
                <PinLockGate
                  lang={lang}
                  expectedPinHash={db.security_config.pin_hash}
                  moduleTitle={dict.nav.health}
                  onUnlock={() => {
                    setIsUnlocked(true);
                    notify('Protected Finance & Health modules unlocked.');
                  }}
                />
              ) : (
                <HealthView
                  lang={lang}
                  db={db}
                  school={activeSchool}
                  onUpdateHealth={(rec) => {
                    commitDb(
                      (prev) => ({
                        ...prev,
                        health_special_needs: prev.health_special_needs.some(
                          (h) => h.student_id === rec.student_id
                        )
                          ? prev.health_special_needs.map((h) =>
                              h.student_id === rec.student_id ? rec : h
                            )
                          : [rec, ...prev.health_special_needs],
                      }),
                      `Health Updated: ${rec.student_id}`
                    );
                    notify(`Saved health record for ${rec.student_id}.`);
                  }}
                  onLock={() => setIsUnlocked(false)}
                />
              ))}

            {activeTab === 'settings' && (
              <SyncSettingsView
                lang={lang}
                db={db}
                school={activeSchool}
                snapshots={snapshots}
                onUpdateSchool={(updated: SchoolConfig) =>
                  commitDb((prev) => ({
                    ...prev,
                    schools_config: prev.schools_config.map((s) =>
                      s.school_id === updated.school_id ? updated : s
                    ),
                  }))
                }
                onAddSchool={(newSch: SchoolConfig) =>
                  commitDb((prev) => ({
                    ...prev,
                    active_school_id: newSch.school_id,
                    schools_config: [...prev.schools_config, newSch],
                  }))
                }
                onReplaceDatabase={(nextDb) => {
                  setDb(nextDb);
                  void saveDatabase(nextDb);
                }}
                onCreateManualSnapshot={async () => {
                  const snap = await createSnapshot(
                    db,
                    `Manual Backup (${activeSchool.name_en})`,
                    'manual'
                  );
                  const list = await listSnapshots();
                  setSnapshots(list);
                  notify(`Saved snapshot ${snap.snapshot_id}.`);
                }}
                onRestoreSnapshot={(snap) => {
                  setDb(snap.payload);
                  void saveDatabase(snap.payload);
                  notify(`Restored snapshot from ${new Date(snap.created_at).toLocaleString()}.`);
                }}
                onUpdatePinHash={(pinHash) =>
                  commitDb((prev) => ({
                    ...prev,
                    security_config: { ...prev.security_config, pin_hash: pinHash },
                  }))
                }
                onUpdateSyncConfig={(url, status) =>
                  commitDb((prev) => ({
                    ...prev,
                    sync_config: {
                      ...prev.sync_config,
                      apps_script_url: url,
                      last_sync_at: new Date().toISOString(),
                      last_sync_status: status,
                    },
                  }))
                }
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      <DeveloperFooter lang={lang} />

      {/* Complete Student Form Modal */}
      {showStudentModal && (
        <StudentFormModal
          lang={lang}
          school={activeSchool}
          existingStudent={editingStudent || undefined}
          existingParent={
            editingStudent
              ? db.parents_guardians.find((p) => p.student_id === editingStudent.student_id)
              : undefined
          }
          existingHealth={
            editingStudent
              ? db.health_special_needs.find((h) => h.student_id === editingStudent.student_id)
              : undefined
          }
          existingAcademic={
            editingStudent
              ? db.academic_records.find((a) => a.student_id === editingStudent.student_id)
              : undefined
          }
          isUnlocked={isUnlocked}
          onRequestUnlock={() => {
            setShowStudentModal(false);
            setActiveTab('health');
          }}
          onSave={handleSaveCompleteStudent}
          onClose={() => {
            setShowStudentModal(false);
            setEditingStudent(null);
          }}
        />
      )}

      {/* Interactive A4 Print Preview Modal */}
      {previewDoc && (
        <PrintPreviewModal
          title={
            previewDoc.type === 'student'
              ? `Complete Student Form — ${getStudentDisplayName(previewDoc.student, lang, false).primary}`
              : previewDoc.type === 'report_single'
                ? `Report Card — ${getStudentDisplayName(previewDoc.student, lang, false).primary}`
                : previewDoc.type === 'report_batch'
                  ? `Batch Report Cards — ${previewDoc.grade}`
                  : `Payment Receipt — ${previewDoc.receiptNumber}`
          }
          filename={
            previewDoc.type === 'student'
              ? `Complete-Student-${previewDoc.student.student_id}.pdf`
              : previewDoc.type === 'report_single'
                ? `Report-Card-${previewDoc.student.student_id}.pdf`
                : previewDoc.type === 'report_batch'
                  ? `Report-Cards-${previewDoc.grade.replace(/\s+/g, '-')}.pdf`
                  : `Receipt-${previewDoc.receiptNumber}.pdf`
          }
          onClose={() => setPreviewDoc(null)}
        >
          {renderPreviewSheets(previewDoc)}
        </PrintPreviewModal>
      )}

      {/* Print-only root for direct window.print() */}
      {previewDoc && <div className="hidden print-only-root">{renderPreviewSheets(previewDoc)}</div>}

      {/* Offscreen capture container for instant one-click A4 PDF download */}
      {directPdfDoc && (
        <div
          ref={offscreenPdfRef}
          aria-hidden="true"
          className="no-print fixed -left-[9999px] top-0 pointer-events-none"
        >
          {renderPreviewSheets(directPdfDoc)}
        </div>
      )}
    </div>
  );
}
