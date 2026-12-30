import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Cpu,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { GlowingAiCore, GlowParticles } from '../components/ui/Motion3D';
import { MarkdownText } from '../components/ui/MarkdownText';
import { useAppData } from '../context/AppDataContext';
import { invokeAiAssistant, invokeUniversalSearch, parseNaturalQuery } from '../lib/api';
import { formatMoney } from '../lib/format';
import { buildSpendingSnapshot } from '../lib/intelligence';
import type { AiStructuredDecision } from '../types';

const QUICK_PROMPTS = [
  'Which laptop should I buy under ₹80,000?',
  'Can my family afford an iPhone 17 right now?',
  'Should I buy a new refrigerator now or wait?',
  'Where am I overspending this month?',
];

function DecisionCard({ d }: { d: AiStructuredDecision }) {
  const verdictStyle =
    d.verdict === 'BUY NOW'
      ? 'bg-[#FF7A00] text-white'
      : d.verdict === 'CONSIDER'
        ? 'bg-amber-500 text-white'
        : 'bg-rose-600 text-white';

  return (
    <div className="mt-3 space-y-2.5 rounded-xl border border-orange-200/75 bg-orange-50/55 p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${verdictStyle}`}>
          {d.verdict}
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 border border-orange-200/75">
          Confidence: {d.confidenceLevel}
        </span>
      </div>
      <p className="font-semibold text-[#1F1A17]">{d.summary}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg bg-white p-2.5 border border-orange-100">
          <p className="text-[10px] font-bold uppercase text-slate-400">Budget Affordability</p>
          <p className="mt-0.5 text-slate-700">{d.affordabilityAnalysis}</p>
        </div>
        <div className="rounded-lg bg-white p-2.5 border border-orange-100">
          <p className="text-[10px] font-bold uppercase text-slate-400">Financial Impact</p>
          <p className="mt-0.5 text-slate-700">{d.financialImpact}</p>
        </div>
      </div>
      {d.alternatives?.length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-500">Suggested Alternatives</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
            {d.alternatives.map((alt) => (
              <li key={alt}>{alt}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="rounded-lg bg-orange-50 px-2.5 py-1.5 font-medium text-orange-900">
        Potential savings: {d.potentialSavingsLabel}
      </p>
      {d.missingInfo?.length > 0 && (
        <div className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-800">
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
  const [lastSource, setLastSource] = useState<'gemini-edge' | 'local-engine' | null>(null);
  const [lastNotice, setLastNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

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
        avoidedPurchases
      ),
    [selectedMonth, budgets, expenses, shoppingItems, household.monthlyIncome, avoidedPurchases]
  );

  const threadMessages = useMemo(
    () => messages.filter((m) => m.conversationId === activeConvId),
    [messages, activeConvId]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, isThinking]);

  const sendPrompt = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || isThinking) return;
    setInput('');
    setIsThinking(true);

    let targetConv = activeConvId;
    if (!conversations.some((c) => c.id === targetConv)) {
      targetConv = await createConversation(prompt.slice(0, 40));
      setActiveConvId(targetConv);
    }

    await appendMessage({ conversationId: targetConv, role: 'user', content: prompt });

    try {
      // Retrieve actual indexed/live catalog records BEFORE calling Gemini AI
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
      `Decision Check · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    );
    setActiveConvId(newId);
    await appendMessage({
      conversationId: newId,
      role: 'assistant',
      source: 'local-engine',
      content: `New session ready with your **${snapshot.month}** income (**${formatMoney(snapshot.monthlyIncome, currency)}**) and remaining budget (**${formatMoney(snapshot.remainingSafeSpend, currency)}**). Ask about any product across all categories.`,
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
        <div className="ss-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Decision Context
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
              <ShieldCheck className="h-3 w-3" /> Private
            </span>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between rounded-lg bg-orange-50/55 px-3 py-2">
              <span className="text-slate-500">Monthly Income</span>
              <strong className="tabular-nums text-[#1F1A17]">
                {formatMoney(snapshot.monthlyIncome, currency)}
              </strong>
            </div>
            <div className="flex justify-between rounded-lg bg-orange-50/55 px-3 py-2">
              <span className="text-slate-500">Remaining Budget</span>
              <strong className="tabular-nums text-[#C2410C]">
                {formatMoney(snapshot.remainingSafeSpend, currency)}
              </strong>
            </div>
            <div className="flex justify-between rounded-lg bg-orange-50/55 px-3 py-2">
              <span className="text-slate-500">Planned List</span>
              <strong className="tabular-nums text-[#1F1A17]">
                {formatMoney(snapshot.pendingListCost, currency)}
              </strong>
            </div>
            <div className="flex justify-between rounded-lg bg-orange-50/55 px-3 py-2">
              <span className="text-slate-500">Goals Active</span>
              <strong className="tabular-nums text-[#1F1A17]">{savingsGoals.length}</strong>
            </div>
          </div>
        </div>

        <div className="ss-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Chats</p>
            <button
              type="button"
              onClick={() => void handleNewChat()}
              className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2 py-1 text-[11px] font-semibold text-[#C2410C]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" /> New
            </button>
          </div>
          <div className="space-y-1.5">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveConvId(conv.id)}
                className={`w-full truncate rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                  conv.id === activeConvId ? 'bg-[#1F1A17] text-white' : 'bg-orange-50/55 text-slate-700 hover:bg-orange-100/60'
                }`}
              >
                {conv.title}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="ss-card flex h-[calc(100vh-11.5rem)] min-h-[540px] flex-col overflow-hidden lg:col-span-8 xl:col-span-9">
        <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden bg-[#1C130C] px-5 py-4 text-white">
          <GlowParticles count={8} />
          <div className="relative flex items-center gap-3.5">
            <GlowingAiCore thinking={isThinking} size="sm" />
            <div>
              <h2 className="font-display text-sm font-extrabold text-white">
                SmartSpend <span className="text-[#FFB000]">AI Copilot</span>
              </h2>
              <p className="text-[11px] text-slate-300">
                Laptops, mobiles, appliances, fashion, health info & groceries
              </p>
            </div>
          </div>
          <span
            className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
              lastSource === 'gemini-edge'
                ? 'border-[#FF7A00]/40 bg-[#FF7A00]/20 text-[#86efac]'
                : 'border-[#FFB000]/35 bg-[#FFB000]/15 text-[#FFB000]'
            }`}
          >
            <Cpu className="h-3 w-3" />
            {lastSource === 'gemini-edge' ? 'Google Gemini Live' : 'Gemini-Ready · Local Fallback'}
          </span>
        </div>

        {lastNotice && (
          <div className="border-b border-amber-100 bg-amber-50/70 px-5 py-2 text-[11px] font-medium text-amber-900">
            {lastNotice}
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto bg-orange-50/55/50 p-4 sm:p-6">
          {threadMessages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white ${
                    isUser ? 'bg-[#1F1A17]' : 'bg-[#FF7A00]'
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[82%] ${
                    isUser
                      ? 'bg-gradient-to-br from-[#FF7A00] to-[#E85D04] text-sm font-medium text-white shadow-[0_10px_24px_-8px_rgba(255,122,0,0.5)]'
                      : 'border border-[#FF7A00]/15 bg-white/95 text-slate-800 backdrop-blur-sm'
                  }`}
                >
                  {isUser ? <p>{msg.content}</p> : <MarkdownText content={msg.content} />}
                  {!isUser && msg.decision && <DecisionCard d={msg.decision} />}
                </div>
              </div>
            );
          })}
          {isThinking && (
            <div className="flex items-center gap-3">
              <GlowingAiCore thinking size="sm" />
              <div className="flex items-center gap-1.5 rounded-2xl border border-[#FF7A00]/20 bg-white px-4 py-3 shadow-sm">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#FF7A00] [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#E85D04] [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#FFB000] [animation-delay:300ms]" />
                <span className="ml-2 text-xs font-medium text-slate-500">Analyzing budget & alternatives…</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-orange-100 bg-white p-4">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={isThinking}
                onClick={() => void sendPrompt(qp)}
                className="shrink-0 rounded-full border border-orange-200/75 bg-orange-50/55 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#FFB000] hover:bg-orange-50 hover:text-[#E85D04]"
              >
                {qp}
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="flex gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about any purchase: laptop under ₹80,000, phone upgrade, appliance timing…"
              className="flex-1 rounded-xl border border-orange-200/75 bg-orange-50/55 px-4 py-2.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
