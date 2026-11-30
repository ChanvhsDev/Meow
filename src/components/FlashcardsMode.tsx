import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Layers,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import { HUM_CARDS, HUM_TOPICS, HumCard } from '../data/hum101';
import { playMeowSfx, shuffleArray } from '../lib/study';

interface FlashcardsModeProps {
  initialTopicId?: string;
  soundEnabled: boolean;
  flashcardStatus: Record<string, 'known' | 'review'>;
  onSetStatus: (cardId: string, status: 'known' | 'review') => void;
}

export function FlashcardsMode({
  initialTopicId = 'all',
  soundEnabled,
  flashcardStatus,
  onSetStatus,
}: FlashcardsModeProps) {
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicId);
  const [orderIds, setOrderIds] = useState<string[]>(() => HUM_CARDS.map((c) => c.id));
  const [index, setIndex] = useState(0);

  // Strict state separation: `flipped` controls 3D rotation, `answerVisible` gates actual answer text,
  // and `isSwitching` handles smooth card-change reset without ever leaking the next card's answer.
  const [flipped, setFlipped] = useState(false);
  const [answerVisible, setAnswerVisible] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const navTimerRef = useRef<number | null>(null);
  const swapTimerRef = useRef<number | null>(null);
  const isTransitioningRef = useRef(false);

  const topicMap = useMemo(() => new Map(HUM_TOPICS.map((t) => [t.id, t])), []);
  const cardMap = useMemo(() => new Map(HUM_CARDS.map((c) => [c.id, c])), []);

  const clearTimers = useCallback(() => {
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    isTransitioningRef.current = false;
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    clearTimers();
    setTopicFilter(initialTopicId);
    setIndex(0);
    setFlipped(false);
    setAnswerVisible(false);
    setIsSwitching(false);
  }, [initialTopicId, clearTimers]);

  const activeDeck = useMemo<HumCard[]>(() => {
    const allowed = new Set(
      (topicFilter === 'all'
        ? HUM_CARDS
        : topicFilter === 'review-only'
        ? HUM_CARDS.filter((c) => flashcardStatus[c.id] === 'review')
        : HUM_CARDS.filter((c) => c.topic === topicFilter)
      ).map((c) => c.id)
    );
    const ordered = orderIds
      .filter((id) => allowed.has(id))
      .map((id) => cardMap.get(id))
      .filter((c): c is HumCard => Boolean(c));
    return ordered.length > 0 ? ordered : HUM_CARDS.filter((c) => allowed.has(c.id));
  }, [topicFilter, orderIds, flashcardStatus, cardMap]);

  const currentCard = activeDeck[Math.min(index, Math.max(0, activeDeck.length - 1))] ?? null;

  const go = useCallback(
    (delta: number) => {
      if (activeDeck.length === 0 || isTransitioningRef.current) return;
      isTransitioningRef.current = true;

      const wasFlipped = flipped;
      // Step 1: Immediately conceal the answer and reset rotation to the front side first.
      setAnswerVisible(false);
      setFlipped(false);

      const resetDelay = wasFlipped ? 260 : 40;
      navTimerRef.current = window.setTimeout(() => {
        setIsSwitching(true);
        swapTimerRef.current = window.setTimeout(() => {
          setIndex((prev) => (prev + delta + activeDeck.length) % activeDeck.length);
          setIsSwitching(false);
          isTransitioningRef.current = false;
        }, 160);
      }, resetDelay);
    },
    [activeDeck.length, flipped]
  );

  const toggleFlip = useCallback(() => {
    if (isTransitioningRef.current || isSwitching || !currentCard) return;
    playMeowSfx(soundEnabled, 'flip');
    setFlipped((prev) => {
      const next = !prev;
      setAnswerVisible(next);
      return next;
    });
  }, [soundEnabled, isSwitching, currentCard]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        toggleFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [go, toggleFlip]);

  const handleShuffle = () => {
    clearTimers();
    setAnswerVisible(false);
    setFlipped(false);
    setIsSwitching(true);
    window.setTimeout(() => {
      setOrderIds(shuffleArray(HUM_CARDS.map((c) => c.id)));
      setIndex(0);
      setIsSwitching(false);
    }, 150);
  };

  const reviewCount = HUM_CARDS.filter((c) => flashcardStatus[c.id] === 'review').length;
  const canShowAnswer = flipped && answerVisible && !isSwitching;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-pink-200/80 bg-white p-5 shadow-sm shadow-pink-100/60 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-rose-600 dark:border-cyan-400/25 dark:bg-cyan-500/15 dark:text-cyan-300">
            <Layers className="h-3.5 w-3.5" />
            <span>Flashcard Mode</span>
          </span>
          <h2 className="mt-2 text-xl font-bold text-stone-800 dark:text-white sm:text-2xl">
            Concept &amp; Recall Deck
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-300">
            Tap the card or press Space to reveal · Use ← / → to browse safely
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter flashcards by HUM 101 topic"
            value={topicFilter}
            onChange={(e) => {
              clearTimers();
              setAnswerVisible(false);
              setFlipped(false);
              setTopicFilter(e.target.value);
              setIndex(0);
              setIsSwitching(false);
            }}
            className="rounded-xl border border-pink-200 bg-[#fff9fb] px-3 py-2 text-xs font-semibold text-stone-800 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:focus:border-cyan-400"
          >
            <option value="all">All Topics ({HUM_CARDS.length})</option>
            {reviewCount > 0 && (
              <option value="review-only">Marked for Review ({reviewCount})</option>
            )}
            {HUM_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50/70 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Shuffle className="h-3.5 w-3.5 text-rose-500 dark:text-cyan-300" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* 3D Flip Card */}
      {currentCard ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-slate-300">
            <span>
              Card {index + 1} of {activeDeck.length}
            </span>
            <span className="text-rose-500 dark:text-cyan-300">
              {topicMap.get(currentCard.topic)?.title}
            </span>
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label={
              canShowAnswer
                ? 'Flashcard answer revealed. Click to flip back to question.'
                : 'Flashcard question side. Answer hidden. Click to flip and reveal answer.'
            }
            onClick={toggleFlip}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.code === 'Space') {
                e.preventDefault();
                toggleFlip();
              }
            }}
            className={`meow-perspective cursor-pointer select-none ${
              isSwitching ? 'is-switching' : ''
            }`}
          >
            <div
              className={`meow-card-inner min-h-[300px] w-full ${
                flipped ? 'is-flipped' : ''
              }`}
            >
              {/* Front (Question Side) */}
              <div
                aria-hidden={flipped}
                className={`meow-card-face meow-card-front absolute inset-0 flex flex-col justify-between rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white to-[#fff5f9] p-6 shadow-lg shadow-pink-100/70 dark:border-cyan-400/25 dark:from-[#0f1f3d] dark:to-[#091327] dark:shadow-2xl sm:p-8 ${
                  flipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:border-cyan-400/30 dark:bg-cyan-500/15 dark:text-cyan-300">
                    Concept Clue
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 dark:text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    Click to flip
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-lg font-semibold leading-relaxed text-stone-800 dark:text-white sm:text-xl">
                    {currentCard.prompt}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-stone-400 dark:text-slate-400">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Answer concealed — flip card to reveal</span>
                </div>
              </div>

              {/* Back (Answer Side — strictly concealed until flipped & unblocked) */}
              <div
                aria-hidden={!canShowAnswer}
                className={`meow-card-face meow-card-back absolute inset-0 flex flex-col justify-between rounded-3xl border border-rose-300 bg-gradient-to-br from-[#fff0f6] to-white p-6 shadow-lg shadow-pink-100/80 dark:border-teal-400/35 dark:from-[#0c233a] dark:to-[#081326] dark:shadow-2xl sm:p-8 ${
                  !flipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-rose-200 bg-rose-100/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:border-teal-400/30 dark:bg-teal-500/20 dark:text-teal-300">
                    Answer &amp; Concept
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 dark:text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    Flip back
                  </span>
                </div>

                <div className="my-auto space-y-3 py-4 text-center">
                  {canShowAnswer ? (
                    <>
                      <h3 className="text-2xl font-extrabold tracking-tight text-rose-600 dark:text-cyan-300 sm:text-3xl">
                        {currentCard.answer}
                      </h3>
                      <p className="mx-auto max-w-xl text-sm leading-relaxed text-stone-600 dark:text-slate-200">
                        {currentCard.conceptNote}
                      </p>
                    </>
                  ) : (
                    <div className="mx-auto flex max-w-xs flex-col items-center gap-2 select-none">
                      <div className="h-8 w-44 rounded-xl bg-pink-200/70 blur-sm dark:bg-slate-700/70" />
                      <div className="h-4 w-60 rounded-lg bg-pink-100/80 blur-sm dark:bg-slate-800/80" />
                    </div>
                  )}
                </div>

                <p className="text-center text-xs text-rose-500/80 dark:text-teal-300/80">
                  {topicMap.get(currentCard.topic)?.subtitle}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation + Self-Assessment */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-200/80 bg-white p-3.5 shadow-xs shadow-pink-100/40 dark:border-cyan-500/20 dark:bg-[#0e1a32]/85 dark:shadow-none">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => go(-1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <span>Next</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSetStatus(currentCard.id, 'review');
                  go(1);
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  flashcardStatus[currentCard.id] === 'review'
                    ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200'
                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20'
                }`}
              >
                Review Again
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetStatus(currentCard.id, 'known');
                  playMeowSfx(soundEnabled, 'correct');
                  go(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  flashcardStatus[currentCard.id] === 'known'
                    ? 'bg-emerald-500 text-white dark:text-slate-950'
                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Got It</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-pink-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-slate-700 dark:bg-[#0e1a32]/80 dark:text-slate-300">
          No flashcards in this filter yet.
        </div>
      )}
    </div>
  );
}
