import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Cat,
  Gamepad2,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HUM_CARDS, HumCard } from './data/hum101';
import { loadMeowStore, MeowStoreState, saveMeowStore } from './lib/study';
import { ReviewStudyMode } from './components/ReviewStudyMode';
import { IdentificationMode } from './components/IdentificationMode';
import { FlashcardsMode } from './components/FlashcardsMode';
import { QuizMode } from './components/QuizMode';
import { MeowSurfMode } from './components/MeowSurfMode';

type MeowTab = 'surf' | 'review' | 'identification' | 'flashcards' | 'quiz';

export function App() {
  const [store, setStore] = useState<MeowStoreState>(() => loadMeowStore());
  const [activeTab, setActiveTab] = useState<MeowTab>('surf');
  const [modeTopicId, setModeTopicId] = useState<string>('all');
  const [isSurfImmersive, setIsSurfImmersive] = useState(false);

  useEffect(() => {
    saveMeowStore(store);
  }, [store]);

  useEffect(() => {
    if (!isSurfImmersive) return;
    const prevDocOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.documentElement.style.overflow = prevDocOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [isSurfImmersive]);

  useEffect(() => {
    const root = document.documentElement;
    if (store.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [store.theme]);

  const toggleTheme = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const toggleSound = useCallback(() => {
    setStore((prev) => ({ ...prev, sound: !prev.sound }));
  }, []);

  const toggleMastered = useCallback((cardId: string) => {
    setStore((prev) => {
      const exists = prev.masteredIds.includes(cardId);
      const masteredIds = exists
        ? prev.masteredIds.filter((id) => id !== cardId)
        : [...prev.masteredIds, cardId];
      return { ...prev, masteredIds };
    });
  }, []);

  const setFlashcardStatus = useCallback(
    (cardId: string, status: 'known' | 'review') => {
      setStore((prev) => {
        const nextMastered =
          status === 'known' && !prev.masteredIds.includes(cardId)
            ? [...prev.masteredIds, cardId]
            : prev.masteredIds;
        return {
          ...prev,
          masteredIds: nextMastered,
          flashcardStatus: {
            ...prev.flashcardStatus,
            [cardId]: status,
          },
        };
      });
    },
    []
  );

  const recordStudyResult = useCallback(
    (card: HumCard, isCorrect: boolean, userAnswer: string) => {
      setStore((prev) => {
        const nextMistakes = { ...prev.mistakes };
        let nextMastered = prev.masteredIds;

        if (isCorrect) {
          delete nextMistakes[card.id];
          if (!nextMastered.includes(card.id)) {
            nextMastered = [...nextMastered, card.id];
          }
        } else {
          nextMistakes[card.id] = {
            cardId: card.id,
            topic: card.topic,
            userAnswer,
            correctAnswer: card.answer,
            conceptNote: card.conceptNote,
            timestamp: Date.now(),
          };
        }

        return {
          ...prev,
          masteredIds: nextMastered,
          mistakes: nextMistakes,
        };
      });
    },
    []
  );

  const updateSurfBest = useCallback(
    (run: { score: number; distance: number; bestCombo: number; coins: number }) => {
      setStore((prev) => ({
        ...prev,
        surfBest: {
          highScore: Math.max(prev.surfBest.highScore, run.score),
          bestDistance: Math.max(prev.surfBest.bestDistance, run.distance),
          bestCombo: Math.max(prev.surfBest.bestCombo, run.bestCombo),
          totalCoins: prev.surfBest.totalCoins + run.coins,
        },
      }));
    },
    []
  );

  const launchModeForTopic = useCallback(
    (mode: 'identification' | 'flashcards' | 'quiz', topicId: string) => {
      setModeTopicId(topicId);
      setActiveTab(mode);
    },
    []
  );

  const mistakeCount = Object.keys(store.mistakes).length;
  const masteredCount = store.masteredIds.length;
  const masteryPct = useMemo(
    () => Math.round((masteredCount / HUM_CARDS.length) * 100),
    [masteredCount]
  );

  const navTabs: Array<{
    id: MeowTab;
    label: string;
    shortLabel: string;
    icon: typeof Gamepad2;
    badge?: number;
  }> = [
    { id: 'surf', label: 'Surf Play', shortLabel: 'Surf', icon: Gamepad2 },
    { id: 'review', label: 'Review / Study', shortLabel: 'Review', icon: BookOpen },
    {
      id: 'identification',
      label: 'Identification',
      shortLabel: 'Identify',
      icon: Target,
      badge: mistakeCount || undefined,
    },
    { id: 'flashcards', label: 'Flashcards', shortLabel: 'Cards', icon: Layers },
    { id: 'quiz', label: 'Quiz', shortLabel: 'Quiz', icon: Sparkles },
  ];

  const hideShell = activeTab === 'surf' && isSurfImmersive;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fff5f8] via-[#fffafc] to-[#ffeef4] text-stone-800 transition-colors duration-300 dark:bg-[radial-gradient(ellipse_at_top,_#122443_0%,_#091428_55%,_#050b16_100%)] dark:text-slate-100">
      {/* Top Header (hidden during immersive fullscreen Surf Play) */}
      {!hideShell && (
        <header className="sticky top-0 z-40 border-b border-pink-200/80 bg-white/90 backdrop-blur-md transition-colors dark:border-cyan-500/20 dark:bg-[#091224]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('surf')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <span className="animate-meow-float flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 text-white shadow-md shadow-pink-200 dark:from-cyan-500 dark:to-teal-500 dark:text-slate-950 dark:shadow-cyan-900/40">
              <Cat className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-black tracking-wide text-stone-800 dark:text-white sm:text-lg">
                MEOW REVIEWER
              </h1>
              <p className="text-[11px] font-semibold text-rose-500 dark:text-cyan-300">
                HUM-101 Final Coverage · {masteredCount}/{HUM_CARDS.length} Mastered ({masteryPct}%)
              </p>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav aria-label="MEOW REVIEWER Modes" className="hidden items-center gap-1.5 md:flex">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (
                      tab.id !== 'identification' &&
                      tab.id !== 'flashcards' &&
                      tab.id !== 'quiz'
                    ) {
                      setModeTopicId('all');
                    }
                    setActiveTab(tab.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-sm shadow-pink-200 dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950 dark:shadow-cyan-950/40'
                      : 'text-stone-600 hover:bg-pink-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-cyan-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Theme + Sound Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                store.theme === 'dark' ? 'Switch to Pink Light Mode' : 'Switch to Cool Dark Mode'
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50/70 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-pink-100 cursor-pointer dark:border-cyan-500/25 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800"
            >
              {store.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-cyan-300" />
                  <span className="hidden sm:inline">Pink Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-rose-500" />
                  <span className="hidden sm:inline">Cool Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={store.sound ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {store.sound ? (
                <>
                  <Volume2 className="h-4 w-4 text-rose-500 dark:text-cyan-300" />
                  <span className="hidden sm:inline">SFX On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-stone-400 dark:text-slate-500" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>
      )}

      {/* Main Content */}
      <main
        className={
          hideShell
            ? 'w-full'
            : 'mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 md:pb-10'
        }
      >
        {/* Status Bar */}
        {!hideShell && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-200/80 bg-white/85 px-4 py-3 shadow-xs shadow-pink-100/50 dark:border-cyan-500/15 dark:bg-[#0e1a32]/85 dark:shadow-none">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="font-extrabold text-rose-500 dark:text-cyan-300">
              MEOW REVIEWER
            </span>
            <span className="text-stone-300 dark:text-slate-600">·</span>
            <span className="text-stone-600 dark:text-slate-300">
              Surf Play, Review/Study, Identification, Flashcards &amp; Quiz
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              {masteryPct}% complete
            </span>
            <div className="h-2 w-32 overflow-hidden rounded-full bg-pink-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all duration-300 dark:from-cyan-400 dark:to-teal-400"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>
        </div>
        )}

        {activeTab === 'surf' && (
          <MeowSurfMode
            theme={store.theme}
            soundEnabled={store.sound}
            mistakes={store.mistakes}
            surfBest={store.surfBest}
            onRecordResult={recordStudyResult}
            onUpdateSurfBest={updateSurfBest}
            onImmersiveChange={setIsSurfImmersive}
          />
        )}

        {activeTab === 'review' && (
          <ReviewStudyMode
            masteredIds={store.masteredIds}
            onToggleMastered={toggleMastered}
            onStartMode={launchModeForTopic}
          />
        )}

        {activeTab === 'identification' && (
          <IdentificationMode
            initialTopicId={modeTopicId}
            soundEnabled={store.sound}
            mistakes={store.mistakes}
            onRecordResult={recordStudyResult}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsMode
            initialTopicId={modeTopicId}
            soundEnabled={store.sound}
            flashcardStatus={store.flashcardStatus}
            onSetStatus={setFlashcardStatus}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizMode
            initialTopicId={modeTopicId}
            soundEnabled={store.sound}
            mistakes={store.mistakes}
            onRecordResult={recordStudyResult}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      {!hideShell && (
      <nav
        aria-label="Mobile MEOW REVIEWER navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-pink-200/80 bg-white/95 backdrop-blur-md dark:border-cyan-500/20 dark:bg-[#091224]/95 md:hidden"
      >
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold cursor-pointer ${
                active
                  ? 'text-rose-500 dark:text-cyan-300'
                  : 'text-stone-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.shortLabel}</span>
              {tab.badge !== undefined && (
                <span className="absolute right-2 top-1.5 rounded-full bg-amber-400 px-1 text-[9px] font-extrabold text-slate-950">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      )}
    </div>
  );
}

export default App;
