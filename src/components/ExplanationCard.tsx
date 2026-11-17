import { useState } from 'react';
import { BadgeCheck, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { explainAvailability, type MockFailMode } from '@/lib/mockLlmAdapter';
import type { ExplanationInput } from '@/lib/explainTypes';

interface Props {
  input: ExplanationInput;
}

/**
 * Renders the AI-generated explanation, visually separated from the
 * deterministic booking status. The status card above remains the source of
 * truth; this panel only paraphrases it.
 */
export default function ExplanationCard({ input }: Props) {
  const [state, setState] = useState<'idle' | 'loading' | 'shown'>('idle');
  const [explanation, setExplanation] = useState('');
  const [usedFallback, setUsedFallback] = useState(false);
  const [failMode, setFailMode] = useState<MockFailMode>('none');

  async function load() {
    setState('loading');
    const outcome = await explainAvailability(input, { failMode });
    if (outcome.ok) {
      setExplanation(outcome.explanation);
      setUsedFallback(false);
    } else {
      setExplanation(outcome.error);
      setUsedFallback(true);
    }
    setState('shown');
  }

  return (
    <section
      className="mt-4 rounded-2xl bg-sky-50 p-5 shadow-sm ring-1 ring-sky-200 sm:p-6"
      aria-label="AI explanation"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-sky-800">
          <Sparkles className="h-4 w-4" />
          AI Explanation
          <span className="rounded-full bg-sky-200 px-2 py-0.5 text-xs font-medium text-sky-900">
            mock adapter
          </span>
        </div>
        <label className="flex items-center gap-2 text-xs text-sky-700">
          Simulate failure:
          <select
            value={failMode}
            onChange={(e) => setFailMode(e.target.value as MockFailMode)}
            className="rounded border border-sky-300 bg-white px-2 py-1 text-xs text-sky-900"
          >
            <option value="none">None</option>
            <option value="timeout">Timeout</option>
            <option value="invalidJson">Invalid JSON</option>
            <option value="empty">Empty output</option>
          </select>
        </label>
      </div>

      {state === 'idle' && (
        <button
          type="button"
          onClick={load}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700"
        >
          <Sparkles className="h-4 w-4" />
          Explain availability
        </button>
      )}

      {state === 'loading' && (
        <p className="mt-3 flex items-center gap-2 text-sm text-sky-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          Generating explanation...
        </p>
      )}

      {state === 'shown' && (
        <div className="mt-3">
          <p
            className={`text-sm leading-relaxed ${usedFallback ? 'text-amber-700' : 'text-sky-900'}`}
          >
            {usedFallback && <BadgeCheck className="mr-1 inline h-4 w-4" />}
            {explanation}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              AI-generated summary — not a booking confirmation. The status card above is
              authoritative.
            </p>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900"
            >
              <RefreshCw className="h-3 w-3" />
              Regenerate
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
