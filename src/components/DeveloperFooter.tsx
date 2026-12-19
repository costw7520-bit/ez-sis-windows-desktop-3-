import React from 'react';
import type { Language } from '../types/sis';
import { t } from '../data/i18n';

interface DeveloperFooterProps {
  lang: Language;
}

export const DeveloperFooter: React.FC<DeveloperFooterProps> = ({ lang }) => {
  const dict = t(lang);

  return (
    <footer className="no-print w-full bg-[#030712] text-[#FFFFFF] border-t-4 border-[#000000] mt-8 sm:mt-10 pb-20 md:pb-0">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-lg sm:text-xl font-black tracking-tight text-[#FFFFFF]">
              {dict.developer.center}
            </p>
            <p className="text-sm sm:text-base font-extrabold text-[#E5E7EB]">
              {dict.developer.author} <span className="text-[#9CA3AF] mx-2">·</span> {dict.developer.phone}{' '}
              <span className="text-[#9CA3AF] mx-2">·</span> {dict.developer.location}
            </p>
          </div>
          <div className="text-left md:text-right space-y-1">
            <p className="text-sm sm:text-base font-black text-[#FFFFFF]">
              EZ Student Information System
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#9CA3AF]">
              Offline-First IndexedDB · Ethiopian Curriculum · Excel &amp; Google Sheets Sync
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
