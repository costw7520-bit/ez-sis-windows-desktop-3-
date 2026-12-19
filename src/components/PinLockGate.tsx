import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import type { Language } from '../types/sis';
import { t } from '../data/i18n';
import { hashPin } from '../utils/calculations';

interface PinLockGateProps {
  lang: Language;
  expectedPinHash: string;
  onUnlock: () => void;
  moduleTitle: string;
}

export const PinLockGate: React.FC<PinLockGateProps> = ({
  lang,
  expectedPinHash,
  onUnlock,
  moduleTitle,
}) => {
  const dict = t(lang);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setChecking(true);
    setError('');
    try {
      const candidateHash = await hashPin(pinInput);
      if (candidateHash === expectedPinHash) {
        onUnlock();
      } else {
        setError(dict.security.wrongPin);
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto my-8 bg-[#FFFFFF] border-2 border-[#000000] rounded-xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-[#060E22] text-[#FFFFFF] flex items-center justify-center shrink-0">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-black text-[#4B5563] uppercase tracking-wider">{moduleTitle}</p>
          <h2 className="text-xl sm:text-2xl font-black text-[#000000]">{dict.security.pinTitle}</h2>
        </div>
      </div>

      <p className="text-sm font-bold text-[#4B5563] mb-5">{dict.security.pinSubtitle}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="security-pin-input" className="block text-sm font-black text-[#000000] mb-1.5">
            Security PIN
          </label>
          <input
            id="security-pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder={dict.security.pinPlaceholder}
            className="w-full px-4 py-3 min-h-[48px] bg-[#F9FAFB] border-2 border-[#000000] rounded-lg text-lg font-black tracking-widest text-[#000000] focus:outline-none focus:bg-[#FFFFFF]"
          />
        </div>

        {error && (
          <div role="alert" className="p-3 bg-[#060E22] text-[#FFFFFF] border-2 border-[#000000] rounded-lg text-sm font-black">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={checking}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#000000] rounded-lg text-base font-black transition-colors cursor-pointer disabled:opacity-60"
        >
          <ShieldCheck className="w-5 h-5" />
          <span>{dict.security.unlock}</span>
        </button>

        <p className="text-xs font-extrabold text-[#4B5563] text-center pt-1">
          {dict.security.defaultHint}
        </p>
      </form>
    </div>
  );
};
