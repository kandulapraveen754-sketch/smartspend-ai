import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Cpu,
  History,
  MessageSquarePlus,
  Mic,
  MicOff,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { type MascotMood, PhoneMascotScene } from '../components/showcase3d/PhoneMascotScene';
import { MarkdownText } from '../components/ui/MarkdownText';
import { useAppData } from '../context/AppDataContext';
import { invokeAiAssistant, invokeUniversalSearch, parseNaturalQuery } from '../lib/api';
import { formatMoney } from '../lib/format';
import { buildSpendingSnapshot } from '../lib/intelligence';
import type { AiStructuredDecision } from '../types';

const QUICK_PROMPTS = [
  'Which laptop should I buy under ₹80,000?',
  'Can my family afford an iPhone 17 right now?',
  'Best wireless headphones under ₹5,000?',
  'Should I buy a new tablet now or wait?',
];

const BEGINNER_STEPS = [
  {
    step: '01',
    title: 'Ask or Speak Your Product',
    desc: 'Type any item & budget below, or tap the mic button to talk naturally.',
    example: 'Which laptop should I buy under ₹80,000?',
    icon: Mic,
  },
  {
    step: '02',
    title: 'Smart Price & Spec Comparison',
    desc: 'I scan deals, specs, and your family budget before answering.',
    example: 'Best wireless headphones under ₹5,000?',
    icon: Scale,
  },
  {
    step: '03',
    title: 'Clear Buy or Wait Advice',
    desc: 'Get easy Buy Now, Consider, or Wait verdicts with safer alternatives.',
    example: 'Should I buy a new tablet now or wait?',
    icon: ShieldCheck,
  },
];

const MOOD_META: Record<MascotMood, { label: string; dot: string; ring: string }> = {
  idle: {
    label: 'Friendly Guide · Ready to help',
    dot: 'bg-[#FFB000]',
    ring: 'border-[#FFB000]/35 text-[#FFE0B5]',
  },
  guiding: {
    label: 'Pointing to your shopping steps →',
    dot: 'bg-[#FF7A00] animate-ping',
    ring: 'border-[#FF7A00]/55 text-[#FFE5C2]',
  },
  listening: {
    label: 'Listening to your voice…',
    dot: 'bg-[#FF7A00] animate-ping',
    ring: 'border-[#FF7A00]/60 text-orange-200',
  },
  thinking: {
    label: 'Checking deals & budget…',
    dot: 'bg-[#FFB000] animate-pulse',
    ring: 'border-[#FFB000]/50 text-amber-200',
  },
  responding: {
    label: 'Explaining your options',
    dot: 'bg-[#FF7A00] animate-pulse',
    ring: 'border-[#FF7A00]/50 text-orange-100',
  },
  celebrating: {
    label: 'Great deal spotted!',
    dot: 'bg-emerald-400 animate-bounce',
    ring: 'border-emerald-400/50 text-emerald-200',
  },
};

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function DecisionCardDark({ d }: { d: AiStructuredDecision }) {
  const verdictStyle =
    d.verdict === 'BUY NOW'
      ? 'bg-gradient-to-r from-[#FF7A00] to-[#FFB000] text-[#140B03]'
      : d.verdict === 'CONSIDER'
        ? 'bg-amber-500/85 text-[#140B03]'
        : 'bg-rose-600/85 text-white';

  return (
    <div className="mt-3 space-y-2.5 rounded-xl border border-[#FFB000]/25 bg-[#0A0807]/85 p-3.5 text-xs backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${verdictStyle}`}>
          {d.verdict}
        </span>
        <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
          Confidence: {d.confidenceLevel}
        </span>
      </div>
      <p className="font-semibold text-white">{d.summary}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFB000]">
            Budget Affordability
          </p>
          <p className="mt-0.5 text-slate-200">{d.affordabilityAnalysis}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-orange-300">
            Financial Impact
          </p>
          <p className="mt-0.5 text-slate-200">{d.financialImpact}</p>
        </div>
      </div>
      {d.alternatives?.length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Suggested Alternatives
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-200">
            {d.alternatives.map((alt) => (
              <li key={alt}>{alt}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="rounded-lg border border-[#FF7A00]/25 bg-[#FF7A00]/12 px-2.5 py-1.5 font-medium text-[#FFD7A6]">
        Potential savings: {d.potentialSavingsLabel}
      </p>
      {d.missingInfo?.length > 0 && (
        <div className="flex items-start gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-amber-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Missing / unverified: {d.missingInfo.join(' · ')}</span>
        </div>
      )}
      <p className="text-[10px] italic text-slate-400">{d.dataNotice}</p>
    </div>
  );
}

export function AssistantPage() {
  const {
    household,
    budgets,
    expenses,
    shoppingItems,
    avoidedPurchases,
    savingsGoals,
    selectedMonth,
    currency,
    conversations,
    messages,
    createConversation,
    appendMessage,
  } = useAppData();

  const [searchParams] = useSearchParams();
  const [activeConvId, setActiveConvId] = useState<string>(conversations[0]?.id ?? 'conv-welcome');
  const [input, setInput] = useState(searchParams.get('q') ?? '');
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [moodOverride, setMoodOverride] = useState<'guiding' | 'responding' | 'celebrating' | null>(
    'guiding',
  );
  const [showGuide, setShowGuide] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [lastSource, setLastSource] = useState<'gemini-edge' | 'local-engine' | null>(null);
  const [lastNotice, setLastNotice] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const moodTimerRef = useRef<number | null>(null);

  const voiceSupported = useMemo(() => getSpeechRecognitionConstructor() !== null, []);

  // Greet beginners by pointing toward the shopping instructions briefly on arrival
  useEffect(() => {
    moodTimerRef.current = window.setTimeout(() => {
      setMoodOverride(null);
      moodTimerRef.current = null;
    }, 6500);
    return () => {
      recognitionRef.current?.stop();
      if (moodTimerRef.current !== null) {
        window.clearTimeout(moodTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (conversations.length > 0 && !conversations.some((c) => c.id === activeConvId)) {
      setActiveConvId(conversations[0].id);
    }
  }, [conversations, activeConvId]);

  const snapshot = useMemo(
    () =>
      buildSpendingSnapshot(
        selectedMonth,
        budgets,
        expenses,
        shoppingItems,
        household.monthlyIncome,
        avoidedPurchases,
      ),
    [selectedMonth, budgets, expenses, shoppingItems, household.monthlyIncome, avoidedPurchases],
  );

  const threadMessages = useMemo(
    () => messages.filter((m) => m.conversationId === activeConvId),
    [messages, activeConvId],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, isThinking]);

  const mascotMood: MascotMood = isListening
    ? 'listening'
    : isThinking
      ? 'thinking'
      : moodOverride ?? 'idle';

  const triggerMoodPulse = (next: 'guiding' | 'responding' | 'celebrating', ms: number) => {
    if (moodTimerRef.current !== null) {
      window.clearTimeout(moodTimerRef.current);
    }
    setMoodOverride(next);
    moodTimerRef.current = window.setTimeout(() => {
      setMoodOverride(null);
      moodTimerRef.current = null;
    }, ms);
  };

  const toggleVoiceInput = () => {
    setVoiceError(null);
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const rec = new RecognitionCtor();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setVoiceError('Microphone access failed or no speech was detected.');
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceError('Unable to start microphone. Check browser permissions.');
      setIsListening(false);
    }
  };

  const sendPrompt = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || isThinking) return;
    setInput('');
    setVoiceError(null);
    setMoodOverride(null);
    setShowGuide(false);
    setIsThinking(true);

    let targetConv = activeConvId;
    if (!conversations.some((c) => c.id === targetConv)) {
      targetConv = await createConversation(prompt.slice(0, 40));
      setActiveConvId(targetConv);
    }

    await appendMessage({ conversationId: targetConv, role: 'user', content: prompt });

    try {
      const parsed = parseNaturalQuery(prompt);
      const searchRes = await invokeUniversalSearch({
        query: parsed.query,
        minPrice: parsed.minPrice,
        maxPrice: parsed.maxPrice,
        pageSize: 12,
        modePreference: 'auto',
      }).catch(() => null);

      const retrievedProducts =
        searchRes && searchRes.mode === 'live' ? searchRes.products : [];

      const result = await invokeAiAssistant({
        prompt,
        history: threadMessages.map((m) => ({ role: m.role, content: m.content })),
        snapshot,
        goals: savingsGoals,
        shoppingItems,
        catalogProducts: retrievedProducts,
        currency,
      });

      setLastSource(result.source);
      setLastNotice(result.notice ?? null);

      await appendMessage({
        conversationId: targetConv,
        role: 'assistant',
        content: result.reply,
        decision: result.decision,
        source: result.source,
        model: result.model,
      });

      const isDealCelebration =
        result.decision?.verdict === 'BUY NOW' ||
        /save|lowest|best deal|great deal|best price/i.test(result.reply);
      triggerMoodPulse(isDealCelebration ? 'celebrating' : 'responding', isDealCelebration ? 4600 : 3400);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleNewChat = async () => {
    const newId = await createConversation(
      `Shopping Help · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    );
    setActiveConvId(newId);
    setShowHistory(false);
    setShowGuide(true);
    await appendMessage({
      conversationId: newId,
      role: 'assistant',
      source: 'local-engine',
      content: `Welcome! I'm your **SmartSpend AI** buddy. Ready with your **${snapshot.month}** remaining safe spend (**${formatMoney(snapshot.remainingSafeSpend, currency)}**). Follow the 3 quick steps above or ask about any product!`,
    });
    triggerMoodPulse('guiding', 4200);
  };

  const moodMeta = MOOD_META[mascotMood];

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-[#040406] text-white lg:h-[100dvh] lg:flex-row">
      {/* Electric-orange & black ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 58% at 24% 48%, rgba(255,122,0,0.18) 0%, rgba(232,93,4,0.08) 44%, rgba(4,4,6,1) 82%)',
        }}
      />

      {/* LEFT SIDE: Cute Floating Animated Smartphone Mascot pointing right to instructions */}
      <section className="relative h-[40vh] min-h-[290px] w-full shrink-0 lg:h-full lg:w-[46%] xl:w-[48%]">
        <PhoneMascotScene mood={mascotMood} />

        {/* Friendly welcome caption + live mood status */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-col items-center gap-2 px-4 text-center lg:bottom-7">
          <div
            className={`inline-flex items-center gap-2 rounded-full border bg-[#0B0807]/78 px-4 py-1.5 text-[11px] font-bold tracking-wide backdrop-blur-xl ${moodMeta.ring}`}
          >
            <span className={`h-2 w-2 rounded-full ${moodMeta.dot}`} />
            <span>{moodMeta.label}</span>
          </div>
          <p className="hidden text-xs text-orange-100/70 sm:block">
            Tap any step on the right to start — or speak with the mic!
          </p>
        </div>
      </section>

      {/* RIGHT SIDE: ChatGPT-style Dark Glass Interface + Beginner Shopping Guide */}
      <section className="relative z-10 flex min-h-0 flex-1 flex-col p-3 pt-0 sm:p-5 lg:h-full lg:p-6 lg:pl-2">
        <div className="flex min-h-[520px] flex-1 flex-col overflow-hidden rounded-3xl border border-[#FF7A00]/20 bg-[#0B0908]/82 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.92),0_0_55px_-28px_rgba(255,122,0,0.4)] backdrop-blur-2xl lg:min-h-0">
          {/* Header */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7A00] via-[#E85D04] to-[#FFB000] shadow-[0_6px_20px_-4px_rgba(255,122,0,0.7)]">
                <Sparkles className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <h2 className="font-display text-sm font-extrabold tracking-tight text-white sm:text-base">
                  SmartSpend <span className="text-[#FFB000]">AI Assistant</span>
                </h2>
                <p className="text-[11px] text-slate-400">
                  Beginner-friendly shopping guide & advisor
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold sm:inline-flex ${
                  lastSource === 'gemini-edge'
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#FFB000]/30 bg-[#FFB000]/12 text-[#FFD7A6]'
                }`}
              >
                <Cpu className="h-3 w-3" />
                {lastSource === 'gemini-edge' ? 'Gemini Live' : 'Gemini-Ready'}
              </span>

              <button
                type="button"
                onClick={() => {
                  setShowGuide((g) => !g);
                  if (!showGuide) triggerMoodPulse('guiding', 3800);
                }}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  showGuide
                    ? 'border-[#FF7A00]/55 bg-[#FF7A00]/22 text-[#FFE5C2]'
                    : 'border-white/12 bg-white/5 text-slate-300 hover:border-[#FFB000]/45 hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Guide
              </button>

              {conversations.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowHistory((s) => !s)}
                  aria-label="Toggle chat history"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-300 transition hover:border-[#FFB000]/45 hover:text-white"
                >
                  <History className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleNewChat()}
                className="inline-flex items-center gap-1 rounded-xl border border-[#FFB000]/35 bg-[#FF7A00]/15 px-3 py-1.5 text-[11px] font-bold text-[#FFD7A6] transition hover:bg-[#FF7A00]/28"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                New
              </button>
            </div>

            {showHistory && (
              <div className="absolute right-5 top-16 z-30 w-64 space-y-1 rounded-2xl border border-[#FF7A00]/25 bg-[#0E0A07]/95 p-2 shadow-2xl backdrop-blur-xl">
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Recent Sessions
                </p>
                {conversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setShowHistory(false);
                    }}
                    className={`w-full truncate rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      conv.id === activeConvId
                        ? 'bg-gradient-to-r from-[#FF7A00] to-[#E85D04] text-white'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {conv.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {lastNotice && (
            <div className="border-b border-amber-400/20 bg-amber-500/10 px-5 py-2 text-[11px] font-medium text-amber-200">
              {lastNotice}
            </div>
          )}

          {/* Chat body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
            {/* Beginner Instructions Panel (where the cute smartphone mascot points!) */}
            {showGuide && (
              <div className="rounded-2xl border border-[#FF7A00]/30 bg-gradient-to-br from-[#FF7A00]/12 via-[#140D08]/80 to-[#0B0908]/90 p-4 shadow-[0_12px_36px_-18px_rgba(255,122,0,0.55)]">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-extrabold text-white">
                      Welcome! How to use SmartSpend AI
                    </p>
                    <p className="text-[11px] text-orange-100/75">
                      New here? Follow these 3 easy steps to shop smarter:
                    </p>
                  </div>
                  <span className="rounded-full border border-[#FFB000]/35 bg-[#FF7A00]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FFD7A6]">
                    3 Steps
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {BEGINNER_STEPS.map((item) => {
                    const StepIcon = item.icon;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => {
                          setInput(item.example);
                          triggerMoodPulse('guiding', 3000);
                        }}
                        className="group rounded-xl border border-white/10 bg-black/45 p-3 text-left transition hover:-translate-y-0.5 hover:border-[#FF7A00]/65 hover:bg-[#FF7A00]/12"
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF7A00]/20 text-[#FFB000] transition group-hover:bg-[#FF7A00] group-hover:text-white">
                            <StepIcon className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#FFB000]/80">
                            {item.step}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-white">{item.title}</p>
                        <p className="mt-1 text-[11px] leading-snug text-slate-300/85">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Messages */}
            {threadMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white ${
                      isUser
                        ? 'border border-white/15 bg-white/10'
                        : 'bg-gradient-to-br from-[#FF7A00] to-[#E85D04]'
                    }`}
                  >
                    {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                  </div>
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[84%] ${
                      isUser
                        ? 'bg-gradient-to-br from-[#FF7A00] via-[#E85D04] to-[#C2410C] text-sm font-medium text-white shadow-[0_10px_28px_-10px_rgba(255,122,0,0.65)]'
                        : 'border border-white/10 bg-white/[0.06] text-slate-100 backdrop-blur-md'
                    }`}
                  >
                    {isUser ? (
                      <p>{msg.content}</p>
                    ) : (
                      <MarkdownText content={msg.content} dark />
                    )}
                    {!isUser && msg.decision && <DecisionCardDark d={msg.decision} />}
                  </div>
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7A00] to-[#FFB000] text-white">
                  <Sparkles className="h-4 w-4 animate-spin" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl border border-[#FFB000]/25 bg-white/[0.06] px-4 py-3">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#FF7A00] [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#E85D04] [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#FFB000] [animation-delay:300ms]" />
                  <span className="ml-2 text-xs font-medium text-slate-300">
                    Analyzing specs, deals & budget…
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Suggested prompts + ChatGPT-style input & voice mic */}
          <div className="border-t border-white/10 bg-[#080604]/88 p-4 backdrop-blur-xl">
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={isThinking}
                  onClick={() => void sendPrompt(qp)}
                  className="shrink-0 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#FF7A00]/65 hover:bg-[#FF7A00]/20 hover:text-white disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>

            {voiceError && (
              <p className="mb-2 text-[11px] font-medium text-rose-300">{voiceError}</p>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={isThinking}
                title={
                  voiceSupported
                    ? isListening
                      ? 'Stop voice input'
                      : 'Speak your shopping question'
                    : 'Voice input unavailable in this browser'
                }
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                  isListening
                    ? 'border-[#FF7A00] bg-[#FF7A00]/30 text-white shadow-[0_0_24px_rgba(255,122,0,0.75)]'
                    : 'border-white/15 bg-white/[0.06] text-slate-200 hover:border-[#FFB000]/60 hover:text-white'
                } disabled:opacity-50`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isListening
                    ? 'Listening… speak your shopping question'
                    : 'Ask about any product, budget, or deal…'
                }
                className="h-11 flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm text-white placeholder:text-slate-400 focus:border-[#FF7A00]/75 focus:bg-white/[0.09] focus:outline-none"
              />

              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                aria-label="Send message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#FF7A00] via-[#E85D04] to-[#FFB000] text-white shadow-[0_8px_24px_-6px_rgba(255,122,0,0.75)] transition hover:brightness-110 disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
