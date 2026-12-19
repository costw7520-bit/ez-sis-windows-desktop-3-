import React, { useState } from 'react';
import {
  Building2,
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  FileSpreadsheet,
  History,
  KeyRound,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Upload,
} from 'lucide-react';
import { ALL_GRADES } from '../data/curriculum';
import { t } from '../data/i18n';
import type { BackupSnapshot, Language, SchoolConfig, SISDatabase } from '../types/sis';
import { hashPin, validateBackupPayload } from '../utils/calculations';
import {
  exportCsvSheet,
  exportWorkbookXlsx,
  GOOGLE_APPS_SCRIPT_CODE,
  importExcelOrCsvFile,
  pullSyncFromGoogleAppsScript,
  pushSyncToGoogleAppsScript,
} from '../utils/excelSync';
import { exportJsonBackup } from '../utils/storage';

interface SyncSettingsViewProps {
  lang: Language;
  db: SISDatabase;
  school: SchoolConfig;
  snapshots: BackupSnapshot[];
  onUpdateSchool: (school: SchoolConfig) => void;
  onAddSchool: (school: SchoolConfig) => void;
  onReplaceDatabase: (nextDb: SISDatabase) => void;
  onCreateManualSnapshot: () => void;
  onRestoreSnapshot: (snap: BackupSnapshot) => void;
  onUpdatePinHash: (nextHash: string) => void;
  onUpdateSyncConfig: (url: string, status: string) => void;
  onNotify: (msg: string) => void;
}

export const SyncSettingsView: React.FC<SyncSettingsViewProps> = ({
  lang,
  db,
  school,
  snapshots,
  onUpdateSchool,
  onAddSchool,
  onReplaceDatabase,
  onCreateManualSnapshot,
  onRestoreSnapshot,
  onUpdatePinHash,
  onUpdateSyncConfig,
  onNotify,
}) => {
  const dict = t(lang);
  const [schoolDraft, setSchoolDraft] = useState<SchoolConfig>(school);
  const [appsScriptUrl, setAppsScriptUrl] = useState(db.sync_config.apps_script_url);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedApkCmd, setCopiedApkCmd] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);

  const capacitorBuildCommands = [
    'npm install @capacitor/core @capacitor/cli @capacitor/android',
    'npm run build',
    'npx cap add android',
    'npx cap sync android',
    'npx cap open android',
    '# In Android Studio: Build -> Build Bundle(s) / APK(s) -> Build APK(s)',
  ].join('\n');

  const handleDownloadCapacitorConfig = () => {
    const configPayload = {
      appId: 'et.zesoftware.ezsis',
      appName: 'EZ Student Information System',
      webDir: 'dist',
      android: {
        allowMixedContent: false,
      },
    };
    const blob = new Blob([JSON.stringify(configPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'capacitor.config.json';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded capacitor.config.json for Android Studio APK packaging.');
  };

  const copyApkCommands = async () => {
    await navigator.clipboard.writeText(capacitorBuildCommands);
    setCopiedApkCmd(true);
    setTimeout(() => setCopiedApkCmd(false), 2000);
  };

  // Sync draft when switching school
  React.useEffect(() => {
    setSchoolDraft(school);
  }, [school.school_id]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const updated = { ...schoolDraft, logo: reader.result as string };
        setSchoolDraft(updated);
        onUpdateSchool(updated);
        onNotify('Custom school logo updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSchool(schoolDraft);
    onNotify(`Saved configuration for ${schoolDraft.name_en}.`);
  };

  const handleAddNewSchool = () => {
    const id = `SCH-${Date.now().toString().slice(-4)}`;
    const newSchool: SchoolConfig = {
      ...school,
      school_id: id,
      name_en: `New Partner School (${id})`,
      name_am: `አዲስ ትምህርት ቤት (${id})`,
      kebele_en: 'Butajira',
      kebele_am: 'ቡታጅራ',
      active_grades: ALL_GRADES,
    };
    onAddSchool(newSchool);
    onNotify(`Added ${newSchool.name_en}.`);
  };

  const handlePinUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) {
      onNotify('Security PIN must be at least 4 characters.');
      return;
    }
    if (newPin !== confirmPin) {
      onNotify('PIN confirmation does not match.');
      return;
    }
    const hashed = await hashPin(newPin);
    onUpdatePinHash(hashed);
    setNewPin('');
    setConfirmPin('');
    onNotify('Security PIN updated and stored safely.');
  };

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid || !check.db) {
        onNotify(check.error || 'Invalid backup file.');
        return;
      }
      onReplaceDatabase(check.db);
      onNotify('JSON backup restored and checksum verified.');
    } catch {
      onNotify('Could not read JSON backup file.');
    }
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await importExcelOrCsvFile(file, db, school);
      onReplaceDatabase(res.nextDb);
      onNotify(
        `Imported ${res.importedStudents} student(s) and ${res.importedReceipts} receipt line(s).`
      );
    } catch {
      onNotify('Failed to parse Excel / CSV file.');
    }
  };

  const handlePushSync = async () => {
    setSyncBusy(true);
    try {
      const result = await pushSyncToGoogleAppsScript(appsScriptUrl, db, school);
      onUpdateSyncConfig(appsScriptUrl, result.message);
      onNotify(result.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed.';
      onUpdateSyncConfig(appsScriptUrl, msg);
      onNotify(msg);
    } finally {
      setSyncBusy(false);
    }
  };

  const handlePullSync = async () => {
    setSyncBusy(true);
    try {
      const result = await pullSyncFromGoogleAppsScript(appsScriptUrl);
      onUpdateSyncConfig(appsScriptUrl, result.message);
      onNotify(result.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pull failed.';
      onUpdateSyncConfig(appsScriptUrl, msg);
      onNotify(msg);
    } finally {
      setSyncBusy(false);
    }
  };

  const copyAppsScript = async () => {
    await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const inputClass =
    'w-full px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold text-[#000000]';

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0">
      {/* 1. Multi-School Configuration & Custom Logo Upload */}
      <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#000000] pb-3">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-[#060E22]" />
            <h2 className="text-xl font-black text-[#000000]">
              Multi-School Profile &amp; Branding ({schoolDraft.name_en})
            </h2>
          </div>
          <button
            type="button"
            onClick={handleAddNewSchool}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] bg-[#FFFFFF] border-2 border-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs font-black cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New School</span>
          </button>
        </div>

        <form onSubmit={handleSaveSchool} className="space-y-4">
          <div className="flex flex-wrap items-center gap-5 p-4 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl">
            <div className="w-24 h-24 rounded-full border-4 border-[#060E22] bg-[#FFFFFF] overflow-hidden shrink-0">
              {schoolDraft.logo && (
                <img
                  src={schoolDraft.logo}
                  alt={schoolDraft.name_en}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-black text-[#000000]">Very Large School Logo Upload</p>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Upload Custom Logo</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-black mb-1">School Name (English)</label>
              <input
                className={inputClass}
                value={schoolDraft.name_en}
                onChange={(e) => setSchoolDraft({ ...schoolDraft, name_en: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">School Name (Amharic / አማርኛ)</label>
              <input
                className={inputClass}
                value={schoolDraft.name_am}
                onChange={(e) => setSchoolDraft({ ...schoolDraft, name_am: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">Academic Year</label>
              <input
                className={inputClass}
                value={schoolDraft.academic_year}
                onChange={(e) => setSchoolDraft({ ...schoolDraft, academic_year: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">Region (Amharic)</label>
              <input
                className={inputClass}
                value={schoolDraft.region_am}
                onChange={(e) => setSchoolDraft({ ...schoolDraft, region_am: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">Zone (Amharic)</label>
              <input
                className={inputClass}
                value={schoolDraft.zone_am}
                onChange={(e) => setSchoolDraft({ ...schoolDraft, zone_am: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black mb-1">City &amp; Kebele</label>
              <input
                className={inputClass}
                value={`${schoolDraft.city_am} / ${schoolDraft.kebele_am} (${schoolDraft.kebele_en})`}
                onChange={(e) => setSchoolDraft({ ...schoolDraft, kebele_am: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-sm font-black cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save School Settings</span>
            </button>
          </div>
        </form>
      </section>

      {/* 2. Excel (.xlsx / .csv) & Backup / Restore */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
        <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 space-y-4 min-w-0">
          <div className="flex items-center gap-2.5 border-b-2 border-[#000000] pb-2">
            <FileSpreadsheet className="w-5 h-5 text-[#060E22]" />
            <h3 className="text-lg font-black text-[#000000]">
              Excel (.xlsx / .csv) 7-Sheet Engine &amp; JSON Backup
            </h3>
          </div>
          <p className="text-xs font-bold text-[#4B5563]">
            Exports all 7 linked sheets (Student Register, Fee Structure, Monthly Payment Tracker with SUMIFS/MAX/IF formulas, Receipt Register, Outstanding Fees, Monthly Dashboard, Annual Financial Summary).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => exportWorkbookXlsx(db, school)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export 7-Sheet .XLSX</span>
            </button>
            <button
              type="button"
              onClick={() => exportCsvSheet(db, school, 'Student Register')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] rounded-lg text-xs font-black cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Students .CSV</span>
            </button>
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] rounded-lg text-xs font-black cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Import .XLSX / .CSV</span>
              <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleExcelImport} />
            </label>
            <button
              type="button"
              onClick={() => exportJsonBackup(db)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] rounded-lg text-xs font-black cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </button>
            <label className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#E5E7EB] border-2 border-[#000000] rounded-lg text-xs font-black cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Restore JSON Backup (Verifies Integrity Checksum)</span>
              <input type="file" accept=".json" className="hidden" onChange={handleJsonImport} />
            </label>
          </div>
        </section>

        {/* Security PIN Update */}
        <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 border-b-2 border-[#000000] pb-2">
            <KeyRound className="w-5 h-5 text-[#060E22]" />
            <h3 className="text-lg font-black text-[#000000]">Security PIN Protection</h3>
          </div>
          <p className="text-xs font-bold text-[#4B5563]">
            Health &amp; Special Needs and Monthly Fees modules require PIN verification. Stored as a salted SHA-256 digest.
          </p>
          <form onSubmit={handlePinUpdate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-black mb-1">New Security PIN (min 4 digits)</label>
                <input
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-black mb-1">Confirm PIN</label>
                <input
                  type="password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
            >
              Update Security PIN
            </button>
          </form>
        </section>
      </div>

      {/* 3. Local Snapshots & Restore Points */}
      <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#000000] pb-2">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#060E22]" />
            <h3 className="text-lg font-black text-[#000000]">
              Automatic &amp; Manual Local Snapshots ({snapshots.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onCreateManualSnapshot}
            className="px-4 py-2 min-h-[40px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
          >
            Create Snapshot Now
          </button>
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {snapshots.length === 0 ? (
            <p className="py-4 text-xs font-bold text-[#4B5563]">
              Automatic snapshots are captured as you edit records. Click &ldquo;Create Snapshot Now&rdquo; to save a restore point immediately.
            </p>
          ) : (
            snapshots.slice(0, 6).map((snap) => (
              <div key={snap.snapshot_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-[#000000]">
                    {snap.label} ({snap.kind.toUpperCase()})
                  </p>
                  <p className="text-xs font-mono-num text-[#4B5563]">
                    {new Date(snap.created_at).toLocaleString()} · {snap.record_counts.students} Students · {snap.record_counts.fees} Fee Lines · Checksum: {snap.checksum}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreSnapshot(snap)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] bg-[#FFFFFF] border-2 border-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs font-black cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. Google Apps Script Web App Sync + Copyable Code.gs */}
      <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b-2 border-[#000000] pb-2">
          <h3 className="text-base sm:text-lg font-black text-[#000000]">
            Google Apps Script Web App Sync (GET Pull / POST sync_all + LockService)
          </h3>
          <span className="text-xs font-mono-num text-[#4B5563]">
            Status: {db.sync_config.last_sync_status}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            placeholder="https://script.google.com/macros/s/.../exec"
            value={appsScriptUrl}
            onChange={(e) => setAppsScriptUrl(e.target.value)}
            className="flex-1 min-w-0 px-3 py-2.5 min-h-[44px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-sm font-bold"
          />
          <button
            type="button"
            onClick={handlePushSync}
            disabled={syncBusy}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer disabled:opacity-60"
          >
            <CloudUpload className="w-4 h-4" />
            <span>Push Sync All</span>
          </button>
          <button
            type="button"
            onClick={handlePullSync}
            disabled={syncBusy}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] rounded-lg text-xs font-black cursor-pointer disabled:opacity-60"
          >
            <CloudDownload className="w-4 h-4" />
            <span>GET Pull</span>
          </button>
        </div>

        <div className="bg-[#030712] text-[#FFFFFF] rounded-xl p-3 sm:p-4 space-y-2 border-2 border-[#000000] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-[#E5E7EB]">
              Copyable Google Apps Script (Code.gs)
            </span>
            <button
              type="button"
              onClick={copyAppsScript}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] text-[#000000] rounded-lg text-xs font-black cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copied Code.gs' : 'Copy Code.gs'}</span>
            </button>
          </div>
          <pre className="text-[11px] font-mono-num text-[#E5E7EB] overflow-x-auto max-w-full max-h-56 p-2 bg-[#060E22] rounded-lg">
            {GOOGLE_APPS_SCRIPT_CODE}
          </pre>
        </div>
      </section>

      {/* 5. Android Phone Installation (PWA) & Native .APK Packaging */}
      <section className="bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-3.5 sm:p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#000000] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="w-5 h-5 sm:w-6 sm:h-6 text-[#060E22] shrink-0" />
            <h3 className="text-base sm:text-lg font-black text-[#000000]">
              {dict.pwa.settingsSectionTitle}
            </h3>
          </div>
        </div>

        <p className="text-xs sm:text-sm font-bold text-[#000000]">
          {dict.pwa.settingsSubtitle}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleDownloadCapacitorConfig}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{dict.pwa.downloadCapConfig}</span>
          </button>
          <button
            type="button"
            onClick={copyApkCommands}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FFFFFF] border-2 border-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs font-black cursor-pointer"
          >
            {copiedApkCmd ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            <span>{copiedApkCmd ? dict.pwa.copiedApkCommands : dict.pwa.copyApkCommands}</span>
          </button>
        </div>

        <div className="bg-[#030712] text-[#FFFFFF] rounded-xl p-3 sm:p-4 space-y-2 border-2 border-[#000000] min-w-0">
          <span className="text-xs font-black text-[#E5E7EB]">
            Android Studio + Capacitor (.APK) Build Commands
          </span>
          <pre className="text-[11px] sm:text-xs font-mono-num text-[#E5E7EB] overflow-x-auto max-w-full p-2 bg-[#060E22] rounded-lg">
            {capacitorBuildCommands}
          </pre>
        </div>
      </section>
    </div>
  );
};
