"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Volume2, CheckCircle2, Sparkles } from "lucide-react";
import { BorderBeam } from "@/components/ui/magic";
import { Badge } from "@/components/ui/badge";
import { speakText as speakWithFallback } from "@/lib/audio/tts";
import { useI18n } from "@/lib/i18n/translations";

const SAMPLES = [
  {
    code: "ja",
    name: "Japanese",
    native: "日本語",
    level: "A2",
    locale: "ja-JP",
    phrase: "明日の予定を確認しましょう。",
    phonetic: "Ashita no yotei o kakunin shimashō.",
    meaning: "Let's confirm tomorrow's schedule.",
    grammarTag: "Polite Volitional (-ましょう)",
    accent: "bg-brand-pink",
  },
  {
    code: "fr",
    name: "French",
    native: "Français",
    level: "B1",
    locale: "fr-FR",
    phrase: "Je voudrais réserver une table pour deux personnes.",
    phonetic: "/ʒə vudʁɛ ʁezɛʁve yn tabl puʁ dø pɛʁsɔn/",
    meaning: "I would like to reserve a table for two people.",
    grammarTag: "Polite Conditional",
    accent: "bg-brand-primary",
  },
  {
    code: "zh",
    name: "Chinese",
    native: "中文",
    level: "A1",
    locale: "zh-CN",
    phrase: "请问，地铁站在哪里？",
    phonetic: "Qǐng wèn, dìtiě zhàn zài nǎlǐ?",
    meaning: "Excuse me, where is the subway station?",
    grammarTag: "Polite Inquiry + Location",
    accent: "bg-brand-amber",
  },
  {
    code: "ko",
    name: "Korean",
    native: "한국어",
    level: "A2",
    locale: "ko-KR",
    phrase: "이번 주 일정을 같이 확인해요.",
    phonetic: "Ibeon ju iljeongeul gachi hwaginhaeyo.",
    meaning: "Let's check this week's schedule together.",
    grammarTag: "Polite Present (-해요)",
    accent: "bg-brand-secondary",
  },
  {
    code: "es",
    name: "Spanish",
    native: "Español",
    level: "B1",
    locale: "es-ES",
    phrase: "Mañana tenemos una reunión importante.",
    phonetic: "/maˈɲana teˈnemos ˈuna reuˈnjon impoɾˈtante/",
    meaning: "Tomorrow we have an important meeting.",
    grammarTag: "Present Indicative + Agreement",
    accent: "bg-brand-mint",
  },
  {
    code: "de",
    name: "German",
    native: "Deutsch",
    level: "B2",
    locale: "de-DE",
    phrase: "Können wir den Termin auf Freitag verschieben?",
    phonetic: "/ˈkœnən viːɐ̯ deːn tɛʁˈmiːn aʊ̯f ˈfʁaɪ̯taːk fɛɐ̯ˈʃiːbn̩/",
    meaning: "Can we reschedule the appointment to Friday?",
    grammarTag: "V2 Modal Framing",
    accent: "bg-brand-primary",
  },
  {
    code: "en",
    name: "English",
    native: "English",
    level: "B2",
    locale: "en-US",
    phrase: "Could you clarify the next steps for our project?",
    phonetic: "/kʊd juː ˈklærɪfaɪ ðə nekst steps/",
    meaning: "Polite workplace clarification request.",
    grammarTag: "Modal Register",
    accent: "bg-brand-secondary",
  },
];

export function InteractivePreview() {
  const { t } = useI18n();
  const [selected, setSelected] = useState(SAMPLES[0]);
  const [speaking, setSpeaking] = useState(false);

  function playSample() {
    void speakWithFallback(selected.phrase, {
      lang: selected.locale,
      rate: 0.92,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }

  return (
    <div className="relative lingora-card overflow-hidden shadow-elevated">
      <BorderBeam size={200} duration={11} colorFrom="#4263EB" colorTo="#EC4899" />

      {/* Top Accent Segment Strip */}
      <div className="grid grid-cols-5 h-1">
        <div className="bg-brand-primary" />
        <div className="bg-brand-secondary" />
        <div className="bg-brand-mint" />
        <div className="bg-brand-amber" />
        <div className="bg-brand-pink" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border bg-brand-bg/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-brand-pink" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-text">
            {t("preview.samplerTitle")}
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {SAMPLES.map((item) => {
            const active = selected.code === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setSelected(item)}
                className={`relative rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active ? "text-white" : "text-brand-muted hover:text-brand-text bg-white border border-brand-border"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sampler-lang-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-brand-primary"
                  />
                )}
                <span className="relative z-10">{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 space-y-5 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Badge variant="violet" className="font-mono">
              CEFR {selected.level}
            </Badge>
            <span className="text-xs font-medium text-brand-muted">
              {selected.grammarTag}
            </span>
          </div>
          <span className="text-sm font-bold text-brand-text">
            {selected.native}
          </span>
        </div>

        <motion.div
          key={selected.code}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="rounded-2xl border border-brand-border bg-brand-bg/50 p-5 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="text-xl font-bold tracking-tight text-brand-text leading-snug">
              {selected.phrase}
            </p>
            <button
              type="button"
              onClick={playSample}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-brand-primary/25 bg-brand-primarySoft px-3.5 py-2 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white transition-colors"
              aria-label={`Listen to ${selected.name} phrase`}
            >
              <Volume2 className={`h-4 w-4 ${speaking ? "animate-pulse" : ""}`} />
              <span>{speaking ? t("preview.playing") : t("preview.listen")}</span>
            </button>
          </div>
          <p className="font-mono text-xs text-brand-secondary font-medium">{selected.phonetic}</p>
          <p className="pt-2.5 text-sm text-brand-text border-t border-brand-border/80">
            {selected.meaning}
          </p>
        </motion.div>

        <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
          <div className="rounded-xl border border-brand-border bg-brand-pinkSoft/45 p-3">
            <div className="text-brand-pink font-semibold text-[11px]">{t("preview.modalitiesLabel")}</div>
            <div className="mt-1 font-bold text-brand-text">{t("preview.modalitiesVal")}</div>
          </div>
          <div className="rounded-xl border border-brand-border bg-brand-amberSoft/55 p-3">
            <div className="text-[#B97A09] font-semibold text-[11px]">{t("preview.retentionLabel")}</div>
            <div className="mt-1 font-bold text-brand-text">{t("preview.retentionVal")}</div>
          </div>
          <div className="rounded-xl border border-brand-border bg-brand-mintSoft/55 p-3">
            <div className="text-brand-mint font-semibold text-[11px]">{t("preview.validationLabel")}</div>
            <div className="mt-1 flex items-center gap-1 font-bold text-brand-text">
              <CheckCircle2 className="h-3.5 w-3.5 text-brand-mint shrink-0" />
              <span>{t("preview.validationVal")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
