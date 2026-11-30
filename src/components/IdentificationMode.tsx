import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { HUM_CARDS, HUM_TOPICS, HumCard } from '../data/hum101';
import {
  buildHint,
  checkIdentificationAnswer,
  MeowMistake,
  playMeowSfx,
  shuffleArray,
} from '../lib/study';

interface IdentificationModeProps {
  initialTopicId?: string;
  soundEnabled: boolean;
  mistakes: Record<string, MeowMistake>;
  onRecordResult: (card: HumCard, isCorrect: boolean, userAnswer: string) => void;
}

interface SessionAnswer {
  card: HumCard;
  userAnswer: string;
  isCorrect: boolean;
  revealed: boolean;
}

export function IdentificationMode({
  initialTopicId = 'all',
  soundEnabled,
  mistakes,
  onRecordResult,
}: IdentificationModeProps) {
  const [topicId, setTopicId] = useState<string>(initialTopicId);
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(false);
  const [deck, setDeck] = useState<HumCard[]>(() =>
    shuffleArray(
      HUM_CARDS.filter((c) => (initialTopicId === 'all' ? true : c.topic === initialTopicId))
    )
  );
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [wasRevealed, setWasRevealed] = useState(false);
  const [streak, setStreak] = useState(0);
  const [results, setResults] = useState<SessionAnswer[]>([]);
  const [finished, setFinished] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const topicMap = useMemo(() => new Map(HUM_TOPICS.map((t) => [t.id, t])), []);
  const mistakeCount = Object.keys(mistakes).length;

  useEffect(() => {
    setTopicId(initialTopicId);
    const pool = HUM_CARDS.filter((c) =>
      initialTopicId === 'all' ? true : c.topic === initialTopicId
    );
    setDeck(shuffleArray(pool));
    setIndex(0);
    setInput('');
    setShowHint(false);
    setChecked(false);
    setWasCorrect(false);
    setWasRevealed(false);
    setStreak(0);
    setResults([]);
    setFinished(false);
  }, [initialTopicId]);

  const startNewSession = (nextTopic: string, onlyMistakes: boolean) => {
    let pool = HUM_CARDS.filter((c) => (nextTopic === 'all' ? true : c.topic === nextTopic));
    if (onlyMistakes) {
      const filtered = pool.filter((c) => Boolean(mistakes[c.id]));
      if (filtered.length > 0) pool = filtered;
    }
    setTopicId(nextTopic);
    setMistakesOnly(onlyMistakes);
    setDeck(shuffleArray(pool));
    setIndex(0);
    setInput('');
    setShowHint(false);
    setChecked(false);
    setWasCorrect(false);
    setWasRevealed(false);
    setStreak(0);
    setResults([]);
    setFinished(false);
  };

  const currentCard = deck[index] ?? null;

  useEffect(() => {
    if (!checked && !finished) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [index, checked, finished]);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || checked) return;
    const trimmed = input.trim();
    if (!trimmed) return;

    const correct = checkIdentificationAnswer(trimmed, currentCard);
    setChecked(true);
    setWasCorrect(correct);
    setWasRevealed(false);
    setStreak((s) => (correct ? s + 1 : 0));
    setResults((prev) => [
      ...prev,
      { card: currentCard, userAnswer: trimmed, isCorrect: correct, revealed: false },
    ]);
    onRecordResult(currentCard, correct, trimmed);
    playMeowSfx(soundEnabled, correct ? 'correct' : 'wrong');
  };

  const handleRevealAnswer = () => {
    if (!currentCard || checked) return;
    setChecked(true);
    setWasCorrect(false);
    setWasRevealed(true);
    setStreak(0);
    setResults((prev) => [
      ...prev,
      { card: currentCard, userAnswer: '(Revealed)', isCorrect: false, revealed: true },
    ]);
    onRecordResult(currentCard, false, '(Revealed)');
    playMeowSfx(soundEnabled, 'flip');
  };

  const handleNext = () => {
    if (index + 1 >= deck.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setInput('');
    setShowHint(false);
    setChecked(false);
    setWasCorrect(false);
    setWasRevealed(false);
  };

  const correctTotal = results.filter((r) => r.isCorrect).length;
  const pct = deck.length > 0 ? Math.round(((index + (checked ? 1 : 0)) / deck.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 rounded-3xl border border-pink-200/80 bg-white p-5 shadow-sm shadow-pink-100/60 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-rose-600 dark:border-cyan-400/25 dark:bg-cyan-500/15 dark:text-cyan-300">
            <Target className="h-3.5 w-3.5" />
            <span>Identification Mode</span>
          </span>
          <h2 className="mt-2 text-xl font-bold text-stone-800 dark:text-white sm:text-2xl">
            Type or Reveal the HUM-101 Term
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter identification topic"
            value={topicId}
            onChange={(e) => startNewSession(e.target.value, mistakesOnly)}
            className="rounded-xl border border-pink-200 bg-[#fff9fb] px-3 py-2 text-xs font-semibold text-stone-800 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:focus:border-cyan-400"
          >
            <option value="all">All Topics ({HUM_CARDS.length})</option>
            {HUM_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          {mistakeCount > 0 && (
            <button
              type="button"
              onClick={() => startNewSession(topicId, !mistakesOnly)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                mistakesOnly
                  ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'border-pink-200 bg-white text-stone-600 hover:bg-pink-50 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-amber-400/50'
              }`}
            >
              Missed Only ({mistakeCount})
            </button>
          )}
        </div>
      </div>

      {/* Session Active */}
      {!finished && currentCard && (
        <div className="space-y-4 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
          {/* Progress */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-stone-600 dark:text-slate-300">
              Item {index + 1} of {deck.length} · Score {correctTotal}/{results.length}
            </span>
            <div className="flex items-center gap-3">
              {streak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-0.5 font-bold text-rose-600 dark:bg-cyan-500/20 dark:text-cyan-300">
                  <Flame className="h-3.5 w-3.5" />
                  {streak} streak
                </span>
              )}
              <span className="font-semibold text-rose-500 dark:text-cyan-300">
                {topicMap.get(currentCard.topic)?.title}
              </span>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-pink-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all duration-300 dark:from-cyan-400 dark:to-teal-400"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Prompt */}
          <div className="rounded-2xl border border-pink-100 bg-[#fff8fb] p-5 dark:border-slate-700/70 dark:bg-[#081022]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-500 dark:text-cyan-300">
              Identify the Term or Concept
            </p>
            <p className="mt-2 text-lg font-medium leading-relaxed text-stone-800 dark:text-white">
              {currentCard.prompt}
            </p>
          </div>

          {!checked ? (
            <form onSubmit={handleCheck} className="space-y-3">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your identification answer..."
                className="w-full rounded-2xl border border-pink-200 bg-white px-4 py-3 text-base text-stone-800 placeholder-stone-400 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:placeholder-slate-400 dark:focus:border-cyan-400"
              />

              {showHint && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200">
                  Hint: {buildHint(currentCard, topicMap.get(currentCard.topic))}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50/70 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <HelpCircle className="h-4 w-4 text-amber-500 dark:text-amber-300" />
                    <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRevealAnswer}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Eye className="h-4 w-4 text-rose-500 dark:text-cyan-300" />
                    <span>Reveal Answer</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-400 to-pink-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950"
                >
                  <span>Check Answer</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-4 ${
                  wasCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-100'
                    : 'border-red-300 bg-red-50 text-red-900 dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-100'
                }`}
              >
                <div className="flex items-center gap-2 text-base font-bold">
                  {wasCorrect ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
                      <span>Correct! {currentCard.answer}</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-red-500 dark:text-red-400" />
                      <span>
                        {wasRevealed
                          ? `Answer: ${currentCard.answer}`
                          : `Not quite — Correct answer: ${currentCard.answer}`}
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-2 text-sm opacity-90">{currentCard.conceptNote}</p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                <span>{index + 1 >= deck.length ? 'Finish Session' : 'Next Question'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Session Complete */}
      {finished && (
        <div className="space-y-5 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-rose-500 dark:text-cyan-300">
                Identification Complete
              </span>
              <h3 className="mt-1 text-2xl font-bold text-stone-800 dark:text-white">
                {correctTotal} / {results.length} Correct (
                {results.length > 0 ? Math.round((correctTotal / results.length) * 100) : 0}%)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => startNewSession(topicId, mistakesOnly)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Practice Again</span>
            </button>
          </div>

          {results.some((r) => !r.isCorrect) && (
            <div className="space-y-2.5 border-t border-pink-100 pt-4 dark:border-slate-700/60">
              <h4 className="text-sm font-semibold text-red-600 dark:text-amber-300">
                Review Missed or Revealed Terms
              </h4>
              <ul className="space-y-2">
                {results
                  .filter((r) => !r.isCorrect)
                  .map((item, i) => (
                    <li
                      key={`${item.card.id}-${i}`}
                      className="rounded-2xl border border-pink-200/70 bg-[#fff9fb] p-3.5 text-sm dark:border-slate-700 dark:bg-[#081022]"
                    >
                      <p className="font-bold text-rose-600 dark:text-cyan-300">
                        {item.card.answer}
                      </p>
                      <p className="mt-1 text-xs text-stone-600 dark:text-slate-300">
                        {item.card.prompt}
                      </p>
                      <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                        {item.card.conceptNote}
                      </p>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
