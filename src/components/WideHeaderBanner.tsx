import React from 'react';
import {
  Building2,
  CloudUpload,
  Download,
  Eye,
  FileDown,
  Globe,
  Printer,
  ShieldCheck,
  Users,
  GraduationCap,
  Wallet,
  HeartPulse,
  Settings,
  LayoutDashboard,
} from 'lucide-react';
import type { ActiveTab, Language, SchoolConfig } from '../types/sis';
import { t } from '../data/i18n';

interface WideHeaderBannerProps {
  lang: Language;
  onToggleLang: () => void;
  schools: SchoolConfig[];
  activeSchool: SchoolConfig;
  onSelectSchool: (schoolId: string) => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickPdf: () => void;
  onQuickPrintPreview: () => void;
  onQuickPrint: () => void;
  onBackupJson: () => void;
  onQuickSync: () => void;
  isSyncing: boolean;
  isUnlocked: boolean;
}

export const WideHeaderBanner: React.FC<WideHeaderBannerProps> = ({
  lang,
  onToggleLang,
  schools,
  activeSchool,
  onSelectSchool,
  activeTab,
  onSelectTab,
  onQuickPdf,
  onQuickPrintPreview,
  onQuickPrint,
  onBackupJson,
  onQuickSync,
  isSyncing,
  isUnlocked,
}) => {
  const dict = t(lang);

  const navItems: {
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    locked?: boolean;
  }[] = [
    {
      id: 'dashboard',
      label: dict.nav.dashboard,
      mobileLabel: lang === 'am' ? 'ዋና' : 'Home',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'students',
      label: dict.nav.students,
      mobileLabel: lang === 'am' ? 'ተማሪ' : 'Students',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'academics',
      label: dict.nav.academics,
      mobileLabel: lang === 'am' ? 'ውጤት' : 'Scores',
      icon: <GraduationCap className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'finance',
      label: dict.nav.finance,
      mobileLabel: lang === 'am' ? 'ክፍያ' : 'Fees',
      icon: <Wallet className="w-4 h-4 shrink-0" />,
      locked: !isUnlocked,
    },
    {
      id: 'health',
      label: dict.nav.health,
      mobileLabel: lang === 'am' ? 'ጤና' : 'Health',
      icon: <HeartPulse className="w-4 h-4 shrink-0" />,
      locked: !isUnlocked,
    },
    {
      id: 'settings',
      label: dict.nav.settings,
      mobileLabel: lang === 'am' ? 'ቅንብር' : 'Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <header className="no-print w-full bg-[#060E22] text-[#FFFFFF] border-b-4 border-[#000000]">
      {/* Top Utility & System Strip */}
      <div className="bg-[#030712] border-b border-[#4B5563]/40 px-3 sm:px-6 lg:px-8 py-2">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="text-xs sm:text-base font-black tracking-tight text-[#FFFFFF] truncate">
              {dict.appName}
            </span>
            <span className="hidden sm:inline text-[#9CA3AF] font-black" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-xs font-extrabold text-[#E5E7EB] whitespace-nowrap">
              {activeSchool.academic_year}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            {/* School Switcher */}
            <label htmlFor="school-switcher" className="sr-only">
              {dict.switchSchool}
            </label>
            <div className="flex-1 sm:flex-initial min-w-0 flex items-center bg-[#060E22] border-2 border-[#9CA3AF] rounded-lg px-2 sm:px-2.5 min-h-[38px] sm:min-h-[40px]">
              <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFFFFF] mr-1.5 shrink-0" />
              <select
                id="school-switcher"
                aria-label={dict.switchSchool}
                value={activeSchool.school_id}
                onChange={(e) => onSelectSchool(e.target.value)}
                className="w-full sm:w-auto truncate bg-[#060E22] text-[#FFFFFF] text-xs sm:text-sm font-black py-1 pr-1 focus:outline-none cursor-pointer"
              >
                {schools.map((sch) => (
                  <option key={sch.school_id} value={sch.school_id} className="bg-[#060E22] text-[#FFFFFF] font-bold">
                    {lang === 'am' ? sch.name_am : sch.name_en}
                  </option>
                ))}
              </select>
            </div>

            {/* Instant Amharic / English Toggle */}
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 min-h-[38px] sm:min-h-[40px] bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] border-2 border-[#FFFFFF] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{dict.langToggle}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Wide Header Banner with School Logo & Extra-Bold Typography */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-6">
          {/* Logo + School Branding */}
          <div className="flex flex-row items-center gap-3 sm:gap-5 min-w-0">
            <div className="w-16 h-16 sm:w-28 sm:h-28 lg:w-32 lg:h-32 rounded-full bg-[#FFFFFF] border-2 sm:border-4 border-[#FFFFFF] shadow-xl overflow-hidden shrink-0 flex items-center justify-center">
              {activeSchool.logo ? (
                <img
                  src={activeSchool.logo}
                  alt={`${activeSchool.name_en} Logo`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Building2 className="w-8 h-8 sm:w-14 sm:h-14 text-[#060E22]" />
              )}
            </div>

            <div className="min-w-0 space-y-0.5 sm:space-y-1.5 flex-1">
              <h1 className="text-lg sm:text-3xl lg:text-4xl font-black tracking-tight text-[#FFFFFF] leading-tight truncate">
                {activeSchool.name_en}
              </h1>
              <p className="text-sm sm:text-xl font-black text-[#E5E7EB] leading-snug truncate">
                {activeSchool.name_am}
              </p>
              <p className="hidden sm:block text-xs sm:text-sm font-extrabold text-[#9CA3AF]">
                {lang === 'am' ? activeSchool.motto_am : activeSchool.motto_en}
              </p>

              {/* Location Grid */}
              <div className="pt-0.5 sm:pt-1.5 grid grid-cols-2 gap-x-3 sm:gap-x-6 gap-y-0.5 sm:gap-y-1 text-[11px] sm:text-sm font-extrabold text-[#FFFFFF]">
                <span className="truncate">
                  {dict.banner.region}: <strong className="text-[#E5E7EB]">{lang === 'am' ? activeSchool.region_am : activeSchool.region_en}</strong>
                </span>
                <span className="truncate">
                  {dict.banner.zone}: <strong className="text-[#E5E7EB]">{lang === 'am' ? activeSchool.zone_am : activeSchool.zone_en}</strong>
                </span>
                <span className="truncate">
                  {dict.banner.city}: <strong className="text-[#E5E7EB]">{lang === 'am' ? activeSchool.city_am : activeSchool.city_en}</strong>
                </span>
                <span className="truncate">
                  {dict.banner.kebele}: <strong className="text-[#E5E7EB]">{lang === 'am' ? activeSchool.kebele_am : activeSchool.kebele_en}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Controls Cluster — compact scrollable row on phones, wrapped buttons on desktop */}
          <div className="flex items-center gap-2 sm:flex-wrap overflow-x-auto pb-0.5 sm:pb-0 shrink-0">
            <button
              type="button"
              onClick={onQuickPdf}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{dict.banner.downloadPdf}</span>
            </button>
            <button
              type="button"
              onClick={onQuickPrintPreview}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] bg-[#030712] text-[#FFFFFF] hover:bg-[#4B5563] border-2 border-[#9CA3AF] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{dict.banner.printPreview}</span>
            </button>
            <button
              type="button"
              onClick={onQuickPrint}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] bg-[#030712] text-[#FFFFFF] hover:bg-[#4B5563] border-2 border-[#9CA3AF] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{dict.banner.print}</span>
            </button>
            <button
              type="button"
              onClick={onBackupJson}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] bg-[#030712] text-[#FFFFFF] hover:bg-[#4B5563] border-2 border-[#9CA3AF] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{dict.banner.backup}</span>
            </button>
            <button
              type="button"
              onClick={onQuickSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] bg-[#030712] text-[#FFFFFF] hover:bg-[#4B5563] border-2 border-[#FFFFFF] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{isSyncing ? '...' : dict.banner.syncSheets}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop / Tablet Primary Module Navigation Bar */}
      <nav aria-label="Main Navigation" className="hidden md:block bg-[#FFFFFF] text-[#000000] border-t-2 border-[#000000]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto py-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-black whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#060E22] text-[#FFFFFF]'
                    : 'bg-transparent text-[#000000] hover:bg-[#E5E7EB]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.locked && (
                  <ShieldCheck className={`w-3.5 h-3.5 ${isActive ? 'text-[#E5E7EB]' : 'text-[#4B5563]'}`} />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF] text-[#000000] border-t-2 border-[#000000] pb-safe shadow-2xl"
      >
        <div className="grid grid-cols-6 items-stretch">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 min-h-[56px] text-[10px] font-black transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#060E22] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB]'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.locked && (
                    <ShieldCheck
                      className={`w-2.5 h-2.5 absolute -top-1 -right-2 ${
                        isActive ? 'text-[#E5E7EB]' : 'text-[#4B5563]'
                      }`}
                    />
                  )}
                </div>
                <span className="truncate max-w-full leading-tight">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
