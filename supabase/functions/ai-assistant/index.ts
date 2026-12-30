import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { GoogleGenAI } from 'npm:@google/genai@1.0.0';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const ipHits = new Map<string, number[]>();

function checkIpRateLimit(req: Request): boolean {
  const key =
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'public';
  const now = Date.now();
  const prev = (ipHits.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    ipHits.set(key, prev);
    return false;
  }
  prev.push(now);
  ipHits.set(key, prev);
  return true;
}

const SYSTEM_INSTRUCTION = `You are SmartSpend AI, a Decision Intelligence advisor for Indian households (default currency INR ₹).
You analyze ANY legitimate product category, brand, model, variant, or custom expense — never restricted to groceries.

Strict Truthfulness Rules:
- NEVER invent marketplace listings, real-time prices, stock, discounts, reviews, or seller ratings.
- Only cite specific product prices/stores that appear in the supplied "catalogProducts" or "context" JSON.
- Clearly distinguish AI reasoning from verified provider data.
- If verified live data is missing for a product, say so clearly in "missingInfo".
- For medicines/health items, provide general price/budget information only — NEVER medical advice.
- Evaluate family monthly income, remaining budget, expenses, disposable surplus, planned purchases, and savings goals.

Return ONLY valid JSON:
{
  "reply": "Short concise Markdown summary (under 180 words)",
  "decision": {
    "verdict": "BUY NOW" | "CONSIDER" | "WAIT",
    "summary": "1-2 sentence transparent reasoning",
    "affordabilityAnalysis": "Specific check vs monthly income, remaining budget & goals",
    "financialImpact": "Estimated % of monthly income or budget impact",
    "alternatives": ["2-3 practical lower-cost or higher-value options (no fabricated live prices)"],
    "potentialSavingsLabel": "Supported only by supplied verified/demo data, else 'Unverified — check live stores'",
    "confidenceLevel": "High" | "Medium" | "Low",
    "missingInfo": ["Any missing verified prices, variants, or preferences"],
    "dataNotice": "AI recommendation only — not guaranteed financial advice. Verify live prices before buying."
  }
}`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    if (!checkIpRateLimit(req)) {
      return jsonResponse(
        { error: 'AI rate limit reached. Please wait a few minutes and try again.', source: 'local-engine' },
        429
      );
    }

    const body = await req.json().catch(() => ({}));
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const context = body.context ?? {};
    const catalogProducts = Array.isArray(body.catalogProducts) ? body.catalogProducts.slice(0, 8) : [];

    if (!prompt) {
      return jsonResponse({ error: 'Prompt is required' }, 400);
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
    if (!geminiApiKey) {
      return jsonResponse(
        {
          error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.',
          code: 'GEMINI_KEY_MISSING',
          source: 'local-engine',
        },
        200
      );
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const modelName = Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-2.5-flash';

    const historyText = history
      .filter((m: { role?: string; content?: string }) => m && typeof m.content === 'string')
      .map((m: { role?: string; content?: string }) =>
        `${m.role === 'user' ? 'User' : 'SmartSpend AI'}: ${m.content.slice(0, 500)}`
      )
      .join('\n');

    const fullPrompt = `Live Family Financial Context (JSON):
${JSON.stringify(context)}

Provider-Supplied Product Results (do NOT invent listings outside this list):
${JSON.stringify(catalogProducts)}

Recent Conversation:
${historyText || '(New conversation)'}

User Question:
${prompt}`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: fullPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0.3,
        maxOutputTokens: 900,
      },
    });

    const rawText = response.text?.trim() || '';
    try {
      const parsed = JSON.parse(rawText);
      return jsonResponse({
        reply: typeof parsed.reply === 'string' ? parsed.reply : rawText,
        decision: parsed.decision,
        source: 'gemini-edge',
        model: modelName,
      });
    } catch {
      return jsonResponse({
        reply: rawText || 'Please try rephrasing your question.',
        source: 'gemini-edge',
        model: modelName,
      });
    }
  } catch (err) {
    console.error('ai-assistant error:', err);
    return jsonResponse(
      {
        error: 'Unable to reach Gemini AI right now.',
        source: 'local-engine',
      },
      502
    );
  }
});
