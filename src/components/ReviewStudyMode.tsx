import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Layers,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { HUM_CARDS, HUM_TOPICS, HumCard } from '../data/hum101';

interface ReviewStudyModeProps {
  masteredIds: string[];
  onToggleMastered: (cardId: string) => void;
  onStartMode: (mode: 'identification' | 'flashcards' | 'quiz', topicId: string) => void;
}

export function ReviewStudyMode({
  masteredIds,
  onToggleMastered,
  onStartMode,
}: ReviewStudyModeProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(HUM_TOPICS[0].id);
  const [query, setQuery] = useState('');

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const selectedTopic = useMemo(
    () => HUM_TOPICS.find((t) => t.id === selectedTopicId) ?? HUM_TOPICS[0],
    [selectedTopicId]
  );

  const visibleCards = useMemo<HumCard[]>(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return HUM_CARDS.filter(
        (c) =>
          c.term.toLowerCase().includes(q) ||
          c.answer.toLowerCase().includes(q) ||
          c.prompt.toLowerCase().includes(q) ||
          c.conceptNote.toLowerCase().includes(q)
      );
    }
    return HUM_CARDS.filter((c) => c.topic === selectedTopic.id);
  }, [query, selectedTopic.id]);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 rounded-3xl border border-pink-200/80 bg-white p-5 shadow-sm shadow-pink-100/60 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-rose-600 dark:border-cyan-400/25 dark:bg-cyan-500/15 dark:text-cyan-300">
            <BookOpen className="h-3.5 w-3.5" />
            <span>HUM 101 Final Coverage · {HUM_CARDS.length} Concepts</span>
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-800 dark:text-white">
            Review &amp; Study Guide
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-300">
            Explore topics cleanly, search key terms, and mark concepts as mastered.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-400 dark:text-cyan-300" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all 70 HUM-101 terms..."
            className="w-full rounded-2xl border border-pink-200 bg-[#fff9fb] py-2.5 pl-10 pr-4 text-sm text-stone-800 placeholder-stone-400 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:placeholder-slate-400 dark:focus:border-cyan-400"
          />
        </div>
      </div>

      {/* Topic Pills */}
      {!query.trim() && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {HUM_TOPICS.map((topic) => {
            const topicCards = HUM_CARDS.filter((c) => c.topic === topic.id);
            const doneCount = topicCards.filter((c) => masteredSet.has(c.id)).length;
            const active = topic.id === selectedTopic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopicId(topic.id)}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-rose-400 bg-gradient-to-br from-pink-50 to-rose-100/70 shadow-sm shadow-pink-100 dark:border-cyan-400/70 dark:from-cyan-500/20 dark:to-teal-500/15 dark:shadow-none'
                    : 'border-pink-200/70 bg-white hover:border-pink-300 dark:border-slate-700/70 dark:bg-[#0e1a32]/80 dark:hover:border-cyan-400/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-500 dark:text-cyan-300">
                    {topic.subtitle}
                  </span>
                  <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-slate-800 dark:text-slate-200">
                    {doneCount}/{topicCards.length}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-stone-800 dark:text-white">
                  {topic.title}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Topic Summary */}
      {!query.trim() && (
        <div className="rounded-3xl border border-pink-200/80 bg-white p-5 shadow-sm shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/85 dark:shadow-none">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h3 className="text-lg font-bold text-stone-800 dark:text-white">
                {selectedTopic.title}
              </h3>
              <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
                {selectedTopic.summary}
              </p>
              <p className="mt-2.5 rounded-xl border border-pink-200 bg-pink-50/75 px-3.5 py-2 text-xs text-rose-800 dark:border-cyan-400/20 dark:bg-cyan-500/10 dark:text-cyan-100">
                <strong className="text-rose-600 dark:text-cyan-300">Key Takeaway:</strong>{' '}
                {selectedTopic.keyTakeaway}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onStartMode('identification', selectedTopic.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                <Target className="h-3.5 w-3.5" />
                <span>Identify Topic</span>
              </button>
              <button
                type="button"
                onClick={() => onStartMode('flashcards', selectedTopic.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-pink-100 cursor-pointer dark:border-teal-400/30 dark:bg-teal-500/20 dark:text-teal-200 dark:hover:bg-teal-500/30"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Flashcards</span>
              </button>
              <button
                type="button"
                onClick={() => onStartMode('quiz', selectedTopic.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Quiz Topic</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Concept Cards List */}
      <div className="grid gap-3 md:grid-cols-2">
        {visibleCards.map((card) => {
          const mastered = masteredSet.has(card.id);
          return (
            <div
              key={card.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                mastered
                  ? 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-400/35 dark:bg-emerald-950/20'
                  : 'border-pink-200/70 bg-white shadow-xs shadow-pink-100/40 dark:border-slate-700/70 dark:bg-[#0e1a32]/80 dark:shadow-none'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-base font-bold text-rose-600 dark:text-cyan-300">
                    {card.answer}
                  </h4>
                  <button
                    type="button"
                    onClick={() => onToggleMastered(card.id)}
                    aria-pressed={mastered}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      mastered
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-pink-50 text-stone-600 hover:bg-pink-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{mastered ? 'Mastered' : 'Mark'}</span>
                  </button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                  {card.prompt}
                </p>
              </div>
              <p className="mt-3 border-t border-pink-100 pt-2.5 text-xs text-stone-500 dark:border-slate-700/60 dark:text-slate-400">
                <span className="font-semibold text-rose-500 dark:text-teal-300">Concept:</span>{' '}
                {card.conceptNote}
              </p>
            </div>
          );
        })}
      </div>

      {visibleCards.length === 0 && (
        <div className="rounded-2xl border border-pink-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-slate-700 dark:bg-[#0e1a32]/80 dark:text-slate-300">
          No HUM-101 items matched &ldquo;{query}&rdquo;.
        </div>
      )}
    </div>
  );
}
