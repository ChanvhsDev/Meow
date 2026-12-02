import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { HUM_CARDS, HUM_TOPICS, HumCard } from '../data/hum101';
import {
  buildQuizQuestions,
  checkIdentificationAnswer,
  MeowMistake,
  MeowQuizQuestion,
  playMeowSfx,
} from '../lib/study';

interface QuizModeProps {
  initialTopicId?: string;
  soundEnabled: boolean;
  mistakes: Record<string, MeowMistake>;
  onRecordResult: (card: HumCard, isCorrect: boolean, userAnswer: string) => void;
}

interface QuizAnswerRecord {
  question: MeowQuizQuestion;
  userAnswer: string;
  isCorrect: boolean;
}

export function QuizMode({
  initialTopicId = 'all',
  soundEnabled,
  mistakes,
  onRecordResult,
}: QuizModeProps) {
  const [topicId, setTopicId] = useState<string>(initialTopicId);
  const [count, setCount] = useState<number>(15);
  const [questionStyle, setQuestionStyle] = useState<'mc' | 'mixed'>('mc');
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(false);

  const [questions, setQuestions] = useState<MeowQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(false);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');

  const idInputRef = useRef<HTMLInputElement | null>(null);
  const topicMap = useMemo(() => new Map(HUM_TOPICS.map((t) => [t.id, t])), []);
  const mistakeCount = Object.keys(mistakes).length;

  useEffect(() => {
    setTopicId(initialTopicId);
  }, [initialTopicId]);

  const startQuiz = (opts?: {
    topic?: string;
    qCount?: number;
    onlyMistakes?: boolean;
    style?: 'mc' | 'mixed';
  }) => {
    const t = opts?.topic ?? topicId;
    const c = opts?.qCount ?? count;
    const m = opts?.onlyMistakes ?? mistakesOnly;
    const s = opts?.style ?? questionStyle;
    const qs = buildQuizQuestions({
      topicId: t,
      count: c,
      mistakesOnly: m,
      mistakes,
      questionStyle: s,
    });
    if (qs.length === 0) return;
    setQuestions(qs);
    setCurrentIdx(0);
    setSelectedOption('');
    setTypedInput('');
    setShowHint(false);
    setSubmitted(false);
    setLastCorrect(false);
    setAnswers([]);
    setPhase('active');
  };

  const currentQ = questions[currentIdx] ?? null;

  useEffect(() => {
    if (phase === 'active' && currentQ?.format === 'id' && !submitted) {
      const t = window.setTimeout(() => idInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [phase, currentIdx, currentQ?.format, submitted]);

  useEffect(() => {
    if (phase !== 'active' || !currentQ || currentQ.format === 'id') return;
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (!submitted) {
        const keyMap: Record<string, number> = {
          a: 0,
          A: 0,
          '1': 0,
          b: 1,
          B: 1,
          '2': 1,
          c: 2,
          C: 2,
          '3': 2,
        };
        if (ev.key in keyMap) {
          const opt = currentQ.options[keyMap[ev.key]];
          if (opt) {
            ev.preventDefault();
            setSelectedOption(opt);
          }
        } else if (ev.key === 'Enter' && selectedOption) {
          ev.preventDefault();
          handleSubmit();
        }
      } else if (ev.key === 'Enter' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentQ || submitted) return;

    const userAnswer = currentQ.format === 'id' ? typedInput.trim() : selectedOption;
    if (!userAnswer) return;

    const isCorrect =
      currentQ.format === 'id'
        ? checkIdentificationAnswer(userAnswer, currentQ.card)
        : userAnswer === currentQ.card.answer;

    setSubmitted(true);
    setLastCorrect(isCorrect);
    setAnswers((prev) => [...prev, { question: currentQ, userAnswer, isCorrect }]);
    onRecordResult(currentQ.card, isCorrect, userAnswer);
    playMeowSfx(soundEnabled, isCorrect ? 'correct' : 'wrong');
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setPhase('results');
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelectedOption('');
    setTypedInput('');
    setShowHint(false);
    setSubmitted(false);
    setLastCorrect(false);
  };

  const correctCount = answers.filter((a) => a.isCorrect).length;
  const missedRecords = answers.filter((a) => !a.isCorrect);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {phase === 'setup' && (
        <div className="space-y-6 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-rose-600 dark:border-cyan-400/25 dark:bg-cyan-500/15 dark:text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>HUM-101 Quiz Mode</span>
            </span>
            <h2 className="mt-2 text-2xl font-bold text-stone-800 dark:text-white">
              Configure Your Quiz
            </h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-slate-300">
              Practice A / B / C Multiple Choice or Mixed format across all 70 HUM-101 items.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Quiz Format
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setQuestionStyle('mc')}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  questionStyle === 'mc'
                    ? 'border-rose-400 bg-pink-50 text-stone-800 ring-2 ring-rose-300/50 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-white dark:ring-cyan-400/35'
                    : 'border-pink-200/70 bg-[#fff9fb] text-stone-600 hover:border-pink-300 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-cyan-400/50'
                }`}
              >
                <p className="text-sm font-bold text-rose-600 dark:text-cyan-300">
                  Multiple Choice (A · B · C)
                </p>
                <p className="mt-1 text-xs opacity-85">
                  Classic 3-choice A, B, C questions covering every HUM-101 term and concept.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setQuestionStyle('mixed')}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  questionStyle === 'mixed'
                    ? 'border-rose-400 bg-pink-50 text-stone-800 ring-2 ring-rose-300/50 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-white dark:ring-cyan-400/35'
                    : 'border-pink-200/70 bg-[#fff9fb] text-stone-600 hover:border-pink-300 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-cyan-400/50'
                }`}
              >
                <p className="text-sm font-bold text-stone-800 dark:text-white">
                  Mixed (A/B/C + ID + Concept Clue)
                </p>
                <p className="mt-1 text-xs opacity-85">
                  Alternates between A/B/C Multiple Choice, typed Identification, and Concept Clues.
                </p>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="meow-quiz-topic"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400"
              >
                Topic
              </label>
              <select
                id="meow-quiz-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-pink-200 bg-[#fff9fb] px-3.5 py-2.5 text-sm text-stone-800 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:focus:border-cyan-400"
              >
                <option value="all">All Topics ({HUM_CARDS.length} items)</option>
                {HUM_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="meow-quiz-count"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400"
              >
                Questions
              </label>
              <select
                id="meow-quiz-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-pink-200 bg-[#fff9fb] px-3.5 py-2.5 text-sm text-stone-800 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:focus:border-cyan-400"
              >
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
                <option value={30}>30 Questions</option>
                <option value={70}>Full Coverage (70 Questions)</option>
              </select>
            </div>
          </div>

          {mistakeCount > 0 && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-200">
              <input
                type="checkbox"
                checked={mistakesOnly}
                onChange={(e) => setMistakesOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-rose-500 dark:accent-cyan-400"
              />
              <span>Focus on missed questions ({mistakeCount} available)</span>
            </label>
          )}

          <button
            type="button"
            onClick={() => startQuiz()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-400 to-pink-500 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-105 cursor-pointer dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950"
          >
            <Play className="h-4 w-4" />
            <span>Start Quiz</span>
          </button>
        </div>
      )}

      {phase === 'active' && currentQ && (
        <div className="space-y-4 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-stone-600 dark:text-slate-300">
              Question {currentIdx + 1} of {questions.length} · Score {correctCount}/{answers.length}
            </span>
            <span className="rounded-full bg-pink-100 px-3 py-0.5 font-semibold text-rose-700 dark:bg-cyan-500/15 dark:text-cyan-300">
              {currentQ.format === 'mc'
                ? 'Multiple Choice'
                : currentQ.format === 'id'
                ? 'Identification'
                : 'Concept Match'}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-pink-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all duration-300 dark:from-cyan-400 dark:to-teal-400"
              style={{
                width: `${Math.round(((currentIdx + (submitted ? 1 : 0)) / questions.length) * 100)}%`,
              }}
            />
          </div>

          <div className="rounded-2xl border border-pink-100 bg-[#fff8fb] p-5 dark:border-slate-700/70 dark:bg-[#081022]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-500 dark:text-cyan-300">
              {topicMap.get(currentQ.card.topic)?.title}
            </p>
            <p className="mt-2 text-lg font-medium leading-relaxed text-stone-800 dark:text-white">
              {currentQ.promptText}
            </p>
          </div>

          {currentQ.format === 'id' ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                ref={idInputRef}
                type="text"
                disabled={submitted}
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type your identification answer..."
                className="w-full rounded-2xl border border-pink-200 bg-white px-4 py-3 text-base text-stone-800 placeholder-stone-400 focus:border-rose-400 focus:outline-none disabled:opacity-70 dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:placeholder-slate-400 dark:focus:border-cyan-400"
              />
              {!submitted && showHint && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200">
                  Hint: {currentQ.hint}
                </p>
              )}
              {!submitted && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50/70 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <HelpCircle className="h-4 w-4 text-amber-500 dark:text-amber-300" />
                    <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={!typedInput.trim()}
                    className="rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                  >
                    Submit Answer
                  </button>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-2.5">
              {currentQ.options.map((opt, idx) => {
                const letter = ['A', 'B', 'C'][idx] ?? String.fromCharCode(65 + idx);
                const isSelected = selectedOption === opt;
                const isAnswer = opt === currentQ.card.answer;
                let style =
                  'border-pink-200/80 bg-[#fff9fb] text-stone-800 hover:border-rose-400 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-200 dark:hover:border-cyan-400/60';
                let badgeStyle =
                  'bg-pink-100 text-rose-700 dark:bg-cyan-500/20 dark:text-cyan-300';
                if (submitted) {
                  if (isAnswer) {
                    style =
                      'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100';
                    badgeStyle =
                      'bg-emerald-500 text-white dark:bg-emerald-400 dark:text-slate-950';
                  } else if (isSelected && !isAnswer) {
                    style =
                      'border-red-400 bg-red-50 text-red-900 dark:bg-red-500/20 dark:text-red-100';
                    badgeStyle =
                      'bg-red-500 text-white dark:bg-red-400 dark:text-slate-950';
                  } else {
                    style =
                      'border-pink-100 bg-white text-stone-400 dark:border-slate-800 dark:bg-[#081022]/60 dark:text-slate-500';
                    badgeStyle =
                      'bg-pink-50 text-stone-400 dark:bg-slate-800 dark:text-slate-500';
                  }
                } else if (isSelected) {
                  style =
                    'border-rose-400 bg-pink-50 text-rose-800 ring-2 ring-rose-300/40 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-white dark:ring-cyan-400/35';
                  badgeStyle =
                    'bg-rose-500 text-white dark:bg-cyan-400 dark:text-slate-950';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitted}
                    onClick={() => setSelectedOption(opt)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition cursor-pointer disabled:cursor-default ${style}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badgeStyle}`}
                      >
                        {letter}
                      </span>
                      <span className="break-words">{opt}</span>
                    </span>
                    {submitted && isAnswer && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                    )}
                    {submitted && isSelected && !isAnswer && (
                      <XCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
                    )}
                  </button>
                );
              })}

              {!submitted && (
                <button
                  type="button"
                  disabled={!selectedOption}
                  onClick={() => handleSubmit()}
                  className="mt-2 w-full rounded-2xl bg-rose-500 px-5 py-3 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                >
                  Check Answer
                </button>
              )}
            </div>
          )}

          {submitted && (
            <div className="space-y-3 pt-1">
              <div
                className={`rounded-2xl border p-4 text-sm ${
                  lastCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-100'
                    : 'border-red-300 bg-red-50 text-red-900 dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-100'
                }`}
              >
                <p className="font-bold">
                  {lastCorrect
                    ? `Correct! ${currentQ.card.answer}`
                    : `Correct answer: ${currentQ.card.answer}`}
                </p>
                <p className="mt-1 text-xs opacity-90">{currentQ.card.conceptNote}</p>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-sm font-bold text-white hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                <span>
                  {currentIdx + 1 >= questions.length ? 'See Quiz Results' : 'Next Question'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {phase === 'results' && (
        <div className="space-y-5 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-rose-500 dark:text-cyan-300">
                Quiz Results
              </span>
              <h3 className="mt-1 text-3xl font-extrabold text-stone-800 dark:text-white">
                {correctCount} / {answers.length} (
                {answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0}%)
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startQuiz()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Retake Quiz</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                Change Settings
              </button>
            </div>
          </div>

          {missedRecords.length > 0 ? (
            <div className="space-y-3 border-t border-pink-100 pt-4 dark:border-slate-700/60">
              <h4 className="text-sm font-bold text-red-600 dark:text-amber-300">
                Mistakes to Review ({missedRecords.length})
              </h4>
              <ul className="space-y-2.5">
                {missedRecords.map((item, i) => (
                  <li
                    key={`${item.question.card.id}-${i}`}
                    className="rounded-2xl border border-pink-200/70 bg-[#fff9fb] p-4 text-sm dark:border-slate-700 dark:bg-[#081022]"
                  >
                    <p className="font-bold text-rose-600 dark:text-cyan-300">
                      Correct: {item.question.card.answer}
                    </p>
                    <p className="mt-1 text-xs text-stone-700 dark:text-slate-300">
                      {item.question.card.prompt}
                    </p>
                    <p className="mt-1 text-xs text-red-600 dark:text-amber-300">
                      Your answer: {item.userAnswer}
                    </p>
                    <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                      {item.question.card.conceptNote}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              Purr-fect score! Every HUM-101 question was answered accurately.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
