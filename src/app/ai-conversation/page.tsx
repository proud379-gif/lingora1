"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquarePlus,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { speakText } from "@/lib/audio/tts";
import { GRAMMAR_LANGUAGES, type GrammarLanguageCode } from "@/lib/grammar/types";
import type { UserProfile } from "@/types/lingora";

interface ScenarioMeta {
  id: string;
  emoji: string;
  titleTh: string;
  titleEn: string;
  descTh: string;
  roleTitleTh: string;
}

interface ChatSession {
  id: string;
  language_code: string;
  cefr_level: string;
  scenario_id: string;
  title: string;
  created_at: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  analysis?: {
    naturalnessScore?: number;
    grammarStatus?: string;
    mistakes?: Array<{ issueTh: string; suggestion: string }>;
    improvedVersion?: string;
    coachingTipTh?: string;
    replyTarget?: string;
    replyReading?: string;
    replyMeaningTh?: string;
    recommendedExpressions?: Array<{ phrase: string; reading?: string; meaningTh: string }>;
  } | null;
}

export default function AiConversationPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [lockedMsg, setLockedMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const [scenarios, setScenarios] = useState<ScenarioMeta[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [quota, setQuota] = useState({ used: 0, limit: 200, remaining: 200 });

  const [langCode, setLangCode] = useState<GrammarLanguageCode>("en");
  const [cefrLevel, setCefrLevel] = useState("B1");
  const [scenarioId, setScenarioId] = useState("airport");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadWorkspace = useCallback(async (targetSessionId?: string | null) => {
    const meRes = await fetch("/api/auth/me", { cache: "no-store" });
    const meData = await meRes.json().catch(() => ({}));
    if (!meData.user) {
      window.location.replace("/login?next=/ai-conversation");
      return;
    }
    setUser(meData.user);

    const qs = targetSessionId ? `?sessionId=${encodeURIComponent(targetSessionId)}` : "";
    const res = await fetch(`/api/ai-conversation${qs}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (res.status === 403 && json.code === "SUBSCRIPTION_REQUIRED") {
      setLockedMsg(json.error || "ต้องใช้แพ็กเกจ AI Conversation (199 บาท/เดือน)");
      return;
    }
    setLockedMsg("");
    setScenarios(Array.isArray(json.scenarios) ? json.scenarios : []);
    setSessions(Array.isArray(json.sessions) ? json.sessions : []);
    setActiveSessionId(json.activeSessionId || null);
    setMessages(Array.isArray(json.messages) ? json.messages : []);
    if (json.quota) setQuota(json.quota);
  }, []);

  useEffect(() => {
    loadWorkspace().finally(() => setLoading(false));
  }, [loadWorkspace]);

  async function handleStartSession() {
    setCreating(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai-conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_session",
          languageCode: langCode,
          cefrLevel,
          scenarioId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "เปิดห้องสนทนาไม่สำเร็จ");
        return;
      }
      await loadWorkspace(json.session?.id);
    } finally {
      setCreating(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSessionId || !draft.trim() || sending) return;
    setSending(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/ai-conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          sessionId: activeSessionId,
          message: draft.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "ส่งข้อความไม่สำเร็จ");
        return;
      }
      setDraft("");
      await loadWorkspace(activeSessionId);
    } finally {
      setSending(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const activeLangMeta =
    GRAMMAR_LANGUAGES.find(
      (l) => l.code === (activeSession?.language_code || langCode)
    ) || GRAMMAR_LANGUAGES[0];

  return (
    <AppShell user={user}>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-secondary">
              AI CONVERSATION TUTOR · 199 THB TIER
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
              สนทนากับ AI สถานการณ์จำลองหลายภาษา
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              ฝึกคุยสถานการณ์จริง (สนามบิน, ร้านอาหาร, โรงเรียน, สัมภาษณ์งาน) พร้อมตรวจแก้ข้อผิดพลาดและแนะนำคำศัพท์
            </p>
          </div>

          {!lockedMsg && (
            <div className="rounded-2xl border border-brand-border bg-white px-4 py-2.5 min-w-[220px] space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-brand-text">โควตาเดือนนี้</span>
                <span className="font-mono text-brand-secondary">
                  เหลือ {quota.remaining}/{quota.limit}
                </span>
              </div>
              <Progress
                value={quota.limit > 0 ? Math.round((quota.remaining / quota.limit) * 100) : 0}
                className="h-1.5"
                indicatorClassName="bg-brand-secondary"
              />
            </div>
          )}
        </div>

        {lockedMsg ? (
          <div className="lingora-card p-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-secondarySoft text-brand-secondary">
              <Lock className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-brand-text">
              ปลดล็อก AI Conversation + สิทธิ์ทุกแพ็กเกจ
            </h2>
            <p className="text-sm text-brand-muted max-w-lg mx-auto">{lockedMsg}</p>
            <Link href="/pricing?plan=ai_conversation" className="lingora-btn-primary text-sm">
              สมัคร AI Conversation (199 บาท/เดือน)
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Left Panel: New Scenario & Sessions */}
            <div className="lg:col-span-4 space-y-5">
              <div className="lingora-card p-5 space-y-3.5">
                <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
                  <MessageSquarePlus className="h-4 w-4 text-brand-secondary" />
                  <span>เริ่มบทสนทนาใหม่</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-brand-muted mb-1">
                      ภาษา
                    </label>
                    <select
                      value={langCode}
                      onChange={(e) => setLangCode(e.target.value as GrammarLanguageCode)}
                      className="lingora-input py-2 text-xs"
                    >
                      {GRAMMAR_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.flag} {l.nativeName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-brand-muted mb-1">
                      ระดับ CEFR
                    </label>
                    <select
                      value={cefrLevel}
                      onChange={(e) => setCefrLevel(e.target.value)}
                      className="lingora-input py-2 text-xs"
                    >
                      {["A1", "A2", "B1", "B2", "C1", "C2"].map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-brand-muted">
                    เลือกสถานการณ์จำลอง
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {scenarios.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setScenarioId(sc.id)}
                        className={`rounded-xl border p-2.5 text-left text-xs transition ${
                          scenarioId === sc.id
                            ? "border-brand-secondary bg-brand-secondarySoft/70 font-bold text-brand-secondary"
                            : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                        }`}
                      >
                        <div className="text-base">{sc.emoji}</div>
                        <div className="mt-1 truncate text-[11px]">{sc.titleTh}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={creating}
                  onClick={() => void handleStartSession()}
                  className="lingora-btn-primary w-full py-2.5 text-xs"
                >
                  {creating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  <span>เปิดห้องสนทนาจำลอง</span>
                </button>
              </div>

              {sessions.length > 0 && (
                <div className="lingora-card p-4 space-y-2.5">
                  <div className="text-xs font-bold text-brand-muted">ห้องสนทนาล่าสุด</div>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {sessions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => void loadWorkspace(s.id)}
                        className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${
                          s.id === activeSessionId
                            ? "border-brand-primary bg-brand-primarySoft/60 font-bold text-brand-primary"
                            : "border-brand-border bg-white text-brand-text hover:bg-brand-bg"
                        }`}
                      >
                        <div className="truncate">{s.title}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Panel: Chat & Mistake Analysis */}
            <div className="lg:col-span-8 lingora-card flex flex-col min-h-[540px] overflow-hidden">
              {!activeSession ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <Bot className="h-12 w-12 text-brand-secondary" />
                  <h2 className="text-lg font-bold text-brand-text">
                    เลือกภาษาและสถานการณ์ทางซ้ายเพื่อเริ่มสนทนา!
                  </h2>
                  <p className="text-xs text-brand-muted max-w-md">
                    AI จะสวมบทบาทเป็นคู่สนทนา ตรวจแก้ไวยากรณ์ของคุณทุกประโยค และแนะนำสำนวนที่เจ้าของภาษาใช้จริง
                  </p>
                </div>
              ) : (
                <>
                  <div className="border-b border-brand-border px-5 py-3.5 flex items-center justify-between gap-3 bg-white">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-brand-text">
                        {activeSession.title}
                      </div>
                      <div className="text-[11px] text-brand-muted">
                        พิมพ์ตอบเป็นภาษา {activeLangMeta.nativeName} ได้เลย หรือกดแนะนำประโยคด้านล่าง
                      </div>
                    </div>
                    <Badge variant="violet" className="font-mono shrink-0">
                      {activeSession.cefr_level}
                    </Badge>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-brand-bg/35">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.role === "user" ? "items-end" : "items-start"
                        } space-y-2`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm space-y-1.5 shadow-xs ${
                            msg.role === "user"
                              ? "bg-brand-primary text-white"
                              : "bg-white border border-brand-border text-brand-text"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold leading-relaxed">{msg.content}</p>
                            {msg.role === "assistant" && (
                              <button
                                type="button"
                                onClick={() =>
                                  void speakText(msg.content, {
                                    lang: activeLangMeta.speechLocale,
                                    rate: 0.92,
                                  })
                                }
                                className="shrink-0 rounded-lg border border-brand-border bg-brand-bg p-1.5 text-brand-primary hover:bg-brand-primarySoft"
                                title="ฟังเสียง"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          {msg.role === "assistant" && msg.analysis?.replyReading && (
                            <div className="text-[11px] text-brand-primary font-medium">
                              คำอ่าน: {msg.analysis.replyReading}
                            </div>
                          )}
                          {msg.role === "assistant" && msg.analysis?.replyMeaningTh && (
                            <div className="text-xs text-brand-muted">
                              แปล: {msg.analysis.replyMeaningTh}
                            </div>
                          )}
                        </div>

                        {/* Mistake Analysis & Coaching under User Message */}
                        {msg.role === "user" && msg.analysis && (
                          <div className="max-w-[88%] rounded-2xl border border-brand-border bg-white p-3.5 text-xs space-y-1.5 shadow-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 font-bold text-brand-secondary">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>
                                  วิเคราะห์ประโยค · คะแนนความเป็นธรรมชาติ{" "}
                                  {msg.analysis.naturalnessScore}%
                                </span>
                              </span>
                              {msg.analysis.mistakes && msg.analysis.mistakes.length === 0 ? (
                                <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> ถูกต้องเป็นธรรมชาติ
                                </span>
                              ) : null}
                            </div>

                            {msg.analysis.mistakes?.map((m, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-amber-900"
                              >
                                • {m.issueTh} → <strong>{m.suggestion}</strong>
                              </div>
                            ))}

                            {msg.analysis.improvedVersion && (
                              <div className="text-brand-text">
                                <strong className="text-brand-primary">ประโยคที่แนะนำ: </strong>
                                {msg.analysis.improvedVersion}
                              </div>
                            )}
                            {msg.analysis.coachingTipTh && (
                              <div className="text-brand-muted">{msg.analysis.coachingTipTh}</div>
                            )}
                          </div>
                        )}

                        {/* Recommended Expressions under Assistant Message */}
                        {msg.role === "assistant" &&
                          msg.analysis?.recommendedExpressions &&
                          msg.analysis.recommendedExpressions.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 max-w-[90%]">
                              {msg.analysis.recommendedExpressions.map((exp, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setDraft(exp.phrase)}
                                  className="rounded-full border border-brand-border bg-white px-3 py-1 text-[11px] font-semibold text-brand-text hover:border-brand-secondary hover:text-brand-secondary transition"
                                  title={exp.meaningTh}
                                >
                                  💡 {exp.phrase} ({exp.meaningTh})
                                </button>
                              ))}
                            </div>
                          )}
                      </div>
                    ))}
                  </div>

                  {errorMsg && (
                    <div className="border-t border-rose-200 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <form
                    onSubmit={handleSend}
                    className="border-t border-brand-border bg-white p-3.5 flex items-center gap-2.5"
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`พิมพ์ตอบเป็น${activeLangMeta.nativeName} หรือคลิกคำแนะนำด้านบน...`}
                      className="lingora-input flex-1 text-sm"
                      disabled={sending || quota.remaining <= 0}
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim() || quota.remaining <= 0}
                      className="lingora-btn-primary px-4 py-2.5 text-xs shrink-0"
                    >
                      {sending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>ส่ง</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
