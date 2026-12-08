import React from 'react';
import { HelpCircle } from 'lucide-react';
import { BRAND } from '../config/brand';

export default function StudentHeader({ onOpenHelp }) {
  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="bg-brand-800 text-white">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND.logo}
              alt={`${BRAND.university} seal`}
              className="w-11 h-11 rounded-full bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div className="text-lg font-extrabold tracking-tight">
                {BRAND.appName} <span className="text-gold-400">{BRAND.universityShort}</span>
              </div>
              <div className="text-[11px] sm:text-xs text-brand-100 truncate">{BRAND.university}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenHelp}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            <HelpCircle className="w-5 h-5" />
            <span>Help</span>
          </button>
        </div>
      </div>
      <div className="mmsu-rule" />
    </header>
  );
}
