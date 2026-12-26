"use client";

import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import {
  INTERFACE_LOCALE_OPTIONS,
  useI18n,
  type InterfaceLocale,
} from "@/lib/i18n/translations";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current =
    INTERFACE_LOCALE_OPTIONS.find((o) => o.code === locale) ||
    INTERFACE_LOCALE_OPTIONS[1];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Interface language"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-xs font-semibold text-brand-text shadow-sm transition-colors hover:bg-brand-bg focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
      >
        <Globe className="h-3.5 w-3.5 text-brand-primary shrink-0" />
        <span>{compact ? current.short : current.label}</span>
        <ChevronDown className="h-3 w-3 text-brand-muted" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-44 rounded-xl border border-brand-border bg-white p-1.5 shadow-elevated z-50"
        >
          {INTERFACE_LOCALE_OPTIONS.map((opt) => {
            const active = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitem"
                onClick={() => {
                  setLocale(opt.code as InterfaceLocale);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? "bg-brand-primary/10 font-bold text-brand-primary"
                    : "text-brand-text hover:bg-brand-bg"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-brand-muted w-5">
                    {opt.short}
                  </span>
                  <span>{opt.label}</span>
                </div>
                {active && <Check className="h-3.5 w-3.5 text-brand-primary" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
