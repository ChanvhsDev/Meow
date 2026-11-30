import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Cat,
  CheckCircle2,
  Coins,
  Flame,
  Heart,
  HelpCircle,
  Home,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { HUM_CARDS, HUM_TOPICS, HumCard } from '../data/hum101';
import {
  buildHint,
  buildMcOptions,
  checkIdentificationAnswer,
  MeowMistake,
  MeowTheme,
  playMeowSfx,
  shuffleArray,
} from '../lib/study';

export type MeowSurfQuestionMode = 'mixed' | 'gates' | 'identification';
export type MeowSurfPace = 'chill' | 'arcade' | 'turbo';
export type MeowRunningStyle = 'straight' | 'dynamic';

const RUNNING_STYLE_KEY = 'meow-reviewer-running-style-v1';

function loadRunningStyle(): MeowRunningStyle {
  try {
    return localStorage.getItem(RUNNING_STYLE_KEY) === 'straight' ? 'straight' : 'dynamic';
  } catch {
    return 'dynamic';
  }
}

function saveRunningStyle(style: MeowRunningStyle): void {
  try {
    localStorage.setItem(RUNNING_STYLE_KEY, style);
  } catch {
    // ignore storage errors
  }
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function getActiveFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function requestStageFullscreen(el: HTMLElement | null): void {
  if (!el || typeof document === 'undefined') return;
  try {
    const fsEl = el as FullscreenEl;
    if (typeof fsEl.requestFullscreen === 'function') {
      const p = fsEl.requestFullscreen();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else if (typeof fsEl.webkitRequestFullscreen === 'function') {
      const p = fsEl.webkitRequestFullscreen();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {
    // Fallback to immersive viewport layout automatically
  }
}

function exitFullscreenIfActive(): void {
  if (typeof document === 'undefined') return;
  if (!getActiveFullscreenElement()) return;
  try {
    const doc = document as FullscreenDoc;
    if (typeof doc.exitFullscreen === 'function') {
      const p = doc.exitFullscreen();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      const p = doc.webkitExitFullscreen();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {
    // ignore fullscreen exit errors
  }
}
type Phase =
  | 'lobby'
  | 'playing'
  | 'paused'
  | 'quiz_pause'
  | 'id_challenge'
  | 'rescue'
  | 'gameover';

interface Obstacle {
  id: number;
  kind: 'low' | 'high' | 'tall';
  lane: 0 | 1 | 2;
  z: number;
  hit?: boolean;
}

interface Collectible {
  id: number;
  kind: 'coin' | 'shield' | 'magnet' | 'double';
  lane: 0 | 1 | 2;
  yOffset: number;
  z: number;
  collected?: boolean;
}

interface QuizGate {
  id: number;
  card: HumCard;
  lanes: Array<{ label: string; isCorrect: boolean }>;
  z: number;
  passing?: boolean;
  passedCorrect?: boolean;
  sparked?: boolean;
}

interface IdLaserGate {
  id: number;
  card: HumCard;
  z: number;
  passing?: boolean;
  passedCorrect?: boolean;
  sparked?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface WindStreak {
  lane: number; // trackside (-1.15..-0.58 or 2.58..3.15)
  z: number;
  yOffset: number;
  len: number;
  speedMul: number;
  alpha: number;
}

interface EdgeSpeedLine {
  side: 'left' | 'right';
  yFrac: number; // 0.08..0.92
  phase: number;
  speedMul: number;
  lengthFrac: number;
}

interface AirMote {
  lane: number; // -1.1..3.1
  yOffset: number;
  z: number;
  speedMul: number;
  size: number;
}

const QUIZ_GATE_SECONDS = 15;
const ID_GATE_SECONDS = 20;

function createWindStreaks(): WindStreak[] {
  const arr: WindStreak[] = [];
  for (let i = 0; i < 14; i++) {
    const onLeft = i % 2 === 0;
    arr.push({
      lane: onLeft ? -0.62 - Math.random() * 0.52 : 2.62 + Math.random() * 0.52,
      z: Math.random(),
      yOffset: 0.08 + Math.random() * 0.65,
      len: 0.1 + Math.random() * 0.14,
      speedMul: 1.15 + Math.random() * 0.7,
      alpha: 0.3 + Math.random() * 0.35,
    });
  }
  return arr;
}

function createEdgeLines(): EdgeSpeedLine[] {
  const arr: EdgeSpeedLine[] = [];
  for (let i = 0; i < 18; i++) {
    arr.push({
      side: i % 2 === 0 ? 'left' : 'right',
      yFrac: 0.1 + ((i / 18) * 0.8 + Math.random() * 0.05) % 0.84,
      phase: Math.random(),
      speedMul: 1.4 + Math.random() * 1.2,
      lengthFrac: 0.08 + Math.random() * 0.1,
    });
  }
  return arr;
}

function createAirMotes(): AirMote[] {
  const arr: AirMote[] = [];
  for (let i = 0; i < 16; i++) {
    arr.push({
      lane: -1.0 + Math.random() * 4.0,
      yOffset: 0.05 + Math.random() * 0.7,
      z: Math.random(),
      speedMul: 0.95 + Math.random() * 0.65,
      size: 1.4 + Math.random() * 1.8,
    });
  }
  return arr;
}

function CheckpointTimerFrame({
  durationSec,
  active,
  isDark,
  onTimeout,
  children,
}: {
  durationSec: number;
  active: boolean;
  isDark: boolean;
  onTimeout: () => void;
  children: React.ReactNode;
}) {
  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [isLow, setIsLow] = useState(false);

  const perimeterRectRef = useRef<SVGRectElement | null>(null);
  const circleArcRef = useRef<SVGCircleElement | null>(null);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const circleR = 16;
  const circleCirc = 2 * Math.PI * circleR;

  // Direct DOM strokeDashoffset animation at 60fps with zero 60fps React re-renders;
  // React state only updates when the integer second or low-time threshold changes.
  useEffect(() => {
    if (!active) return;
    setSecondsLeft(durationSec);
    setIsLow(false);

    if (perimeterRectRef.current) {
      perimeterRectRef.current.style.strokeDashoffset = '0';
    }
    if (circleArcRef.current) {
      circleArcRef.current.style.strokeDashoffset = '0';
    }

    const startedAt = performance.now();
    let lastShownSec = durationSec;
    let lastLow = false;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = (now - startedAt) / 1000;
      const remaining = Math.max(0, durationSec - elapsed);
      const progress = remaining / durationSec;

      if (perimeterRectRef.current) {
        perimeterRectRef.current.style.strokeDashoffset = String(1 - progress);
      }
      if (circleArcRef.current) {
        circleArcRef.current.style.strokeDashoffset = String(circleCirc * (1 - progress));
      }

      const nextSec = Math.max(0, Math.ceil(remaining));
      if (nextSec !== lastShownSec) {
        lastShownSec = nextSec;
        setSecondsLeft(nextSec);
      }
      const nextLow = progress <= 0.34;
      if (nextLow !== lastLow) {
        lastLow = nextLow;
        setIsLow(nextLow);
      }

      if (remaining <= 0) {
        onTimeoutRef.current();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, durationSec, circleCirc]);

  const strokeColor = !active
    ? isDark
      ? '#22d3ee'
      : '#f472b6'
    : isLow
    ? isDark
      ? '#fbbf24'
      : '#f43f5e'
    : isDark
    ? '#22d3ee'
    : '#ec4899';

  const trackColor = isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(244, 114, 182, 0.22)';

  return (
    <div
      className={`animate-meow-checkpoint relative w-full rounded-3xl transition-shadow duration-300 ${
        active
          ? isLow
            ? isDark
              ? 'shadow-[0_0_26px_rgba(251,191,36,0.32)]'
              : 'shadow-[0_0_26px_rgba(244,63,94,0.28)]'
            : isDark
            ? 'shadow-[0_0_20px_rgba(34,211,238,0.2)]'
            : 'shadow-[0_0_20px_rgba(236,72,153,0.18)]'
          : 'shadow-2xl'
      }`}
    >
      {/* Perimeter Countdown Border Ring wrapping the entire question card */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
      >
        <rect
          x="1.5"
          y="1.5"
          width="calc(100% - 3px)"
          height="calc(100% - 3px)"
          rx="23"
          ry="23"
          fill="none"
          stroke={trackColor}
          strokeWidth="3"
        />
        {active && (
          <rect
            ref={perimeterRectRef}
            x="1.5"
            y="1.5"
            width="calc(100% - 3px)"
            height="calc(100% - 3px)"
            rx="23"
            ry="23"
            fill="none"
            stroke={strokeColor}
            strokeWidth={isLow ? '4' : '3.2'}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={0}
          />
        )}
      </svg>

      {/* Card Surface (Compact & Translucent so running track stays visible behind & below) */}
      <div className="relative z-10 rounded-3xl bg-white/88 p-3.5 backdrop-blur-md dark:bg-[#0e1a32]/88 sm:p-4">
        {/* Integrated Circular Countdown Ring Badge anchored cleanly in top-right */}
        {active && (
          <div
            aria-label={`${secondsLeft} seconds remaining`}
            className={`float-right ml-2.5 mb-1 flex h-9 w-9 items-center justify-center rounded-full sm:h-10 sm:w-10 ${
              isLow ? 'scale-105' : ''
            } transition-transform duration-300`}
          >
            <svg viewBox="0 0 40 40" className="h-9 w-9 -rotate-90 sm:h-10 sm:w-10">
              <circle
                cx="20"
                cy="20"
                r={circleR}
                fill="none"
                stroke={trackColor}
                strokeWidth="3.5"
              />
              <circle
                ref={circleArcRef}
                cx="20"
                cy="20"
                r={circleR}
                fill="none"
                stroke={strokeColor}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={circleCirc}
                strokeDashoffset={0}
              />
            </svg>
            <span
              className={`absolute text-[11px] font-extrabold tabular-nums sm:text-xs ${
                isLow
                  ? 'text-rose-600 dark:text-amber-300'
                  : 'text-stone-700 dark:text-cyan-200'
              }`}
            >
              {secondsLeft}
            </span>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

interface RunAnswerLog {
  card: HumCard;
  mode: 'Gate' | 'Identification' | 'Rescue';
  userAnswer: string;
  isCorrect: boolean;
}

interface HudSnapshot {
  score: number;
  distance: number;
  coins: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  bestCombo: number;
  hasShield: boolean;
  magnetLeft: number;
  doubleLeft: number;
  quizCorrect: number;
  quizTotal: number;
}

interface QuizCheckpointState {
  card: HumCard;
  topicTitle: string;
  lanes: Array<{ label: string; isCorrect: boolean }>;
  highlightedLane: 0 | 1 | 2;
  selectedLane: number | null;
  isCorrect: boolean;
}

interface IdChallengeState {
  card: HumCard;
  topicTitle: string;
  source: 'checkpoint' | 'rescue';
  input: string;
  showHint: boolean;
  submitted: boolean;
  isCorrect: boolean;
  hintText: string;
}

const PACE_CONFIG: Record<
  MeowSurfPace,
  { label: string; desc: string; baseSpeed: number; maxSpeed: number; hearts: number; mult: number }
> = {
  chill: {
    label: 'Cozy Glide',
    desc: 'Gentle speed · 4 Hearts · Relaxed surf',
    baseSpeed: 0.43,
    maxSpeed: 0.72,
    hearts: 4,
    mult: 1,
  },
  arcade: {
    label: 'Subway Dash',
    desc: 'Classic runner pace · 3 Hearts',
    baseSpeed: 0.56,
    maxSpeed: 0.96,
    hearts: 3,
    mult: 1.25,
  },
  turbo: {
    label: 'Zoomies',
    desc: 'Fast cat reflexes · 1.5× score',
    baseSpeed: 0.7,
    maxSpeed: 1.18,
    hearts: 3,
    mult: 1.5,
  },
};

const STARS = [
  { x: 0.14, y: 0.06, r: 4.2, phase: 0.2 },
  { x: 0.27, y: 0.14, r: 3.0, phase: 1.1 },
  { x: 0.41, y: 0.05, r: 3.8, phase: 2.3 },
  { x: 0.62, y: 0.09, r: 4.8, phase: 0.8 },
  { x: 0.78, y: 0.15, r: 3.4, phase: 1.9 },
  { x: 0.89, y: 0.06, r: 4.0, phase: 2.9 },
  { x: 0.19, y: 0.21, r: 2.8, phase: 0.5 },
  { x: 0.53, y: 0.17, r: 3.2, phase: 1.7 },
  { x: 0.71, y: 0.22, r: 2.8, phase: 2.6 },
];

export interface MeowSurfModeProps {
  theme: MeowTheme;
  soundEnabled: boolean;
  mistakes: Record<string, MeowMistake>;
  surfBest: {
    highScore: number;
    bestDistance: number;
    bestCombo: number;
    totalCoins: number;
  };
  onRecordResult: (card: HumCard, isCorrect: boolean, userAnswer: string) => void;
  onUpdateSurfBest: (run: {
    score: number;
    distance: number;
    bestCombo: number;
    coins: number;
  }) => void;
  onImmersiveChange?: (immersive: boolean) => void;
}

export function MeowSurfMode({
  theme,
  soundEnabled,
  mistakes,
  surfBest,
  onRecordResult,
  onUpdateSurfBest,
  onImmersiveChange,
}: MeowSurfModeProps) {
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(false);
  const [qMode, setQMode] = useState<MeowSurfQuestionMode>('mixed');
  const [pace, setPace] = useState<MeowSurfPace>('arcade');
  const [runningStyle, setRunningStyle] = useState<MeowRunningStyle>(() => loadRunningStyle());
  const [phase, setPhase] = useState<Phase>('lobby');
  const [hasPausedRun, setHasPausedRun] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [slowingBanner, setSlowingBanner] = useState(false);
  const [autoToast, setAutoToast] = useState<{
    id: number;
    isCorrect: boolean;
    title: string;
    detail: string;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    distance: 0,
    coins: 0,
    hearts: 3,
    maxHearts: 3,
    combo: 0,
    bestCombo: 0,
    hasShield: false,
    magnetLeft: 0,
    doubleLeft: 0,
    quizCorrect: 0,
    quizTotal: 0,
  });

  const [quizCheckpoint, setQuizCheckpoint] = useState<QuizCheckpointState | null>(null);
  const [idChallenge, setIdChallenge] = useState<IdChallengeState | null>(null);
  const [runLog, setRunLog] = useState<RunAnswerLog[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageShellRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const idInputRef = useRef<HTMLInputElement | null>(null);
  const autoResumeTimerRef = useRef<number | null>(null);
  const pausedCheckpointPhaseRef = useRef<Phase | null>(null);
  const exitingToHomeRef = useRef(false);
  const wasNativeFsRef = useRef(false);
  const phaseRef = useRef<Phase>('lobby');
  phaseRef.current = phase;

  const runningStyleRef = useRef<MeowRunningStyle>(runningStyle);
  runningStyleRef.current = runningStyle;

  const toggleRunningStyle = useCallback((next?: MeowRunningStyle) => {
    setRunningStyle((prev) => {
      const val = next ?? (prev === 'dynamic' ? 'straight' : 'dynamic');
      saveRunningStyle(val);
      return val;
    });
  }, []);

  const themeRef = useRef<MeowTheme>(theme);
  themeRef.current = theme;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const onRecordRef = useRef(onRecordResult);
  onRecordRef.current = onRecordResult;
  const onBestRef = useRef(onUpdateSurfBest);
  onBestRef.current = onUpdateSurfBest;

  const topicMap = useMemo(() => new Map(HUM_TOPICS.map((t) => [t.id, t])), []);
  const mistakeCount = Object.keys(mistakes).length;

  const eligiblePool = useMemo(() => {
    let pool = HUM_CARDS.filter((c) => (topicFilter === 'all' ? true : c.topic === topicFilter));
    if (mistakesOnly) {
      const mPool = pool.filter((c) => Boolean(mistakes[c.id]));
      if (mPool.length > 0) pool = mPool;
    }
    return pool;
  }, [topicFilter, mistakesOnly, mistakes]);

  const engineRef = useRef<{
    targetLane: 0 | 1 | 2;
    laneX: number;
    camLaneX: number;
    camPitch: number;
    tilt: number;
    jumpY: number;
    jumpVy: number;
    slideTimer: number;
    invulnTimer: number;
    ghostTimer: number;
    stumbleTimer: number;
    shakeTimer: number;
    flashColor: string | null;
    flashTimer: number;
    worldDist: number;
    animClock: number;
    score: number;
    coins: number;
    hearts: number;
    maxHearts: number;
    combo: number;
    bestCombo: number;
    hasShield: boolean;
    magnetLeft: number;
    doubleLeft: number;
    rescueUsed: boolean;
    quizCorrect: number;
    quizTotal: number;
    speed: number;
    motionFactor: number; // 1.0 full speed -> 0.0 paused smoothly
    dashBoost: number; // brief speed streak boost on dodge/jump/resume
    transitionState: 'running' | 'slowing' | 'paused_checkpoint' | 'resuming';
    pendingKind: 'quiz' | 'id' | null;
    pendingQuiz: { card: HumCard; lanes: Array<{ label: string; isCorrect: boolean }> } | null;
    pendingIdCard: HumCard | null;
    nextEntityId: number;
    obstacleCooldown: number;
    quizCooldown: number;
    quizTurnCount: number;
    obstacles: Obstacle[];
    collectibles: Collectible[];
    quizGates: QuizGate[];
    idGates: IdLaserGate[];
    particles: Particle[];
    windStreaks: WindStreak[];
    edgeLines: EdgeSpeedLine[];
    airMotes: AirMote[];
    usedCardIds: Set<string>;
    runAnswers: RunAnswerLog[];
    touchStartX: number | null;
    touchStartY: number | null;
  }>({
    targetLane: 1,
    laneX: 1,
    camLaneX: 1,
    camPitch: 0,
    tilt: 0,
    jumpY: 0,
    jumpVy: 0,
    slideTimer: 0,
    invulnTimer: 0,
    ghostTimer: 0,
    stumbleTimer: 0,
    shakeTimer: 0,
    flashColor: null,
    flashTimer: 0,
    worldDist: 0,
    animClock: 0,
    score: 0,
    coins: 0,
    hearts: 3,
    maxHearts: 3,
    combo: 0,
    bestCombo: 0,
    hasShield: false,
    magnetLeft: 0,
    doubleLeft: 0,
    rescueUsed: false,
    quizCorrect: 0,
    quizTotal: 0,
    speed: 0.56,
    motionFactor: 1,
    dashBoost: 0,
    transitionState: 'running',
    pendingKind: null,
    pendingQuiz: null,
    pendingIdCard: null,
    nextEntityId: 1,
    obstacleCooldown: 1.0,
    quizCooldown: 6.5,
    quizTurnCount: 0,
    obstacles: [],
    collectibles: [],
    quizGates: [],
    idGates: [],
    particles: [],
    windStreaks: createWindStreaks(),
    edgeLines: createEdgeLines(),
    airMotes: createAirMotes(),
    usedCardIds: new Set(),
    runAnswers: [],
    touchStartX: null,
    touchStartY: null,
  });

  useEffect(() => {
    if ((phase === 'id_challenge' || phase === 'rescue') && idChallenge && !idChallenge.submitted) {
      const t = window.setTimeout(() => idInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [phase, idChallenge]);

  const pickNextCard = useCallback((): HumCard => {
    const e = engineRef.current;
    let candidates = eligiblePool.filter((c) => !e.usedCardIds.has(c.id));
    if (candidates.length === 0) {
      e.usedCardIds.clear();
      candidates = [...eligiblePool];
    }
    const mFirst = candidates.filter((c) => Boolean(mistakes[c.id]));
    const pool = mFirst.length > 0 && Math.random() < 0.6 ? mFirst : candidates;
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? HUM_CARDS[0];
    e.usedCardIds.add(chosen.id);
    return chosen;
  }, [eligiblePool, mistakes]);

  const pickNextCardRef = useRef(pickNextCard);
  pickNextCardRef.current = pickNextCard;

  const syncHudFromEngine = useCallback(() => {
    const e = engineRef.current;
    setHud({
      score: Math.floor(e.score),
      distance: Math.floor(e.worldDist),
      coins: e.coins,
      hearts: e.hearts,
      maxHearts: e.maxHearts,
      combo: e.combo,
      bestCombo: e.bestCombo,
      hasShield: e.hasShield,
      magnetLeft: Math.ceil(e.magnetLeft),
      doubleLeft: Math.ceil(e.doubleLeft),
      quizCorrect: e.quizCorrect,
      quizTotal: e.quizTotal,
    });
  }, []);

  const endRun = useCallback(() => {
    const e = engineRef.current;
    const finalScore = Math.floor(e.score);
    const finalDist = Math.floor(e.worldDist);
    setIsNewHighScore(finalScore > surfBest.highScore && finalScore > 0);
    onBestRef.current({
      score: finalScore,
      distance: finalDist,
      bestCombo: e.bestCombo,
      coins: e.coins,
    });
    setRunLog([...e.runAnswers]);
    syncHudFromEngine();
    setHasPausedRun(false);
    pausedCheckpointPhaseRef.current = null;
    setSlowingBanner(false);
    setQuizCheckpoint(null);
    setIdChallenge(null);
    setPhase('gameover');
    exitingToHomeRef.current = true;
    exitFullscreenIfActive();
    onImmersiveChange?.(false);
    playMeowSfx(soundRef.current, 'gameover');
  }, [onImmersiveChange, surfBest.highScore, syncHudFromEngine]);

  const endRunRef = useRef(endRun);
  endRunRef.current = endRun;

  const exitToHome = useCallback(() => {
    if (autoResumeTimerRef.current !== null) {
      window.clearTimeout(autoResumeTimerRef.current);
      autoResumeTimerRef.current = null;
    }
    const current = phaseRef.current;
    if (current !== 'lobby' && current !== 'gameover') {
      pausedCheckpointPhaseRef.current =
        current === 'quiz_pause' || current === 'id_challenge' || current === 'rescue'
          ? current
          : 'playing';
      setHasPausedRun(true);
      syncHudFromEngine();
    }
    phaseRef.current = 'lobby';
    setPhase('lobby');
    exitingToHomeRef.current = true;
    exitFullscreenIfActive();
    onImmersiveChange?.(false);
  }, [onImmersiveChange, syncHudFromEngine]);

  const startRun = useCallback(() => {
    exitingToHomeRef.current = false;
    setHasPausedRun(false);
    pausedCheckpointPhaseRef.current = null;
    requestStageFullscreen(stageShellRef.current);

    const cfg = PACE_CONFIG[pace];
    const e = engineRef.current;
    e.targetLane = 1;
    e.laneX = 1;
    e.camLaneX = 1;
    e.camPitch = 0;
    e.tilt = 0;
    e.jumpY = 0;
    e.jumpVy = 0;
    e.slideTimer = 0;
    e.invulnTimer = 0;
    e.ghostTimer = 0;
    e.stumbleTimer = 0;
    e.shakeTimer = 0;
    e.flashColor = null;
    e.flashTimer = 0;
    e.worldDist = 0;
    e.animClock = 0;
    e.score = 0;
    e.coins = 0;
    e.hearts = cfg.hearts;
    e.maxHearts = cfg.hearts;
    e.combo = 0;
    e.bestCombo = 0;
    e.hasShield = false;
    e.magnetLeft = 0;
    e.doubleLeft = 0;
    e.rescueUsed = false;
    e.quizCorrect = 0;
    e.quizTotal = 0;
    e.speed = cfg.baseSpeed;
    e.motionFactor = 1;
    e.dashBoost = 0.35;
    e.transitionState = 'running';
    e.pendingKind = null;
    e.pendingQuiz = null;
    e.pendingIdCard = null;
    e.nextEntityId = 1;
    e.obstacleCooldown = 0.95;
    e.quizCooldown = qMode === 'identification' ? 7.5 : 6.0;
    e.quizTurnCount = 0;
    e.obstacles = [];
    e.collectibles = [];
    e.quizGates = [];
    e.idGates = [];
    e.particles = [];
    e.usedCardIds = new Set();
    e.runAnswers = [];

    setSlowingBanner(false);
    setQuizCheckpoint(null);
    setIdChallenge(null);
    setRunLog([]);
    setIsNewHighScore(false);
    syncHudFromEngine();
    onImmersiveChange?.(true);
    setPhase('playing');
    playMeowSfx(soundRef.current, 'powerup');
  }, [onImmersiveChange, pace, qMode, syncHudFromEngine]);

  const resumeSavedRun = useCallback(() => {
    if (!hasPausedRun) {
      startRun();
      return;
    }
    exitingToHomeRef.current = false;
    requestStageFullscreen(stageShellRef.current);
    onImmersiveChange?.(true);

    const savedPhase = pausedCheckpointPhaseRef.current;
    pausedCheckpointPhaseRef.current = null;
    setHasPausedRun(false);

    if (
      (savedPhase === 'quiz_pause' && quizCheckpoint) ||
      ((savedPhase === 'id_challenge' || savedPhase === 'rescue') && idChallenge)
    ) {
      setPhase(savedPhase);
    } else {
      const e = engineRef.current;
      e.invulnTimer = Math.max(e.invulnTimer, 0.9);
      e.motionFactor = 0.35;
      e.transitionState = 'resuming';
      setPhase('playing');
    }
  }, [hasPausedRun, idChallenge, onImmersiveChange, quizCheckpoint, startRun]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 14) => {
    const e = engineRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 190;
      e.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const moveLane = useCallback((delta: -1 | 1) => {
    const e = engineRef.current;
    if (phaseRef.current === 'playing') {
      if (e.transitionState === 'slowing') return;
      const next = Math.max(0, Math.min(2, e.targetLane + delta)) as 0 | 1 | 2;
      if (next !== e.targetLane) {
        e.targetLane = next;
        e.tilt = delta * 0.42;
        e.dashBoost = Math.max(e.dashBoost, 0.38);
        playMeowSfx(soundRef.current, 'lane');
      }
    } else if (phaseRef.current === 'quiz_pause') {
      setQuizCheckpoint((prev) => {
        if (!prev || prev.selectedLane !== null) return prev;
        const next = Math.max(0, Math.min(2, prev.highlightedLane + delta)) as 0 | 1 | 2;
        if (next !== prev.highlightedLane) {
          e.targetLane = next;
          e.tilt = delta * 0.35;
          playMeowSfx(soundRef.current, 'lane');
          return { ...prev, highlightedLane: next };
        }
        return prev;
      });
    }
  }, []);

  const triggerJump = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const e = engineRef.current;
    if (e.transitionState === 'slowing') return;
    if (e.jumpY <= 0.02) {
      e.jumpVy = 4.4;
      e.slideTimer = 0;
      e.dashBoost = Math.max(e.dashBoost, 0.42);
      playMeowSfx(soundRef.current, 'jump');
    }
  }, []);

  const triggerSlide = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const e = engineRef.current;
    if (e.transitionState === 'slowing') return;
    if (e.jumpY > 0.05) {
      e.jumpVy = Math.min(e.jumpVy, -5.6);
    }
    e.slideTimer = 0.68;
    e.dashBoost = Math.max(e.dashBoost, 0.36);
    playMeowSfx(soundRef.current, 'slide');
  }, []);

  const openQuizCheckpoint = useCallback(
    (card: HumCard, lanes: Array<{ label: string; isCorrect: boolean }>) => {
      const topic = topicMap.get(card.topic);
      const startLane = engineRef.current.targetLane;
      setSlowingBanner(false);
      setQuizCheckpoint({
        card,
        topicTitle: topic ? topic.title : card.topic,
        lanes,
        highlightedLane: startLane,
        selectedLane: null,
        isCorrect: false,
      });
      setPhase('quiz_pause');
    },
    [topicMap]
  );

  const openQuizCheckpointRef = useRef(openQuizCheckpoint);
  openQuizCheckpointRef.current = openQuizCheckpoint;

  const openIdChallenge = useCallback(
    (card: HumCard, source: 'checkpoint' | 'rescue') => {
      const topic = topicMap.get(card.topic);
      setSlowingBanner(false);
      setQuizCheckpoint(null);
      setIdChallenge({
        card,
        topicTitle: topic ? topic.title : card.topic,
        source,
        input: '',
        showHint: false,
        submitted: false,
        isCorrect: false,
        hintText: buildHint(card, topic),
      });
      setPhase(source === 'rescue' ? 'rescue' : 'id_challenge');
    },
    [topicMap]
  );

  const openIdChallengeRef = useRef(openIdChallenge);
  openIdChallengeRef.current = openIdChallenge;

  const clearAutoResumeTimer = useCallback(() => {
    if (autoResumeTimerRef.current !== null) {
      window.clearTimeout(autoResumeTimerRef.current);
      autoResumeTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearAutoResumeTimer(), [clearAutoResumeTimer]);

  useEffect(() => {
    if (!autoToast) return;
    const t = window.setTimeout(() => setAutoToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [autoToast]);

  // Prevent accidental page scrolling while swiping inside the active stage on mobile
  const isStageActiveForTouch = phase !== 'lobby' && phase !== 'gameover';
  useEffect(() => {
    if (!isStageActiveForTouch) return;
    const el = stageRef.current;
    if (!el) return;
    const preventScroll = (ev: TouchEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      ev.preventDefault();
    };
    el.addEventListener('touchmove', preventScroll, { passive: false });
    return () => el.removeEventListener('touchmove', preventScroll);
  }, [isStageActiveForTouch]);

  // Resume smoothly from any Quiz or ID checkpoint, keeping the gate visible so Shiro phases through or stumbles!
  const resumeFromCheckpoint = useCallback(
    (wasCorrect: boolean) => {
      clearAutoResumeTimer();
      const e = engineRef.current;
      e.quizGates = e.quizGates.map((g) => ({
        ...g,
        passing: true,
        passedCorrect: wasCorrect,
      }));
      e.idGates = e.idGates.map((ig) => ({
        ...ig,
        passing: true,
        passedCorrect: wasCorrect,
      }));
      e.obstacles = [];
      e.obstacleCooldown = 1.7;
      e.invulnTimer = 1.6;
      e.ghostTimer = wasCorrect ? 1.25 : 0;
      e.stumbleTimer = wasCorrect ? 0 : 0.95;
      e.motionFactor = 0.14;
      e.dashBoost = wasCorrect ? 0.65 : 0.2;
      e.flashColor = wasCorrect
        ? themeRef.current === 'dark'
          ? '#22d3ee'
          : '#f472b6'
        : '#fb7185';
      e.flashTimer = 0.2;
      e.transitionState = 'resuming';
      setQuizCheckpoint(null);
      setIdChallenge(null);
      setPhase('playing');
    },
    [clearAutoResumeTimer]
  );

  // Handle selecting an answer on the paused Quiz Gate Checkpoint
  const handleSelectQuizChoice = useCallback(
    (laneIdx: number) => {
      if (!quizCheckpoint || quizCheckpoint.selectedLane !== null) return;
      const chosen = quizCheckpoint.lanes[laneIdx];
      if (!chosen) return;
      const isCorrect = chosen.isCorrect;

      onRecordRef.current(quizCheckpoint.card, isCorrect, chosen.label);

      const e = engineRef.current;
      e.targetLane = laneIdx as 0 | 1 | 2;
      e.quizTotal++;
      e.runAnswers.push({
        card: quizCheckpoint.card,
        mode: 'Gate',
        userAnswer: chosen.label,
        isCorrect,
      });

      if (isCorrect) {
        e.quizCorrect++;
        e.combo++;
        e.bestCombo = Math.max(e.bestCombo, e.combo);
        e.score += Math.round((160 + e.combo * 35) * PACE_CONFIG[pace].mult);
        playMeowSfx(
          soundRef.current,
          e.combo >= 2 ? 'streak' : 'ghost_pass',
          e.combo
        );
      } else {
        e.combo = 0;
        playMeowSfx(soundRef.current, 'meow_confused');
      }

      syncHudFromEngine();
      setQuizCheckpoint((prev) =>
        prev
          ? {
              ...prev,
              highlightedLane: laneIdx as 0 | 1 | 2,
              selectedLane: laneIdx,
              isCorrect,
            }
          : null
      );

      clearAutoResumeTimer();
      autoResumeTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'quiz_pause') {
          resumeFromCheckpoint(isCorrect);
        }
      }, 1350);
    },
    [clearAutoResumeTimer, pace, quizCheckpoint, resumeFromCheckpoint, syncHudFromEngine]
  );

  const handleContinueAfterQuizGate = useCallback(() => {
    resumeFromCheckpoint(quizCheckpoint?.isCorrect ?? false);
  }, [quizCheckpoint?.isCorrect, resumeFromCheckpoint]);

  // Automatically process unanswered question & smoothly resume running when timer expires
  const handleCheckpointTimeout = useCallback(() => {
    if (phaseRef.current === 'quiz_pause' && quizCheckpoint && quizCheckpoint.selectedLane === null) {
      onRecordRef.current(quizCheckpoint.card, false, '(Time elapsed)');
      const e = engineRef.current;
      e.quizTotal++;
      e.combo = 0;
      e.runAnswers.push({
        card: quizCheckpoint.card,
        mode: 'Gate',
        userAnswer: '(Time elapsed)',
        isCorrect: false,
      });
      syncHudFromEngine();
      playMeowSfx(soundRef.current, 'meow_confused');
      setAutoToast({
        id: Date.now(),
        isCorrect: false,
        title: `Time's Up! Answer: ${quizCheckpoint.card.answer}`,
        detail: quizCheckpoint.card.conceptNote,
      });
      resumeFromCheckpoint(false);
    } else if (phaseRef.current === 'id_challenge' && idChallenge && !idChallenge.submitted) {
      onRecordRef.current(idChallenge.card, false, '(Time elapsed)');
      const e = engineRef.current;
      e.quizTotal++;
      e.combo = 0;
      e.runAnswers.push({
        card: idChallenge.card,
        mode: 'Identification',
        userAnswer: '(Time elapsed)',
        isCorrect: false,
      });
      syncHudFromEngine();
      playMeowSfx(soundRef.current, 'meow_confused');
      setAutoToast({
        id: Date.now(),
        isCorrect: false,
        title: `Time's Up! Answer: ${idChallenge.card.answer}`,
        detail: idChallenge.card.conceptNote,
      });
      resumeFromCheckpoint(false);
    }
  }, [quizCheckpoint, idChallenge, resumeFromCheckpoint, syncHudFromEngine]);

  // Keyboard shortcuts across playing, paused, and quiz_pause
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (phaseRef.current === 'playing') {
        if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
          ev.preventDefault();
          moveLane(-1);
        } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
          ev.preventDefault();
          moveLane(1);
        } else if (
          ev.key === 'ArrowUp' ||
          ev.key === 'w' ||
          ev.key === 'W' ||
          ev.code === 'Space'
        ) {
          ev.preventDefault();
          triggerJump();
        } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
          ev.preventDefault();
          triggerSlide();
        } else if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Escape') {
          ev.preventDefault();
          setPhase('paused');
        }
      } else if (phaseRef.current === 'paused') {
        if (ev.key === 'p' || ev.key === 'P') {
          ev.preventDefault();
          requestStageFullscreen(stageShellRef.current);
          setPhase('playing');
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          exitToHome();
        }
      } else if (phaseRef.current === 'quiz_pause' && quizCheckpoint) {
        if (quizCheckpoint.selectedLane === null) {
          if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
            ev.preventDefault();
            moveLane(-1);
          } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
            ev.preventDefault();
            moveLane(1);
          } else if (
            ev.key === 'ArrowUp' ||
            ev.key === 'w' ||
            ev.key === 'W' ||
            ev.key === 'Enter' ||
            ev.code === 'Space'
          ) {
            ev.preventDefault();
            handleSelectQuizChoice(quizCheckpoint.highlightedLane);
          } else if (ev.key === '1') {
            ev.preventDefault();
            handleSelectQuizChoice(0);
          } else if (ev.key === '2') {
            ev.preventDefault();
            handleSelectQuizChoice(1);
          } else if (ev.key === '3') {
            ev.preventDefault();
            handleSelectQuizChoice(2);
          }
        } else if (ev.key === 'Enter' || ev.code === 'Space' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          handleContinueAfterQuizGate();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitToHome,
    handleContinueAfterQuizGate,
    handleSelectQuizChoice,
    moveLane,
    quizCheckpoint,
    triggerJump,
    triggerSlide,
  ]);

  const handleSubmitIdChallenge = (eForm?: React.FormEvent) => {
    if (eForm) eForm.preventDefault();
    if (!idChallenge || idChallenge.submitted) return;
    const trimmed = idChallenge.input.trim();
    if (!trimmed) return;

    const isCorrect = checkIdentificationAnswer(trimmed, idChallenge.card);
    onRecordRef.current(idChallenge.card, isCorrect, trimmed);

    const e = engineRef.current;
    e.quizTotal++;
    e.runAnswers.push({
      card: idChallenge.card,
      mode: idChallenge.source === 'rescue' ? 'Rescue' : 'Identification',
      userAnswer: trimmed,
      isCorrect,
    });

    if (isCorrect) {
      e.quizCorrect++;
      e.combo++;
      e.bestCombo = Math.max(e.bestCombo, e.combo);
      e.score += Math.round((250 + e.combo * 45) * PACE_CONFIG[pace].mult);
      if (idChallenge.source === 'rescue') {
        e.hearts = 1;
        e.hasShield = true;
      } else {
        if (!e.hasShield) e.hasShield = true;
        else if (e.hearts < e.maxHearts) e.hearts++;
        else e.doubleLeft = Math.max(e.doubleLeft, 7);
      }
      playMeowSfx(soundRef.current, e.combo >= 2 ? 'streak' : 'ghost_pass', e.combo);
    } else {
      e.combo = 0;
      playMeowSfx(soundRef.current, 'meow_confused');
    }

    syncHudFromEngine();
    setIdChallenge((prev) => (prev ? { ...prev, submitted: true, isCorrect } : null));

    if (idChallenge.source === 'checkpoint') {
      clearAutoResumeTimer();
      autoResumeTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'id_challenge') {
          resumeFromCheckpoint(isCorrect);
        }
      }, 1500);
    }
  };

  const handleRevealIdChallenge = () => {
    if (!idChallenge || idChallenge.submitted) return;
    onRecordRef.current(idChallenge.card, false, '(Revealed)');
    const e = engineRef.current;
    e.quizTotal++;
    e.combo = 0;
    e.runAnswers.push({
      card: idChallenge.card,
      mode: idChallenge.source === 'rescue' ? 'Rescue' : 'Identification',
      userAnswer: '(Revealed)',
      isCorrect: false,
    });
    syncHudFromEngine();
    setIdChallenge((prev) => (prev ? { ...prev, submitted: true, isCorrect: false } : null));
    playMeowSfx(soundRef.current, 'meow_confused');

    if (idChallenge.source === 'checkpoint') {
      clearAutoResumeTimer();
      autoResumeTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'id_challenge') {
          resumeFromCheckpoint(false);
        }
      }, 1800);
    }
  };

  const handleContinueAfterId = () => {
    if (!idChallenge) return;
    if (idChallenge.source === 'rescue' && !idChallenge.isCorrect) {
      endRunRef.current();
      return;
    }
    resumeFromCheckpoint(idChallenge.isCorrect);
  };

  const isStageActive = phase !== 'lobby' && phase !== 'gameover';

  // Keep parent App shell & browser fullscreen synchronized with active Surf gameplay
  useEffect(() => {
    onImmersiveChange?.(isStageActive);
  }, [isStageActive, onImmersiveChange]);

  useEffect(() => {
    const syncFullscreen = () => {
      const activeEl = getActiveFullscreenElement();
      const nowFs = Boolean(activeEl);
      setIsNativeFullscreen(nowFs);
      if (wasNativeFsRef.current && !nowFs && !exitingToHomeRef.current) {
        if (phaseRef.current === 'playing') {
          setPhase('paused');
        }
      }
      if (!nowFs) {
        exitingToHomeRef.current = false;
      }
      wasNativeFsRef.current = nowFs;
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    return () => {
      onImmersiveChange?.(false);
      exitFullscreenIfActive();
    };
  }, [onImmersiveChange]);

  // Main Canvas animation + physics loop
  useEffect(() => {
    if (!isStageActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudAcc = 0;
    let gradCache: {
      w: number;
      h: number;
      isDark: boolean;
      sky: CanvasGradient;
      ground: CanvasGradient;
      bed: CanvasGradient;
    } | null = null;

    const project = (z: number, laneFloat: number, W: number, H: number) => {
      const e = engineRef.current;
      const isDynamic = runningStyleRef.current === 'dynamic';
      const cz = Math.max(-0.18, Math.min(1.05, z));
      const p = Math.pow(1 - cz, isDynamic ? 1.9 : 1.85);
      const pitchFactor = isDynamic ? e.camPitch : 0;
      const horizonY = H * (isDynamic ? 0.29 : 0.31) + pitchFactor * H * 0.04;
      const bottomY = H * (isDynamic ? 1.0 : 0.99) + pitchFactor * H * 0.015;
      const y = horizonY + (bottomY - horizonY) * p;

      const trackHalfBottom = Math.min(W * (isDynamic ? 0.52 : 0.45), H * 0.62);
      const trackHalfTop = Math.min(W * 0.05, H * 0.055);
      const trackHalf = trackHalfTop + (trackHalfBottom - trackHalfTop) * p;
      const curvePhase = isDynamic ? Math.sin(e.worldDist * 0.011) : 0;
      const curveOffset = curvePhase * 0.22 * W * cz * cz;
      const camFollow = isDynamic
        ? (e.camLaneX - 1) * trackHalf * 0.34 * (1 - cz * 0.45)
        : 0;
      const laneOffset = (laneFloat - 1) * (trackHalf * 0.65);
      const x = W * 0.5 + laneOffset - camFollow + curveOffset;
      const scale = 0.13 + 0.87 * p;
      return { x, y, scale, trackHalf, p, horizonY };
    };

    const drawStudyHurdle = (
      x: number,
      y: number,
      bw: number,
      bh: number,
      scale: number,
      dpr: number,
      isHigh: boolean,
      isDark: boolean
    ) => {
      const postW = Math.max(2, 5 * scale * dpr);
      const legH = isHigh ? 95 * scale * dpr : bh;
      const boardH = isHigh ? 40 * scale * dpr : bh * 0.76;
      const boardTop = y - legH;

      ctx.fillStyle = isDark ? '#94a3b8' : '#e2e8f0';
      ctx.fillRect(x - bw * 0.4, boardTop, postW, legH);
      ctx.fillRect(x + bw * 0.4 - postW, boardTop, postW, legH);

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x - bw / 2, boardTop, bw, boardH, 7 * scale * dpr);
      ctx.clip();

      ctx.fillStyle = isDark ? '#0e7490' : '#ffffff';
      ctx.fillRect(x - bw / 2, boardTop, bw, boardH);

      const stripeCount = 5;
      const stripeW = bw / stripeCount;
      ctx.fillStyle = isDark ? '#22d3ee' : '#f472b6';
      for (let i = -1; i <= stripeCount; i += 2) {
        const sx = x - bw / 2 + i * stripeW;
        ctx.beginPath();
        ctx.moveTo(sx, boardTop);
        ctx.lineTo(sx + stripeW * 0.65, boardTop);
        ctx.lineTo(sx + stripeW * 1.05, boardTop + boardH * 0.5);
        ctx.lineTo(sx + stripeW * 0.65, boardTop + boardH);
        ctx.lineTo(sx, boardTop + boardH);
        ctx.lineTo(sx + stripeW * 0.4, boardTop + boardH * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = isDark ? '#67e8f9' : '#f9a8d4';
      ctx.lineWidth = Math.max(1, 2 * scale * dpr);
      ctx.beginPath();
      ctx.roundRect(x - bw / 2, boardTop, bw, boardH, 7 * scale * dpr);
      ctx.stroke();

      // Study badge pill
      ctx.fillStyle = isDark ? '#082f49' : '#fdf2f8';
      ctx.beginPath();
      ctx.roundRect(x - bw * 0.34, boardTop + boardH * 0.22, bw * 0.68, boardH * 0.56, 5 * scale * dpr);
      ctx.fill();

      ctx.fillStyle = isDark ? '#67e8f9' : '#be185d';
      ctx.font = `bold ${Math.max(8, Math.round(10 * scale * dpr))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isHigh ? 'SYLLABUS ↓' : 'QUIZ JUMP ↑', x, boardTop + boardH * 0.52);
    };

    const drawKnowledgeBarrier = (
      x: number,
      y: number,
      bw: number,
      bh: number,
      scale: number,
      dpr: number,
      isDark: boolean
    ) => {
      // Tall Locked Knowledge Gate Pillar (replaces train obstacles completely!)
      const pillarW = bw * 0.94;
      const topY = y - bh;

      ctx.fillStyle = isDark ? '#0f2744' : '#fdf2f8';
      ctx.strokeStyle = isDark ? '#22d3ee' : '#f43f5e';
      ctx.lineWidth = Math.max(1.5, 2.5 * scale * dpr);
      ctx.beginPath();
      ctx.roundRect(x - pillarW / 2, topY, pillarW, bh, 10 * scale * dpr);
      ctx.fill();
      ctx.stroke();

      // Inner glowing study panel
      ctx.fillStyle = isDark ? '#164e63' : '#fbcfe8';
      ctx.beginPath();
      ctx.roundRect(
        x - pillarW * 0.4,
        topY + bh * 0.1,
        pillarW * 0.8,
        bh * 0.62,
        7 * scale * dpr
      );
      ctx.fill();

      // Emblem circle + lock/book symbol
      const r = Math.max(8, 17 * scale * dpr);
      ctx.fillStyle = isDark ? '#22d3ee' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(x, topY + bh * 0.36, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isDark ? '#082f49' : '#ffffff';
      ctx.font = `bold ${Math.max(9, Math.round(15 * scale * dpr))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔒', x, topY + bh * 0.37);

      ctx.fillStyle = isDark ? '#e0f2fe' : '#881337';
      ctx.font = `bold ${Math.max(8, Math.round(10 * scale * dpr))}px sans-serif`;
      ctx.fillText('LOCKED · DODGE', x, topY + bh * 0.84);
    };

    const spawnWave = () => {
      const e = engineRef.current;
      const r = Math.random();
      const lanes: Array<0 | 1 | 2> = [0, 1, 2];

      if (r < 0.38) {
        const obsLane = lanes[Math.floor(Math.random() * 3)];
        const kind = (['low', 'high', 'tall'] as const)[Math.floor(Math.random() * 3)];
        e.obstacles.push({ id: e.nextEntityId++, kind, lane: obsLane, z: 1.0 });

        if (kind === 'low' && Math.random() < 0.65) {
          for (let i = 0; i < 3; i++) {
            e.collectibles.push({
              id: e.nextEntityId++,
              kind: 'coin',
              lane: obsLane,
              yOffset: i === 1 ? 0.65 : 0.38,
              z: 0.96 + i * 0.04,
            });
          }
        } else {
          const openLane = lanes.filter((l) => l !== obsLane)[Math.floor(Math.random() * 2)];
          for (let i = 0; i < 4; i++) {
            e.collectibles.push({
              id: e.nextEntityId++,
              kind: 'coin',
              lane: openLane,
              yOffset: 0,
              z: 0.92 + i * 0.055,
            });
          }
        }
      } else if (r < 0.72) {
        const openLane = lanes[Math.floor(Math.random() * 3)];
        for (const l of lanes) {
          if (l !== openLane) {
            const kind = (['low', 'high', 'tall'] as const)[Math.floor(Math.random() * 3)];
            e.obstacles.push({ id: e.nextEntityId++, kind, lane: l, z: 1.0 });
          }
        }
        for (let i = 0; i < 3; i++) {
          e.collectibles.push({
            id: e.nextEntityId++,
            kind: 'coin',
            lane: openLane,
            yOffset: 0,
            z: 0.94 + i * 0.06,
          });
        }
      } else {
        const coinLane = lanes[Math.floor(Math.random() * 3)];
        for (let i = 0; i < 5; i++) {
          e.collectibles.push({
            id: e.nextEntityId++,
            kind: 'coin',
            lane: coinLane,
            yOffset: 0,
            z: 0.88 + i * 0.05,
          });
        }
        if (Math.random() < 0.32) {
          const pLane = lanes.filter((l) => l !== coinLane)[Math.floor(Math.random() * 2)];
          const pKind = (['shield', 'magnet', 'double'] as const)[Math.floor(Math.random() * 3)];
          e.collectibles.push({
            id: e.nextEntityId++,
            kind: pKind,
            lane: pLane,
            yOffset: 0.15,
            z: 1.0,
          });
        }
      }
    };

    const beginCheckpointSlowdown = () => {
      const e = engineRef.current;
      e.quizTurnCount++;

      const shouldId =
        qMode === 'identification' || (qMode === 'mixed' && e.quizTurnCount % 3 === 0);

      const card = pickNextCardRef.current();
      // Remove distant/mid obstacles so the track ahead is calm & focused on the checkpoint
      e.obstacles = e.obstacles.filter((o) => o.z < 0.16);
      e.collectibles = e.collectibles.filter((c) => c.z < 0.25);

      e.transitionState = 'slowing';
      setSlowingBanner(true);

      if (shouldId) {
        e.pendingKind = 'id';
        e.pendingIdCard = card;
        e.idGates = [{ id: e.nextEntityId++, card, z: 0.45 }];
      } else {
        const mcOpts = buildMcOptions(card, HUM_CARDS, 3);
        const distractors = mcOpts.filter((o) => o !== card.answer).slice(0, 2);
        while (distractors.length < 2) distractors.push('Other');
        const lanes = shuffleArray([
          { label: card.answer, isCorrect: true },
          { label: distractors[0], isCorrect: false },
          { label: distractors[1], isCorrect: false },
        ]);
        e.pendingKind = 'quiz';
        e.pendingQuiz = { card, lanes };
        e.quizGates = [{ id: e.nextEntityId++, card, lanes, z: 0.45 }];
      }
    };

    const step = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(320, Math.round(rect.width * dpr));
      const targetH = Math.max(380, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const W = canvas.width;
      const H = canvas.height;
      const e = engineRef.current;
      const isDark = themeRef.current === 'dark';

      // Keep lane & first-person camera glide responsive during Quiz Gate pause too!
      if (phaseRef.current === 'quiz_pause') {
        e.laneX += (e.targetLane - e.laneX) * Math.min(1, dt * 15);
        e.camLaneX += (e.laneX - e.camLaneX) * Math.min(1, dt * 10);
        e.tilt *= Math.pow(0.02, dt);
        e.camPitch += (0 - e.camPitch) * Math.min(1, dt * 10);
      }

      // Only advance world/animations during active playing phase
      if (phaseRef.current === 'playing') {
        const cfg = PACE_CONFIG[pace];
        e.speed = Math.min(cfg.maxSpeed, cfg.baseSpeed + e.worldDist * 0.00026);

        // Handle smooth cinematic checkpoint slowdown & resume transitions
        if (e.transitionState === 'slowing') {
          e.motionFactor = Math.max(0, e.motionFactor - dt * 1.15);
          if (e.motionFactor <= 0.01) {
            e.motionFactor = 0;
            e.transitionState = 'paused_checkpoint';
            e.jumpY = 0;
            e.jumpVy = 0;
            e.slideTimer = 0;
            syncHudFromEngine();
            if (e.pendingKind === 'id' && e.pendingIdCard) {
              openIdChallengeRef.current(e.pendingIdCard, 'checkpoint');
            } else if (e.pendingKind === 'quiz' && e.pendingQuiz) {
              openQuizCheckpointRef.current(e.pendingQuiz.card, e.pendingQuiz.lanes);
            }
          }
        } else if (e.transitionState === 'resuming') {
          e.motionFactor = Math.min(1, e.motionFactor + dt * 1.35);
          if (e.motionFactor >= 0.99) {
            e.motionFactor = 1;
            e.transitionState = 'running';
          }
        }

        if (e.dashBoost > 0) e.dashBoost = Math.max(0, e.dashBoost - dt * 1.5);

        const effectiveSpeed = e.speed * e.motionFactor;
        const dz = effectiveSpeed * dt;
        e.worldDist += effectiveSpeed * dt * 28;
        e.animClock += dt * e.motionFactor;

        // Update wind streaks, peripheral edge lines, and backward air motes scaled by motionFactor
        const fxMult = e.motionFactor * (1 + e.dashBoost * 1.4);
        for (const ws of e.windStreaks) {
          ws.z -= dz * ws.speedMul * (1 + e.dashBoost * 0.9);
          if (ws.z < -0.15) {
            ws.z = 0.95 + Math.random() * 0.12;
            const onLeft = Math.random() < 0.5;
            ws.lane = onLeft ? -0.62 - Math.random() * 0.52 : 2.62 + Math.random() * 0.52;
            ws.yOffset = 0.08 + Math.random() * 0.65;
          }
        }
        for (const el of e.edgeLines) {
          el.phase = (el.phase + dt * el.speedMul * fxMult) % 1;
        }
        for (const am of e.airMotes) {
          am.z -= dz * am.speedMul * (1 + e.dashBoost * 0.8);
          if (am.z < -0.1) {
            am.z = 0.98;
            am.lane = -1.0 + Math.random() * 4.0;
            am.yOffset = 0.05 + Math.random() * 0.7;
          }
        }

        const mult = cfg.mult * (e.doubleLeft > 0 ? 2 : 1) * (1 + Math.min(e.combo, 8) * 0.1);
        e.score += dt * 18 * mult * e.motionFactor;

        if (e.slideTimer > 0) e.slideTimer = Math.max(0, e.slideTimer - dt);
        if (e.invulnTimer > 0) e.invulnTimer = Math.max(0, e.invulnTimer - dt);
        if (e.shakeTimer > 0) e.shakeTimer = Math.max(0, e.shakeTimer - dt);
        if (e.ghostTimer > 0) e.ghostTimer = Math.max(0, e.ghostTimer - dt);
        if (e.stumbleTimer > 0) e.stumbleTimer = Math.max(0, e.stumbleTimer - dt);
        if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
        if (e.magnetLeft > 0) e.magnetLeft = Math.max(0, e.magnetLeft - dt * e.motionFactor);
        if (e.doubleLeft > 0) e.doubleLeft = Math.max(0, e.doubleLeft - dt * e.motionFactor);

        e.laneX += (e.targetLane - e.laneX) * Math.min(1, dt * 16);
        e.camLaneX += (e.laneX - e.camLaneX) * Math.min(1, dt * 10);
        e.tilt *= Math.pow(0.02, dt);

        if (e.jumpY > 0 || e.jumpVy !== 0) {
          e.jumpY += e.jumpVy * dt;
          e.jumpVy -= 13.5 * dt;
          if (e.jumpY <= 0) {
            e.jumpY = 0;
            e.jumpVy = 0;
          }
        }
        const targetPitch = e.slideTimer > 0 ? 0.32 : -e.jumpY * 0.45;
        e.camPitch += (targetPitch - e.camPitch) * Math.min(1, dt * 12);

        // Gentle sparkle trail while moving
        if (e.motionFactor > 0.2 && Math.random() < (e.combo >= 2 ? 0.8 : 0.32)) {
          const sp = project(0.08, e.laneX, W, H);
          const trailColor = isDark
            ? e.combo >= 3
              ? '#22d3ee'
              : '#94a3b8'
            : e.combo >= 3
            ? '#f43f5e'
            : '#f9a8d4';
          e.particles.push({
            x: sp.x + (Math.random() - 0.5) * 14 * dpr,
            y: sp.y - e.jumpY * 55 * dpr + 4 * dpr,
            vx: (Math.random() - 0.5) * 28 * dpr,
            vy: (42 + Math.random() * 48) * dpr,
            life: 0.28,
            maxLife: 0.28,
            color: trailColor,
            size: (2.2 + Math.random() * 2.4) * dpr,
          });
        }

        // Only spawn waves when running normally (not slowing down for checkpoint)
        if (e.transitionState === 'running' || e.transitionState === 'resuming') {
          e.quizCooldown -= dt;
          e.obstacleCooldown -= dt;

          if (e.transitionState === 'running' && e.quizCooldown <= 0) {
            beginCheckpointSlowdown();
            e.quizCooldown = qMode === 'identification' ? 11.5 : 10.5;
          } else if (e.obstacleCooldown <= 0 && e.quizCooldown > 1.4) {
            spawnWave();
            e.obstacleCooldown = Math.max(0.86, 1.52 - (e.speed - cfg.baseSpeed) * 0.72);
          }
        }

        const playerPos = project(0.08, e.laneX, W, H);

        for (const obs of e.obstacles) {
          obs.z -= dz;
          if (!obs.hit && obs.z <= 0.11 && obs.z >= 0.02) {
            if (Math.abs(e.laneX - obs.lane) < 0.42) {
              const cleared =
                (obs.kind === 'low' && e.jumpY > 0.34) ||
                (obs.kind === 'high' && e.slideTimer > 0.05);
              if (!cleared) {
                obs.hit = true;
                if (e.invulnTimer > 0) {
                  // safe
                } else if (e.hasShield) {
                  e.hasShield = false;
                  e.invulnTimer = 1.3;
                  e.shakeTimer = 0.22;
                  e.flashColor = isDark ? '#22d3ee' : '#f472b6';
                  e.flashTimer = 0.2;
                  spawnBurst(playerPos.x, playerPos.y - 30 * dpr, isDark ? '#22d3ee' : '#f472b6', 18);
                  playMeowSfx(soundRef.current, 'shield');
                } else {
                  e.hearts -= 1;
                  e.combo = 0;
                  e.invulnTimer = 1.6;
                  e.shakeTimer = 0.32;
                  e.flashColor = '#ef4444';
                  e.flashTimer = 0.28;
                  spawnBurst(playerPos.x, playerPos.y - 30 * dpr, '#ef4444', 18);
                  playMeowSfx(soundRef.current, 'hit');

                  if (e.hearts <= 0) {
                    if (!e.rescueUsed) {
                      e.rescueUsed = true;
                      e.motionFactor = 0;
                      syncHudFromEngine();
                      openIdChallengeRef.current(pickNextCardRef.current(), 'rescue');
                      break;
                    } else {
                      endRunRef.current();
                      break;
                    }
                  }
                }
              }
            }
          }
        }
        e.obstacles = e.obstacles.filter((o) => o.z > -0.15);

        for (const col of e.collectibles) {
          col.z -= dz;
          if (col.kind === 'coin' && e.magnetLeft > 0 && col.z < 0.52 && col.z > 0.02) {
            col.lane = (col.lane + (e.laneX - col.lane) * Math.min(1, dt * 8)) as 0 | 1 | 2;
          }
          if (!col.collected && col.z <= 0.13 && col.z >= 0.01) {
            const yOk = col.yOffset <= 0.25 || e.jumpY > 0.18;
            if (Math.abs(e.laneX - col.lane) < 0.52 && yOk) {
              col.collected = true;
              const pCol = project(col.z, col.lane, W, H);
              if (col.kind === 'coin') {
                e.coins += 1;
                e.score += Math.round(20 * mult);
                spawnBurst(pCol.x, pCol.y - col.yOffset * 55 * dpr, '#fbbf24', 7);
                playMeowSfx(soundRef.current, 'coin');
              } else if (col.kind === 'shield') {
                e.hasShield = true;
                spawnBurst(pCol.x, pCol.y - 25 * dpr, isDark ? '#22d3ee' : '#f472b6', 14);
                playMeowSfx(soundRef.current, 'powerup');
              } else if (col.kind === 'magnet') {
                e.magnetLeft = 8;
                spawnBurst(pCol.x, pCol.y - 25 * dpr, isDark ? '#38bdf8' : '#ec4899', 14);
                playMeowSfx(soundRef.current, 'powerup');
              } else {
                e.doubleLeft = 9;
                spawnBurst(pCol.x, pCol.y - 25 * dpr, '#fbbf24', 14);
                playMeowSfx(soundRef.current, 'powerup');
              }
            }
          }
        }
        e.collectibles = e.collectibles.filter((c) => !c.collected && c.z > -0.12);

        // Gently bring approaching checkpoint gates forward, and let resolved gates pass smoothly behind Shiro
        for (const gate of e.quizGates) {
          if (gate.passing) {
            gate.z -= dz * 1.15;
            if (gate.passedCorrect && !gate.sparked && gate.z <= 0.11) {
              gate.sparked = true;
              const passScreen = project(0.085, e.laneX, W, H);
              spawnBurst(
                passScreen.x,
                passScreen.y - 24 * dpr,
                isDark ? '#67e8f9' : '#f9a8d4',
                10,
              );
            }
          } else {
            gate.z = Math.max(0.24, gate.z - dz * 0.55);
          }
        }
        e.quizGates = e.quizGates.filter((gate) => !gate.passing || gate.z > -0.15);

        for (const ig of e.idGates) {
          if (ig.passing) {
            ig.z -= dz * 1.15;
            if (ig.passedCorrect && !ig.sparked && ig.z <= 0.11) {
              ig.sparked = true;
              const passScreen = project(0.085, e.laneX, W, H);
              spawnBurst(
                passScreen.x,
                passScreen.y - 24 * dpr,
                isDark ? '#a5f3fc' : '#fbcfe8',
                10,
              );
            }
          } else {
            ig.z = Math.max(0.24, ig.z - dz * 0.55);
          }
        }
        e.idGates = e.idGates.filter((ig) => !ig.passing || ig.z > -0.15);

        for (const p of e.particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
        }
        e.particles = e.particles.filter((p) => p.life > 0);

        hudAcc += dt;
        if (hudAcc >= 0.08) {
          hudAcc = 0;
          syncHudFromEngine();
        }
      }

      // ================= RENDER FIRST-PERSON CURVED SCENE =================
      ctx.save();
      const isCheckpointFrozen =
        phaseRef.current === 'quiz_pause' ||
        phaseRef.current === 'id_challenge' ||
        phaseRef.current === 'rescue' ||
        phaseRef.current === 'paused';

      const isDynamic = runningStyleRef.current === 'dynamic';

      // Subtle camera sway/roll & running stride bob in Dynamic Run; steady & clean in Straight Run
      const camBob = isCheckpointFrozen
        ? 0
        : Math.sin(e.animClock * 16) * (isDynamic ? 1.5 : 0.4) * dpr * e.motionFactor;
      ctx.translate(W * 0.5, H * 0.72 + camBob);
      ctx.rotate(-e.tilt * (isDynamic ? 0.036 : 0.008));
      ctx.translate(-W * 0.5, -H * 0.72);

      if (e.shakeTimer > 0 && phaseRef.current === 'playing') {
        const mag = 5 * dpr * (e.shakeTimer / 0.3);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const horizonY = H * (isDynamic ? 0.29 : 0.31) + (isDynamic ? e.camPitch : 0) * H * 0.04;
      const horizonEdgeY = isDynamic ? horizonY + 24 * dpr : horizonY;
      const horizonPeakY = isDynamic ? horizonY - 18 * dpr : horizonY;

      // Rebuild static sky/ground/trackbed gradients only when size or theme changes
      if (!gradCache || gradCache.w !== W || gradCache.h !== H || gradCache.isDark !== isDark) {
        const sky = ctx.createLinearGradient(0, 0, 0, horizonEdgeY + 10 * dpr);
        const ground = ctx.createLinearGradient(0, horizonPeakY, 0, H);
        const bed = ctx.createLinearGradient(0, horizonPeakY, 0, H);
        if (isDark) {
          sky.addColorStop(0, '#091428');
          sky.addColorStop(0.55, '#102446');
          sky.addColorStop(1, '#1b3864');
          ground.addColorStop(0, '#132038');
          ground.addColorStop(1, '#091121');
          bed.addColorStop(0, '#1e2c46');
          bed.addColorStop(1, '#162238');
        } else {
          sky.addColorStop(0, '#ffd6e6');
          sky.addColorStop(0.55, '#ffe8f1');
          sky.addColorStop(1, '#fff6fa');
          ground.addColorStop(0, '#fce7f3');
          ground.addColorStop(1, '#fbcfe8');
          bed.addColorStop(0, '#f3e5ee');
          bed.addColorStop(1, '#e7d2e0');
        }
        gradCache = { w: W, h: H, isDark, sky, ground, bed };
      }

      // 1. Sky backdrop (cached gradient)
      ctx.fillStyle = gradCache.sky;
      ctx.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);

      // 2. Twinkling stars (frozen cleanly when checkpoint paused!)
      for (const st of STARS) {
        const twinkle = isCheckpointFrozen
          ? 0.85
          : 0.65 + 0.35 * Math.sin(e.animClock * 2.4 + st.phase);
        const sx = st.x * W;
        const sy = st.y * H;
        const sr = st.r * dpr * twinkle;
        ctx.fillStyle = isDark
          ? `rgba(226, 232, 240, ${0.7 + 0.3 * twinkle})`
          : `rgba(255, 255, 255, ${0.75 + 0.25 * twinkle})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr * 1.4);
        ctx.lineTo(sx + sr * 0.45, sy - sr * 0.45);
        ctx.lineTo(sx + sr * 1.4, sy);
        ctx.lineTo(sx + sr * 0.45, sy + sr * 0.45);
        ctx.lineTo(sx, sy + sr * 1.4);
        ctx.lineTo(sx - sr * 0.45, sy + sr * 0.45);
        ctx.lineTo(sx - sr * 1.4, sy);
        ctx.lineTo(sx - sr * 0.45, sy - sr * 0.45);
        ctx.closePath();
        ctx.fill();
      }

      // 3. Curved skyline silhouettes resting along the rounded horizon
      ctx.fillStyle = isDark ? '#122240' : '#f7bfd5';
      const towers = [48, 72, 36, 94, 42, 30, 38, 86, 54, 40];
      const tw = W / towers.length;
      towers.forEach((th, idx) => {
        const u = (idx + 0.5) / towers.length;
        const archY = horizonEdgeY - 4 * u * (1 - u) * (horizonEdgeY - horizonPeakY);
        ctx.fillRect(idx * tw, archY - th * dpr * 0.68, tw * 0.96, th * dpr * 0.9);
      });

      // 4. Curved rounded horizon ground (non-flat dome arc)
      ctx.fillStyle = gradCache.ground;
      ctx.beginPath();
      ctx.moveTo(-W * 0.1, horizonEdgeY);
      ctx.quadraticCurveTo(W * 0.5, horizonPeakY, W * 1.1, horizonEdgeY);
      ctx.lineTo(W * 1.1, H * 1.15);
      ctx.lineTo(-W * 0.1, H * 1.15);
      ctx.closePath();
      ctx.fill();

      // 5. Curved Perspective 3-Lane Trackbed (segmented curve into the distance)
      const curveSegs = 8;
      ctx.beginPath();
      for (let i = 0; i <= curveSegs; i++) {
        const z = 1.0 - i / curveSegs;
        const pt = project(z, -0.52, W, H);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      for (let i = curveSegs; i >= 0; i--) {
        const z = 1.0 - i / curveSegs;
        const pt = project(z, 2.52, W, H);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fillStyle = gradCache.bed;
      ctx.fill();

      // Active target lane curved highlight
      ctx.beginPath();
      for (let i = 0; i <= curveSegs; i++) {
        const z = 1.0 - i / curveSegs;
        const pt = project(z, e.targetLane - 0.45, W, H);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      for (let i = curveSegs; i >= 0; i--) {
        const z = 1.0 - i / curveSegs;
        const pt = project(z, e.targetLane + 0.45, W, H);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(34, 211, 238, 0.11)' : 'rgba(244, 114, 182, 0.18)';
      ctx.fill();

      // 6. Arcade Running Track Markers, Forward Chevrons & Milestone Posts (no train rails!)
      const scrollPhase = (e.worldDist * 0.052) % 1;
      for (let i = 0; i < 16; i++) {
        const z = 1.0 - (i + scrollPhase) / 16;
        if (z < 0 || z > 1) continue;

        // Subtle forward running chevrons in center lane + dashed lane markers
        if (i % 2 === 0) {
          const pMid = project(z, 1, W, H);
          const cw = pMid.trackHalf * 0.16;
          const ch = 7 * pMid.scale * dpr;
          ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.22)' : 'rgba(244, 114, 182, 0.26)';
          ctx.lineWidth = Math.max(1, 2 * pMid.scale * dpr);
          ctx.beginPath();
          ctx.moveTo(pMid.x - cw, pMid.y + ch * 0.5);
          ctx.lineTo(pMid.x, pMid.y - ch * 0.5);
          ctx.lineTo(pMid.x + cw, pMid.y + ch * 0.5);
          ctx.stroke();
        }

        // Dashed lane divider stripes between Left/Middle/Right running lanes
        for (const divLane of [0.5, 1.5]) {
          const zNext = Math.max(0, z - 0.032);
          const p0 = project(z, divLane, W, H);
          const p1 = project(zNext, divLane, W, H);
          ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.45)' : 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = Math.max(1.2, 3 * p0.scale * dpr);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }

        // Study Progress Markers along alternating sides
        if (i % 5 === 1 && z > 0.12 && z < 0.88) {
          const sideLane = i % 2 === 0 ? -0.78 : 2.78;
          const mp = project(z, sideLane, W, H);
          const postH = 26 * mp.scale * dpr;
          const signW = 24 * mp.scale * dpr;
          const signH = 14 * mp.scale * dpr;
          ctx.fillStyle = isDark ? '#475569' : '#cbd5e1';
          ctx.fillRect(mp.x - 1.5 * mp.scale * dpr, mp.y - postH, 3 * mp.scale * dpr, postH);
          ctx.fillStyle = isDark ? '#0e7490' : '#f472b6';
          ctx.beginPath();
          ctx.roundRect(mp.x - signW / 2, mp.y - postH - signH * 0.5, signW, signH, 3 * mp.scale * dpr);
          ctx.fill();
          if (mp.scale > 0.32) {
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.max(7, Math.round(8.5 * mp.scale * dpr))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const milestoneM = Math.max(25, Math.round((e.worldDist + z * 30) / 25) * 25);
            ctx.fillText(`${milestoneM}m`, mp.x, mp.y - postH);
          }
        }
      }

      // 7. Outer Track Curb Borders (smooth stylized running track edges)
      for (const edgeLane of [-0.52, 2.52]) {
        ctx.strokeStyle = isDark ? '#22d3ee' : '#f472b6';
        ctx.lineWidth = Math.max(2, 4.5 * dpr);
        ctx.beginPath();
        for (let i = 0; i <= curveSegs; i++) {
          const z = 1.0 - i / curveSegs;
          const pt = project(z, edgeLane, W, H);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.7)' : 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = Math.max(1, 1.5 * dpr);
        ctx.beginPath();
        for (let i = 0; i <= curveSegs; i++) {
          const z = 1.0 - i / curveSegs;
          const pt = project(z, edgeLane, W, H);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // 8. Entities
      type DrawItem = { z: number; draw: () => void };
      const drawList: DrawItem[] = [];

      for (const col of e.collectibles) {
        drawList.push({
          z: col.z,
          draw: () => {
            const p = project(col.z, col.lane, W, H);
            const r = 12 * p.scale * dpr;
            const cy = p.y - (16 + col.yOffset * 58) * p.scale * dpr;
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();

            if (col.kind === 'coin') {
              // Knowledge Star Token
              const spin = isCheckpointFrozen
                ? 0.9
                : 0.65 + 0.35 * Math.abs(Math.sin(e.animClock * 8 + col.id));
              ctx.fillStyle = '#fde047';
              ctx.strokeStyle = '#eab308';
              ctx.lineWidth = Math.max(1, 2 * p.scale * dpr);
              ctx.beginPath();
              ctx.ellipse(p.x, cy, r * spin, r, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              if (spin > 0.55) {
                ctx.fillStyle = '#92400e';
                ctx.font = `bold ${Math.max(7, Math.round(11 * p.scale * dpr))}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('★', p.x, cy + 0.5 * dpr);
              }
            } else {
              const bg =
                col.kind === 'shield'
                  ? isDark
                    ? '#22d3ee'
                    : '#f472b6'
                  : col.kind === 'magnet'
                  ? isDark
                    ? '#38bdf8'
                    : '#ec4899'
                  : '#fbbf24';
              const txt = col.kind === 'shield' ? '🛡' : col.kind === 'magnet' ? '🧲' : '2×';
              ctx.fillStyle = bg;
              ctx.beginPath();
              ctx.arc(p.x, cy, r * 1.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = Math.max(1, 2 * p.scale * dpr);
              ctx.stroke();
              ctx.fillStyle = '#0f172a';
              ctx.font = `bold ${Math.max(9, Math.round(13 * p.scale * dpr))}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(txt, p.x, cy + 1 * dpr);
            }
          },
        });
      }

      for (const obs of e.obstacles) {
        drawList.push({
          z: obs.z,
          draw: () => {
            const p = project(obs.z, obs.lane, W, H);
            const laneW = p.trackHalf * 0.56;
            if (obs.kind === 'low') {
              drawStudyHurdle(p.x, p.y, laneW, 44 * p.scale * dpr, p.scale, dpr, false, isDark);
            } else if (obs.kind === 'high') {
              drawStudyHurdle(p.x, p.y, laneW * 1.02, 44 * p.scale * dpr, p.scale, dpr, true, isDark);
            } else {
              drawKnowledgeBarrier(p.x, p.y, laneW * 1.04, 102 * p.scale * dpr, p.scale, dpr, isDark);
            }
          },
        });
      }

      for (const gate of e.quizGates) {
        drawList.push({
          z: gate.z,
          draw: () => {
            const laneColors = isDark
              ? ['#22d3ee', '#38bdf8', '#14b8a6']
              : ['#f43f5e', '#ec4899', '#fb7185'];
            const laneLetters = ['A', 'B', 'C'];
            const gateFade = gate.passing && gate.z < 0.04 ? Math.max(0.15, (gate.z + 0.15) / 0.19) : 1;
            ctx.save();
            ctx.globalAlpha = gateFade;
            gate.lanes.forEach((laneObj, idx) => {
              const p = project(gate.z, idx, W, H);
              const gw = p.trackHalf * 0.58;
              const gh = 92 * p.scale * dpr;
              const isHighlighted = e.targetLane === idx;
              const isGhostLane = gate.passing && gate.passedCorrect && laneObj.isCorrect;
              const color = laneColors[idx];

              // Glowing Floating Answer Gate Panel on the track (stays visible as Shiro phases through!)
              ctx.fillStyle = isGhostLane
                ? isDark
                  ? 'rgba(103, 232, 249, 0.30)'
                  : 'rgba(249, 168, 212, 0.32)'
                : isHighlighted
                  ? isDark
                    ? 'rgba(34, 211, 238, 0.36)'
                    : 'rgba(244, 63, 94, 0.30)'
                  : `${color}20`;
              ctx.strokeStyle = isGhostLane
                ? isDark
                  ? '#a5f3fc'
                  : '#fbcfe8'
                : isHighlighted
                  ? isDark
                    ? '#fde047'
                    : '#ffffff'
                  : color;
              ctx.lineWidth = Math.max(2, (isHighlighted || isGhostLane ? 4.5 : 2.5) * p.scale * dpr);
              ctx.beginPath();
              ctx.roundRect(p.x - gw / 2, p.y - gh, gw, gh, 10 * p.scale * dpr);
              ctx.fill();
              ctx.stroke();

              const pillR = Math.max(9, 15 * p.scale * dpr);
              ctx.fillStyle = isHighlighted ? (isDark ? '#fde047' : '#be123c') : color;
              ctx.beginPath();
              ctx.arc(p.x, p.y - gh * 0.65, pillR, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = isHighlighted
                ? isDark
                  ? '#0f172a'
                  : '#ffffff'
                : isDark
                ? '#0f172a'
                : '#ffffff';
              ctx.font = `bold ${Math.max(9, Math.round(14 * p.scale * dpr))}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(laneLetters[idx], p.x, p.y - gh * 0.65);

              // Short Floating Answer Label inside the 3D Answer Gate
              const shortLabel =
                laneObj.label.length > 14
                  ? `${laneObj.label.slice(0, 13)}…`
                  : laneObj.label;
              ctx.fillStyle = isDark ? '#f8fafc' : '#881337';
              ctx.font = `bold ${Math.max(8, Math.round(10.5 * p.scale * dpr))}px sans-serif`;
              ctx.fillText(shortLabel, p.x, p.y - gh * 0.28);

              if (isHighlighted && phaseRef.current === 'quiz_pause') {
                ctx.fillStyle = isDark ? '#fde047' : '#be123c';
                ctx.font = `bold ${Math.max(7, Math.round(8.5 * p.scale * dpr))}px sans-serif`;
                ctx.fillText('SELECTED', p.x, p.y - gh - 9 * p.scale * dpr);
              }
            });
            ctx.restore();
          },
        });
      }

      for (const ig of e.idGates) {
        drawList.push({
          z: ig.z,
          draw: () => {
            const pL = project(ig.z, -0.45, W, H);
            const pR = project(ig.z, 2.45, W, H);
            const gh = 90 * pL.scale * dpr;
            const gateFade = ig.passing && ig.z < 0.04 ? Math.max(0.15, (ig.z + 0.15) / 0.19) : 1;
            const accent = ig.passing && ig.passedCorrect
              ? isDark
                ? '#67e8f9'
                : '#f9a8d4'
              : isDark
                ? '#22d3ee'
                : '#f43f5e';
            ctx.save();
            ctx.globalAlpha = gateFade;
            ctx.fillStyle = isDark ? 'rgba(34, 211, 238, 0.22)' : 'rgba(244, 63, 94, 0.22)';
            ctx.strokeStyle = accent;
            ctx.lineWidth = Math.max(2, 3 * pL.scale * dpr);
            ctx.beginPath();
            ctx.roundRect(pL.x, pL.y - gh, pR.x - pL.x, gh, 8 * pL.scale * dpr);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isDark ? '#e0f2fe' : '#881337';
            ctx.font = `bold ${Math.max(10, Math.round(15 * pL.scale * dpr))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🐾 KNOWLEDGE CHECKPOINT 🐾', (pL.x + pR.x) / 2, pL.y - gh * 0.52);
            ctx.restore();
          },
        });
      }

      drawList.sort((a, b) => b.z - a.z);
      for (const item of drawList) item.draw();

      // 9. Particles
      for (const p of e.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 9B. Wind Streaks & Air Motes (gradually slow & fade to zero during checkpoint reveal!)
      const fxOpacity = isCheckpointFrozen ? 0 : Math.min(1, e.motionFactor * (0.85 + e.dashBoost * 0.7));
      if (fxOpacity > 0.02) {
        // Trackside wind streaks rushing backward relative to the runner
        for (const ws of e.windStreaks) {
          const zStart = Math.min(1.02, ws.z + ws.len * (0.7 + e.dashBoost * 0.6));
          const zEnd = Math.max(-0.15, ws.z);
          if (zEnd > 1.0 || zStart < -0.1) continue;
          const p0 = project(zStart, ws.lane, W, H);
          const p1 = project(zEnd, ws.lane, W, H);
          const y0 = p0.y - ws.yOffset * 68 * p0.scale * dpr;
          const y1 = p1.y - ws.yOffset * 68 * p1.scale * dpr;
          ctx.strokeStyle = isDark
            ? `rgba(103, 232, 249, ${ws.alpha * fxOpacity})`
            : `rgba(255, 255, 255, ${ws.alpha * 1.15 * fxOpacity})`;
          ctx.lineWidth = Math.max(1, 2.2 * p1.scale * dpr);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.x, y0);
          ctx.lineTo(p1.x, y1);
          ctx.stroke();
        }

        // Small backward-traveling air motes
        for (const am of e.airMotes) {
          if (am.z < 0 || am.z > 1) continue;
          const pa = project(am.z, am.lane, W, H);
          const ay = pa.y - am.yOffset * 70 * pa.scale * dpr;
          ctx.fillStyle = isDark
            ? `rgba(226, 232, 240, ${0.42 * fxOpacity})`
            : `rgba(244, 114, 182, ${0.38 * fxOpacity})`;
          ctx.beginPath();
          ctx.arc(pa.x, ay, am.size * pa.scale * dpr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Anime-style peripheral edge speed lines radiating toward the vanishing point (zero-alloc strokes)
        const vX = W * 0.5;
        const vY = horizonY;
        ctx.strokeStyle = isDark
          ? `rgba(34, 211, 238, ${0.34 * fxOpacity})`
          : `rgba(244, 114, 182, ${0.34 * fxOpacity})`;
        ctx.lineWidth = (1.5 + e.dashBoost * 1.3) * dpr;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const el of e.edgeLines) {
          const outerX = el.side === 'left' ? 0 : W;
          const outerY = el.yFrac * H;
          const dx = vX - outerX;
          const dy = vY - outerY;
          const t0 = el.phase * 0.22;
          const t1 = t0 + el.lengthFrac * (0.75 + e.dashBoost * 0.9);
          ctx.moveTo(outerX + dx * t0, outerY + dy * t0);
          ctx.lineTo(outerX + dx * t1, outerY + dy * t1);
        }
        ctx.stroke();
      }

      // 10. Shiro Running Character (expressive running stride + lane-hop arc in lower-middle!)
      const sp = project(0.085, e.laneX, W, H);
      const laneHop = Math.sin(Math.min(1, Math.abs(e.targetLane - e.laneX)) * Math.PI) * 14 * dpr;
      const jumpPx = e.jumpY * 64 * dpr + laneHop;
      const isSliding = e.slideTimer > 0;
      const blinkHide =
        !isCheckpointFrozen && e.invulnTimer > 0 && Math.floor(e.invulnTimer * 14) % 2 === 1;
      const runCycle = isCheckpointFrozen ? 0 : Math.sin(e.animClock * 17);

      const shadowScale = Math.max(0.45, 1 - (e.jumpY + laneHop / (90 * dpr)) * 0.45);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y + 4 * dpr, 22 * shadowScale * dpr, 7 * shadowScale * dpr, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!blinkHide) {
        const ghostActive = e.ghostTimer > 0;
        const stumbleActive = e.stumbleTimer > 0;
        const stumbleWobble = stumbleActive ? Math.sin(e.stumbleTimer * 28) * 0.22 : 0;
        const stumbleHop = stumbleActive ? Math.abs(Math.sin(e.stumbleTimer * 18)) * 9 * dpr : 0;
        const bob = isSliding || isCheckpointFrozen ? 0 : Math.abs(runCycle) * 4.2 * dpr;
        const bodyH = (isSliding ? 20 : 34) * dpr;
        const bodyW = (isSliding ? 28 : 24) * dpr;
        const headR = (isSliding ? 14 : 16) * dpr;
        const headY = -bodyH - headR * 0.62 - bob;

        const drawShiroBody = (alpha = 1, tintGhost = false) => {
          ctx.save();
          if (alpha < 1) {
            ctx.globalAlpha = alpha;
          }

          if (tintGhost) {
            ctx.strokeStyle = isDark ? 'rgba(103, 232, 249, 0.72)' : 'rgba(244, 114, 182, 0.66)';
            ctx.fillStyle = isDark ? 'rgba(165, 243, 252, 0.22)' : 'rgba(251, 207, 232, 0.30)';
            ctx.lineWidth = 2.4 * dpr;
            ctx.beginPath();
            ctx.ellipse(0, -bodyH * 0.78 - bob, bodyW * 0.9, bodyH * 0.95, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          if (!isSliding) {
            // Grounded running hind & side paws
            ctx.fillStyle = tintGhost ? (isDark ? '#a5f3fc' : '#fbcfe8') : '#e2e8f0';
            ctx.beginPath();
            ctx.ellipse(-7 * dpr, -1.5 * dpr + runCycle * 5.5 * dpr, 5.5 * dpr, 7.5 * dpr, 0, 0, Math.PI * 2);
            ctx.ellipse(7 * dpr, -1.5 * dpr - runCycle * 5.5 * dpr, 5.5 * dpr, 7.5 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cute swinging front paws visible at Shiro's sides while running
            ctx.fillStyle = tintGhost ? (isDark ? '#cffafe' : '#fdf2f8') : '#ffffff';
            ctx.beginPath();
            ctx.ellipse(-12 * dpr, -bodyH * 0.48 - bob - runCycle * 4 * dpr, 4 * dpr, 5.5 * dpr, 0.2, 0, Math.PI * 2);
            ctx.ellipse(12 * dpr, -bodyH * 0.48 - bob + runCycle * 4 * dpr, 4 * dpr, 5.5 * dpr, -0.2, 0, Math.PI * 2);
            ctx.fill();
          }

          const torsoGrad = ctx.createRadialGradient(-3 * dpr, -bodyH * 0.6, 2 * dpr, 0, -bodyH * 0.5, 22 * dpr);
          torsoGrad.addColorStop(0, '#ffffff');
          torsoGrad.addColorStop(1, tintGhost ? (isDark ? '#67e8f9' : '#f9a8d4') : '#dbeafe');
          ctx.fillStyle = torsoGrad;
          ctx.beginPath();
          ctx.ellipse(0, -bodyH * 0.52 - bob, bodyW * 0.52, bodyH * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();

          const tailSway = isCheckpointFrozen ? 3 * dpr : Math.sin(e.animClock * 13) * 6 * dpr;
          ctx.strokeStyle = tintGhost ? (isDark ? '#cffafe' : '#fce7f3') : '#ffffff';
          ctx.lineWidth = 6 * dpr;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -bodyH * 0.35 - bob);
          ctx.quadraticCurveTo(tailSway * 0.8, -bodyH * 0.58 - bob, tailSway, -bodyH * 0.82 - bob);
          ctx.stroke();

          ctx.fillStyle = tintGhost ? (isDark ? '#ecfeff' : '#fdf2f8') : '#ffffff';
          ctx.beginPath();
          ctx.moveTo(-headR * 0.88, headY - headR * 0.25);
          ctx.lineTo(-headR * 0.92, headY - headR * 1.28);
          ctx.lineTo(-headR * 0.18, headY - headR * 0.72);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(headR * 0.88, headY - headR * 0.25);
          ctx.lineTo(headR * 0.92, headY - headR * 1.28);
          ctx.lineTo(headR * 0.18, headY - headR * 0.72);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = isDark ? '#bae6fd' : '#fbcfe8';
          ctx.beginPath();
          ctx.moveTo(-headR * 0.76, headY - headR * 0.45);
          ctx.lineTo(-headR * 0.8, headY - headR * 1.05);
          ctx.lineTo(-headR * 0.36, headY - headR * 0.72);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(headR * 0.76, headY - headR * 0.45);
          ctx.lineTo(headR * 0.8, headY - headR * 1.05);
          ctx.lineTo(headR * 0.36, headY - headR * 0.72);
          ctx.closePath();
          ctx.fill();

          const headGrad = ctx.createRadialGradient(-4 * dpr, headY - 4 * dpr, 2 * dpr, 0, headY, headR * 1.15);
          headGrad.addColorStop(0, '#ffffff');
          headGrad.addColorStop(1, tintGhost ? (isDark ? '#a5f3fc' : '#fbcfe8') : '#cbd5e1');
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(0, headY, headR, 0, Math.PI * 2);
          ctx.fill();

          // Collar matches active theme (rose-pink in Light Mode, cool cyan in Dark Mode)
          ctx.strokeStyle = isDark ? '#22d3ee' : '#f472b6';
          ctx.lineWidth = 3 * dpr;
          ctx.beginPath();
          ctx.arc(0, headY + headR * 0.82, headR * 0.55, 0.2, Math.PI - 0.2);
          ctx.stroke();

          ctx.restore();
        };

        // 2 translucent trailing ghost silhouettes behind Shiro during Ghost Pass
        if (ghostActive) {
          const ghostFade = Math.min(1, e.ghostTimer / 0.35);
          for (let g = 2; g >= 1; g -= 1) {
            ctx.save();
            ctx.translate(sp.x - e.tilt * g * 10 * dpr, sp.y - jumpPx + g * 11 * dpr);
            ctx.rotate(e.tilt * 0.22);
            ctx.scale(1 + g * 0.04, 1 + g * 0.03);
            drawShiroBody((0.28 / g) * ghostFade, true);
            ctx.restore();
          }
        }

        ctx.save();
        ctx.translate(sp.x, sp.y - jumpPx - stumbleHop);
        ctx.rotate(e.tilt * 0.28 + stumbleWobble);

        drawShiroBody(ghostActive ? 0.58 : 1, ghostActive);

        if (e.hasShield) {
          ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.9)' : 'rgba(244, 114, 182, 0.9)';
          ctx.fillStyle = isDark ? 'rgba(34, 211, 238, 0.14)' : 'rgba(244, 114, 182, 0.14)';
          ctx.lineWidth = 2.5 * dpr;
          ctx.beginPath();
          ctx.arc(0, -bodyH * 0.75 - bob, 38 * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Funny startled/confused cat reaction bubble ("mrrp?") on wrong answer
        if (stumbleActive) {
          const bubbleAlpha = Math.min(1, e.stumbleTimer / 0.25);
          ctx.save();
          ctx.globalAlpha = bubbleAlpha;
          const bx = 28 * dpr;
          const by = headY - headR * 1.45;
          const bw = 54 * dpr;
          const bh = 22 * dpr;
          ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
          ctx.strokeStyle = isDark ? '#38bdf8' : '#f43f5e';
          ctx.lineWidth = 1.6 * dpr;
          ctx.beginPath();
          ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 9 * dpr);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isDark ? '#e0f2fe' : '#be123c';
          ctx.font = `700 ${Math.round(10 * dpr)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('mrrp?', bx, by);
          ctx.restore();
        }
        ctx.restore();
      }

      // 11. Subtle cinematic slow-motion vignette during checkpoint approach
      if (e.transitionState === 'slowing' && phaseRef.current === 'playing') {
        const dimAlpha = (1 - e.motionFactor) * 0.32;
        if (dimAlpha > 0.01) {
          const vig = ctx.createRadialGradient(
            W * 0.5,
            H * 0.55,
            W * 0.14,
            W * 0.5,
            H * 0.55,
            W * 0.72
          );
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(
            1,
            isDark
              ? `rgba(4, 10, 23, ${dimAlpha * 1.4})`
              : `rgba(131, 24, 67, ${dimAlpha * 0.85})`
          );
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, W, H);
        }
      }

      if (e.flashTimer > 0 && e.flashColor && phaseRef.current === 'playing') {
        ctx.fillStyle = e.flashColor;
        ctx.globalAlpha = Math.min(0.25, e.flashTimer);
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isStageActive, pace, qMode, spawnBurst, syncHudFromEngine]);

  const handleTouchStart = (ev: React.TouchEvent<HTMLElement>) => {
    const t = ev.touches[0];
    if (!t) return;
    engineRef.current.touchStartX = t.clientX;
    engineRef.current.touchStartY = t.clientY;
  };

  const handleTouchEnd = (ev: React.TouchEvent<HTMLElement>) => {
    const e = engineRef.current;
    if (e.touchStartX === null || e.touchStartY === null) return;
    const t = ev.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - e.touchStartX;
    const dy = t.clientY - e.touchStartY;
    e.touchStartX = null;
    e.touchStartY = null;

    if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
    if (phaseRef.current === 'quiz_pause' && quizCheckpoint) {
      if (Math.abs(dx) > Math.abs(dy)) {
        moveLane(dx > 0 ? 1 : -1);
      } else if (dy < -14) {
        if (quizCheckpoint.selectedLane === null) {
          handleSelectQuizChoice(quizCheckpoint.highlightedLane);
        } else {
          handleContinueAfterQuizGate();
        }
      }
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      moveLane(dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) triggerJump();
      else triggerSlide();
    }
  };

  const accuracyPct =
    hud.quizTotal > 0 ? Math.round((hud.quizCorrect / hud.quizTotal) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Lobby */}
      {phase === 'lobby' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-5 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none lg:col-span-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-rose-600 dark:border-cyan-400/25 dark:bg-cyan-500/15 dark:text-cyan-300">
                <Cat className="h-3.5 w-3.5" />
                <span>MEOW REVIEWER · Subway Runner</span>
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-stone-800 dark:text-white">
                Shiro Track Surf &amp; Learning Checkpoints
              </h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">
                Dash along the curved sky-track dodging study hurdles &amp; locked knowledge barriers—at each Quiz Gate, swipe Left or Right into the matching answer lane!
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="meow-surf-topic"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400"
              >
                HUM-101 Topic Pool ({eligiblePool.length} cards)
              </label>
              <select
                id="meow-surf-topic"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="w-full rounded-xl border border-pink-200 bg-[#fff9fb] px-3.5 py-2.5 text-sm text-stone-800 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:focus:border-cyan-400"
              >
                <option value="all">All HUM-101 Topics ({HUM_CARDS.length} items)</option>
                {HUM_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              {mistakeCount > 0 && (
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-200">
                  <input
                    type="checkbox"
                    checked={mistakesOnly}
                    onChange={(e) => setMistakesOnly(e.target.checked)}
                    className="h-4 w-4 rounded accent-rose-500 dark:accent-cyan-400"
                  />
                  <span>Practice missed items only ({mistakeCount} missed)</span>
                </label>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                Checkpoint Mode
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  {
                    id: 'mixed' as const,
                    title: 'Mixed (Gates + ID)',
                    desc: 'Paused 3-option Quiz Gates & Identification checkpoints',
                  },
                  {
                    id: 'gates' as const,
                    title: 'Quiz Checkpoints',
                    desc: 'Runner pauses gently at each 3-choice Quiz Gate',
                  },
                  {
                    id: 'identification' as const,
                    title: 'Identification Rush',
                    desc: 'Paused typed Identification gates that grant Shields',
                  },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setQMode(m.id)}
                    className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                      qMode === m.id
                        ? 'border-rose-400 bg-pink-50 text-stone-800 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-white'
                        : 'border-pink-200/70 bg-[#fff9fb] text-stone-600 hover:border-pink-300 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-cyan-400/50'
                    }`}
                  >
                    <p className="text-sm font-bold">{m.title}</p>
                    <p className="mt-1 text-xs opacity-80">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                Running Style
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => toggleRunningStyle('straight')}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    runningStyle === 'straight'
                      ? 'border-pink-400 bg-pink-50 text-stone-800 ring-2 ring-pink-300/50 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-white dark:ring-cyan-400/35'
                      : 'border-pink-200/70 bg-[#fff9fb] text-stone-600 hover:border-pink-300 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-cyan-400/50'
                  }`}
                >
                  <p className="text-sm font-bold text-rose-600 dark:text-cyan-300">
                    Mode A — Straight Run
                  </p>
                  <p className="mt-1 text-xs opacity-85">
                    Forward-facing classic runner track with minimal sway &amp; steady camera.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => toggleRunningStyle('dynamic')}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    runningStyle === 'dynamic'
                      ? 'border-sky-400 bg-sky-50/70 text-stone-800 ring-2 ring-sky-300/50 dark:border-teal-400 dark:bg-teal-500/20 dark:text-white dark:ring-teal-400/35'
                      : 'border-pink-200/70 bg-[#fff9fb] text-stone-600 hover:border-pink-300 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-cyan-400/50'
                  }`}
                >
                  <p className="text-sm font-bold text-sky-600 dark:text-teal-300">
                    Mode B — Dynamic Run (Arcade POV)
                  </p>
                  <p className="mt-1 text-xs opacity-85">
                    Curved track, rounded horizon, playful sway &amp; expressive Shiro running motion.
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                Runner Pace
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {(['chill', 'arcade', 'turbo'] as const).map((sp) => {
                  const cfg = PACE_CONFIG[sp];
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setPace(sp)}
                      className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                        pace === sp
                          ? 'border-rose-400 bg-pink-50 text-stone-800 dark:border-teal-400 dark:bg-teal-500/20 dark:text-white'
                          : 'border-pink-200/70 bg-[#fff9fb] text-stone-600 hover:border-pink-300 dark:border-slate-700 dark:bg-[#081022] dark:text-slate-300 dark:hover:border-cyan-400/50'
                      }`}
                    >
                      <p className="text-sm font-bold">{cfg.label}</p>
                      <p className="mt-1 text-xs opacity-80">{cfg.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {hasPausedRun && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/80 bg-rose-50/90 p-3.5 dark:border-cyan-400/35 dark:bg-cyan-500/10">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-rose-600 dark:text-cyan-300">
                    Saved Active Run
                  </p>
                  <p className="text-sm font-bold text-stone-800 dark:text-white">
                    {hud.score.toLocaleString()} pts · {hud.distance}m · {hud.hearts}/{hud.maxHearts} hearts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resumeSavedRun}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume Run</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={startRun}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-400 to-pink-500 px-6 py-3.5 text-base font-extrabold text-white shadow-md shadow-pink-200 transition hover:brightness-105 cursor-pointer dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950 dark:shadow-cyan-950/50"
            >
              <Play className="h-5 w-5" />
              <span>{hasPausedRun ? 'New Run With Shiro!' : 'Run With Shiro!'}</span>
            </button>
          </div>

          {/* Records + Controls */}
          <div className="space-y-4">
            <div className="rounded-3xl border border-pink-200/80 bg-white p-5 shadow-sm shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
              <div className="flex items-center gap-2 text-amber-500 dark:text-cyan-300">
                <Trophy className="h-5 w-5" />
                <h3 className="text-base font-bold text-stone-800 dark:text-white">
                  MEOW Surf Records
                </h3>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#fff8fb] p-3 dark:bg-[#081022]">
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">High Score</p>
                  <p className="mt-0.5 text-lg font-bold text-stone-800 dark:text-white">
                    {surfBest.highScore.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#fff8fb] p-3 dark:bg-[#081022]">
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">Best Distance</p>
                  <p className="mt-0.5 text-lg font-bold text-rose-600 dark:text-cyan-300">
                    {surfBest.bestDistance}m
                  </p>
                </div>
                <div className="rounded-2xl bg-[#fff8fb] p-3 dark:bg-[#081022]">
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">Best Streak</p>
                  <p className="mt-0.5 text-lg font-bold text-rose-500 dark:text-teal-300">
                    {surfBest.bestCombo}×
                  </p>
                </div>
                <div className="rounded-2xl bg-[#fff8fb] p-3 dark:bg-[#081022]">
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">Total Coins</p>
                  <p className="mt-0.5 text-lg font-bold text-amber-600 dark:text-amber-300">
                    {surfBest.totalCoins}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-pink-200/80 bg-white p-5 text-xs text-stone-600 shadow-sm shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:text-slate-300 dark:shadow-none">
              <h3 className="text-sm font-bold text-stone-800 dark:text-white">
                Swipe &amp; Key Controls
              </h3>
              <ul className="mt-3 space-y-2">
                <li>
                  <strong className="text-rose-600 dark:text-cyan-300">Swipe Left / Right</strong> (or ← / → / A / D): Switch lanes
                </li>
                <li>
                  <strong className="text-rose-600 dark:text-cyan-300">Swipe Up</strong> (or ↑ / W / Space): Leap over chevron barriers
                </li>
                <li>
                  <strong className="text-rose-600 dark:text-cyan-300">Swipe Down</strong> (or ↓ / S): Duck overhead signs &amp; fast-fall
                </li>
                <li>
                  <strong className="text-stone-800 dark:text-white">Quiz Gates:</strong> Automatically slow down &amp; pause so you can answer calmly without rush!
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Immersive Fullscreen Game Stage Shell (non-hidden wrapper so requestFullscreen succeeds synchronously on click) */}
      <div
        ref={stageShellRef}
        className={
          isStageActive
            ? 'animate-meow-stage-in fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#fff6fa] select-none touch-none overscroll-none dark:bg-[#091428]'
            : 'm-0 p-0'
        }
      >
        {isStageActive && (
          <>
            <div
              ref={stageRef}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative flex-1 min-h-0 w-full overflow-hidden touch-none overscroll-none"
            >
              {/* Compact Single-Row Top HUD with Safe-Area Padding & Persistent Upper-Left Home Button */}
              <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-nowrap items-center justify-between gap-1.5 pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-1 sm:gap-2 sm:px-4 sm:pt-3">
                <div className="flex min-w-0 flex-nowrap items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={exitToHome}
                    aria-label="Back to MEOW REVIEWER Home"
                    title="Return to MEOW REVIEWER Home"
                    className="pointer-events-auto inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-pink-200/90 bg-white/95 text-rose-600 shadow-sm backdrop-blur-md transition hover:bg-pink-50 active:scale-95 cursor-pointer dark:border-cyan-400/35 dark:bg-[#081022]/90 dark:text-cyan-300 dark:hover:bg-slate-800 sm:h-9 sm:w-auto sm:px-2.5"
                  >
                    <Home className="h-4 w-4" />
                    <span className="hidden text-xs font-bold sm:inline">Home</span>
                  </button>
                  <div className="whitespace-nowrap rounded-xl border border-pink-200/80 bg-white/90 px-2 py-1 text-[10px] font-extrabold text-stone-800 shadow-xs backdrop-blur-md dark:border-slate-700 dark:bg-[#081022]/85 dark:text-white sm:px-3 sm:py-1.5 sm:text-xs">
                    {hud.score.toLocaleString()} pts
                  </div>
                  <div className="whitespace-nowrap rounded-xl border border-pink-200/80 bg-white/90 px-2 py-1 text-[10px] font-semibold text-rose-600 shadow-xs backdrop-blur-md dark:border-slate-700 dark:bg-[#081022]/85 dark:text-cyan-300 sm:px-3 sm:py-1.5 sm:text-xs">
                    {hud.distance}m
                  </div>
                  <div className="flex items-center gap-1 whitespace-nowrap rounded-xl border border-pink-200/80 bg-white/90 px-1.5 py-1 text-[10px] font-semibold text-amber-600 shadow-xs backdrop-blur-md dark:border-slate-700 dark:bg-[#081022]/85 dark:text-amber-300 sm:px-2.5 sm:py-1.5 sm:text-xs">
                    <Coins className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    <span>{hud.coins}</span>
                  </div>
                  {hud.combo >= 1 && (
                    <div className="flex items-center gap-0.5 whitespace-nowrap rounded-xl bg-rose-500 px-1.5 py-1 text-[10px] font-bold text-white dark:bg-cyan-400 dark:text-slate-950 sm:gap-1 sm:px-2.5 sm:py-1.5 sm:text-xs">
                      <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      <span>{hud.combo}×</span>
                    </div>
                  )}
                </div>

                <div className="pointer-events-auto flex shrink-0 flex-nowrap items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleRunningStyle()}
                    title="Switch Running Style (Straight / Dynamic)"
                    className="whitespace-nowrap rounded-xl border border-pink-200/80 bg-white/90 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-[#081022]/85 dark:text-cyan-300 dark:hover:bg-slate-800 sm:px-2.5 sm:py-1.5 sm:text-xs"
                  >
                    {runningStyle === 'dynamic' ? 'Dynamic' : 'Straight'}
                  </button>
                  {hud.hasShield && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-rose-400 px-1.5 py-1 text-[10px] font-bold text-white dark:bg-cyan-400 dark:text-slate-950 sm:px-2.5 sm:text-xs">
                      <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      <span className="hidden sm:inline">Shield</span>
                    </span>
                  )}
                  {hud.magnetLeft > 0 && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-pink-500 px-1.5 py-1 text-[10px] font-bold text-white dark:bg-teal-400 dark:text-slate-950 sm:px-2 sm:text-xs">
                      <Magnet className="h-3 w-3" />
                      <span>{hud.magnetLeft}s</span>
                    </span>
                  )}
                  {hud.doubleLeft > 0 && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-amber-400 px-1.5 py-1 text-[10px] font-bold text-slate-950 sm:px-2 sm:text-xs">
                      <Zap className="h-3 w-3" />
                      <span>2× {hud.doubleLeft}s</span>
                    </span>
                  )}
                  <div className="flex items-center gap-0.5 rounded-xl border border-pink-200/80 bg-white/90 px-1.5 py-1 backdrop-blur-md dark:border-slate-700 dark:bg-[#081022]/85 sm:gap-1 sm:px-2.5 sm:py-1.5">
                    {Array.from({ length: hud.maxHearts }).map((_, i) => (
                      <Heart
                        key={i}
                        className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                          i < hud.hearts
                            ? 'fill-rose-500 text-rose-500 dark:fill-cyan-400 dark:text-cyan-400'
                            : 'text-stone-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPhase((p) => (p === 'paused' ? 'playing' : p === 'playing' ? 'paused' : p))
                    }
                    aria-label="Pause run"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-pink-200/80 bg-white/90 text-stone-700 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-[#081022]/85 dark:text-white dark:hover:bg-slate-800 sm:h-9 sm:w-9"
                  >
                    <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                </div>
              </div>

              {/* Subtle Slowdown Indicator */}
              {slowingBanner && phase === 'playing' && (
                <div className="pointer-events-none absolute inset-x-4 top-[max(3.5rem,calc(env(safe-area-inset-top)+2.9rem))] z-20 mx-auto max-w-xs rounded-full border border-pink-200 bg-white/90 px-3.5 py-1 text-center text-[11px] font-bold text-rose-600 shadow-md backdrop-blur-md transition-opacity dark:border-cyan-400/35 dark:bg-[#081022]/90 dark:text-cyan-300 sm:top-16 sm:text-xs">
                  ✨ Checkpoint Ahead · Slowing Down...
                </div>
              )}

              {/* Non-blocking Timeout / Auto-Resume Feedback Pill */}
              {autoToast && phase === 'playing' && !slowingBanner && (
                <div className="pointer-events-none absolute inset-x-4 top-[max(3.5rem,calc(env(safe-area-inset-top)+2.9rem))] z-20 mx-auto flex max-w-md items-start gap-2 rounded-2xl border border-rose-300 bg-white/92 px-3.5 py-2 text-xs text-stone-800 shadow-lg backdrop-blur-md dark:border-amber-400/40 dark:bg-[#081022]/92 dark:text-slate-100 sm:top-16">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-amber-300" />
                  <div className="min-w-0">
                    <p className="font-bold">{autoToast.title}</p>
                    <p className="line-clamp-2 text-[11px] opacity-85">{autoToast.detail}</p>
                  </div>
                </div>
              )}

              <canvas ref={canvasRef} className="block h-full w-full select-none" />

              {/* COMPACT MOBILE-FIRST QUIZ GATE (Upper-middle below Top HUD & Home Button) */}
              {phase === 'quiz_pause' && quizCheckpoint && (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center px-2.5 pt-[max(3.6rem,calc(env(safe-area-inset-top)+3.1rem))] sm:px-4 sm:pt-16">
                <div className="pointer-events-auto w-full max-w-lg">
                  <CheckpointTimerFrame
                    durationSec={QUIZ_GATE_SECONDS}
                    active={quizCheckpoint.selectedLane === null}
                    isDark={theme === 'dark'}
                    onTimeout={handleCheckpointTimeout}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 pr-1">
                      <span className="inline-flex items-center gap-1 rounded-full border border-pink-200 bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:border-cyan-400/30 dark:bg-cyan-500/15 dark:text-cyan-300 sm:text-xs">
                        <Sparkles className="h-3 w-3" />
                        <span>Swipe Lane</span>
                      </span>
                      <span className="truncate text-[10px] font-semibold text-stone-500 dark:text-slate-400 sm:text-xs">
                        {quizCheckpoint.topicTitle}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs font-semibold leading-snug text-stone-800 dark:text-white sm:text-sm">
                      {quizCheckpoint.card.prompt}
                    </p>

                    <div className="clear-both mt-2.5 grid grid-cols-3 gap-1.5 sm:gap-2">
                      {quizCheckpoint.lanes.map((laneObj, idx) => {
                        const letter = ['A', 'B', 'C'][idx];
                        const answered = quizCheckpoint.selectedLane !== null;
                        const isPicked = quizCheckpoint.selectedLane === idx;
                        const isInLane = !answered && quizCheckpoint.highlightedLane === idx;

                        let cardStyle =
                          'border-pink-200 bg-white/85 text-stone-800 hover:border-rose-400 dark:border-slate-700 dark:bg-[#081022]/85 dark:text-slate-100 dark:hover:border-cyan-400';
                        if (isInLane) {
                          cardStyle =
                            'border-rose-500 bg-pink-50/95 text-rose-900 ring-2 ring-rose-400/50 dark:border-cyan-400 dark:bg-cyan-500/25 dark:text-white dark:ring-cyan-400/40';
                        } else if (answered) {
                          if (laneObj.isCorrect) {
                            cardStyle =
                              'border-emerald-400 bg-emerald-50/95 text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-100';
                          } else if (isPicked && !laneObj.isCorrect) {
                            cardStyle =
                              'border-red-400 bg-red-50/95 text-red-900 dark:bg-red-500/25 dark:text-red-100';
                          } else {
                            cardStyle =
                              'border-pink-100 bg-white/60 text-stone-400 dark:border-slate-800 dark:bg-[#081022]/50 dark:text-slate-500';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered}
                            onClick={() => handleSelectQuizChoice(idx)}
                            className={`flex flex-col justify-between gap-1 rounded-xl border p-2 text-left text-[11px] font-semibold transition cursor-pointer disabled:cursor-default sm:p-2.5 sm:text-xs ${cardStyle}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-extrabold sm:h-5 sm:w-5 ${
                                  isInLane
                                    ? 'bg-rose-500 text-white dark:bg-cyan-400 dark:text-slate-950'
                                    : 'bg-pink-100 text-rose-700 dark:bg-cyan-500/20 dark:text-cyan-300'
                                }`}
                              >
                                {letter}
                              </span>
                              {isInLane && (
                                <span className="rounded bg-rose-500/15 px-1 text-[9px] font-bold text-rose-600 dark:bg-cyan-400/20 dark:text-cyan-300">
                                  IN LANE
                                </span>
                              )}
                              {answered && laneObj.isCorrect && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                              )}
                              {answered && isPicked && !laneObj.isCorrect && (
                                <XCircle className="h-3.5 w-3.5 shrink-0 text-red-500 dark:text-red-400" />
                              )}
                            </div>
                            <span className="line-clamp-2 leading-tight">{laneObj.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizCheckpoint.selectedLane !== null ? (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div
                          className={`min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-[11px] ${
                            quizCheckpoint.isCorrect
                              ? 'border-emerald-300 bg-emerald-50/95 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-100'
                              : 'border-red-300 bg-red-50/95 text-red-900 dark:border-red-400/40 dark:bg-red-500/20 dark:text-red-100'
                          }`}
                        >
                          <p className="truncate font-bold">
                            {quizCheckpoint.isCorrect
                              ? `Purr-fect! ${quizCheckpoint.card.answer}`
                              : `Answer: ${quizCheckpoint.card.answer}`}
                          </p>
                          <p className="truncate text-[10px] opacity-90">
                            {quizCheckpoint.card.conceptNote}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleContinueAfterQuizGate}
                          className="shrink-0 rounded-xl bg-gradient-to-r from-rose-400 to-pink-500 px-3 py-2 text-[11px] font-bold text-white shadow-xs cursor-pointer dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950"
                        >
                          Go →
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">
                          Swipe ←/→ lane · Swipe ↑ or tap to lock in
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectQuizChoice(quizCheckpoint.highlightedLane)}
                          className="shrink-0 rounded-xl bg-gradient-to-r from-rose-400 to-pink-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:brightness-105 cursor-pointer dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950"
                        >
                          Lock {['A', 'B', 'C'][quizCheckpoint.highlightedLane]}
                        </button>
                      </div>
                    )}
                  </CheckpointTimerFrame>
                </div>
              </div>
            )}

            {/* PAUSE OVERLAY */}
            {phase === 'paused' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-rose-950/30 p-4 backdrop-blur-sm dark:bg-[#040a17]/75">
                <div className="w-full max-w-sm space-y-4 rounded-3xl border border-pink-200 bg-white p-6 text-center shadow-2xl dark:border-cyan-400/30 dark:bg-[#0e1a32]">
                  <h3 className="text-xl font-bold text-stone-800 dark:text-white">
                    Shiro Taking a Breather
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-slate-300">
                    {hud.score.toLocaleString()} pts · {hud.distance}m · Quiz {hud.quizCorrect}/
                    {hud.quizTotal}
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRunningStyle('straight')}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        runningStyle === 'straight'
                          ? 'border-rose-400 bg-pink-50 text-rose-700 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-200'
                          : 'border-pink-200 text-stone-500 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      Straight Run
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRunningStyle('dynamic')}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        runningStyle === 'dynamic'
                          ? 'border-rose-400 bg-pink-50 text-rose-700 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-200'
                          : 'border-pink-200 text-stone-500 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      Dynamic Run
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isNativeFullscreen) {
                          requestStageFullscreen(stageShellRef.current);
                        }
                        setPhase('playing');
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                    >
                      <Play className="h-4 w-4" />
                      <span>{isNativeFullscreen ? 'Resume Surf' : 'Resume Fullscreen Surf'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={exitToHome}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-[#081022] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Home className="h-4 w-4" />
                      <span>Back to MEOW Menu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => endRunRef.current()}
                      className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Finish &amp; View Summary
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* COMPACT IDENTIFICATION CHECKPOINT / CRASH RESCUE OVERLAY */}
            {(phase === 'id_challenge' || phase === 'rescue') && idChallenge && (
              <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center px-3 pt-[max(3.6rem,calc(env(safe-area-inset-top)+3.1rem))] sm:px-4 sm:pt-16">
                <div className="pointer-events-auto w-full max-w-md">
                  <CheckpointTimerFrame
                    durationSec={ID_GATE_SECONDS}
                    active={phase === 'id_challenge' && !idChallenge.submitted}
                    isDark={theme === 'dark'}
                    onTimeout={handleCheckpointTimeout}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 pr-1">
                      <span className="inline-flex items-center gap-1 rounded-full border border-pink-200 bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:border-cyan-400/30 dark:bg-cyan-500/15 dark:text-cyan-300 sm:text-xs">
                        <Sparkles className="h-3 w-3" />
                        <span>
                          {phase === 'rescue' ? 'Rescue Quiz!' : 'Identify Term'}
                        </span>
                      </span>
                      <span className="truncate text-[10px] font-semibold text-stone-500 dark:text-slate-400 sm:text-xs">
                        {idChallenge.topicTitle}
                      </span>
                    </div>

                    <p className="mt-2 text-xs font-semibold leading-snug text-stone-800 dark:text-white sm:text-sm">
                      {idChallenge.card.prompt}
                    </p>

                    <div className="clear-both">
                      {!idChallenge.submitted ? (
                        <form onSubmit={handleSubmitIdChallenge} className="mt-4 space-y-3">
                          <input
                            ref={idInputRef}
                            type="text"
                            value={idChallenge.input}
                            onChange={(e) =>
                              setIdChallenge((prev) =>
                                prev ? { ...prev, input: e.target.value } : null
                              )
                            }
                            placeholder="Type the HUM-101 term..."
                            className="w-full rounded-xl border border-pink-200 bg-[#fff9fb] px-3.5 py-2.5 text-sm text-stone-800 placeholder-stone-400 focus:border-rose-400 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-white dark:placeholder-slate-400 dark:focus:border-cyan-400"
                          />

                          {idChallenge.showHint && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200">
                              {idChallenge.hintText}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setIdChallenge((prev) =>
                                    prev ? { ...prev, showHint: !prev.showHint } : null
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <HelpCircle className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
                                <span>Hint</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleRevealIdChallenge}
                                className="rounded-xl border border-pink-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-pink-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                Reveal
                              </button>
                            </div>

                            <button
                              type="submit"
                              disabled={!idChallenge.input.trim()}
                              className="rounded-xl bg-gradient-to-r from-rose-400 to-pink-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-45 cursor-pointer dark:from-cyan-400 dark:to-teal-400 dark:text-slate-950"
                            >
                              {phase === 'rescue' ? 'Answer & Revive' : 'Smash Gate!'}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="mt-4 space-y-3">
                          <div
                            className={`rounded-2xl border p-3.5 text-sm ${
                              idChallenge.isCorrect
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-100'
                                : 'border-red-300 bg-red-50 text-red-900 dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-100'
                            }`}
                          >
                            <p className="font-bold">
                              {idChallenge.isCorrect
                                ? phase === 'rescue'
                                  ? 'Revived with +1 Heart & Shield!'
                                  : 'Gate Smashed! Shield & Combo Earned!'
                                : `Answer: ${idChallenge.card.answer}`}
                            </p>
                            <p className="mt-1 text-xs opacity-90">{idChallenge.card.conceptNote}</p>
                          </div>
                          <button
                            type="button"
                            onClick={handleContinueAfterId}
                            className="w-full rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                          >
                            {phase === 'rescue' && !idChallenge.isCorrect
                              ? 'View Run Summary'
                              : 'Continue Running →'}
                          </button>
                        </div>
                      )}
                    </div>
                  </CheckpointTimerFrame>
                </div>
              </div>
            )}
            </div>

            {/* Compact Safe-Area Bottom Touch / Click Controls Bar */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-pink-200/70 bg-white/95 px-2.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-cyan-500/20 dark:bg-[#081022]/95 sm:px-4">
              <div className="flex flex-1 items-center justify-between gap-1.5 sm:flex-none sm:justify-start sm:gap-2">
                <button
                  type="button"
                  onClick={() => moveLane(-1)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-pink-200 bg-[#fff9fb] px-2.5 py-2 text-xs font-semibold text-stone-700 hover:border-rose-400 active:scale-95 cursor-pointer dark:border-slate-700 dark:bg-[#0e1a32] dark:text-white dark:hover:border-cyan-400 sm:flex-none sm:px-3"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Left</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (phase === 'quiz_pause' && quizCheckpoint) {
                      if (quizCheckpoint.selectedLane === null) {
                        handleSelectQuizChoice(quizCheckpoint.highlightedLane);
                      } else {
                        handleContinueAfterQuizGate();
                      }
                    } else {
                      triggerJump();
                    }
                  }}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-pink-200 bg-[#fff9fb] px-2.5 py-2 text-xs font-semibold text-stone-700 hover:border-rose-400 active:scale-95 cursor-pointer dark:border-slate-700 dark:bg-[#0e1a32] dark:text-white dark:hover:border-cyan-400 sm:flex-none sm:px-3"
                >
                  <ArrowUp className="h-4 w-4" />
                  <span>{phase === 'quiz_pause' ? 'Confirm' : 'Jump'}</span>
                </button>
                <button
                  type="button"
                  onClick={triggerSlide}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-pink-200 bg-[#fff9fb] px-2.5 py-2 text-xs font-semibold text-stone-700 hover:border-rose-400 active:scale-95 cursor-pointer dark:border-slate-700 dark:bg-[#0e1a32] dark:text-white dark:hover:border-cyan-400 sm:flex-none sm:px-3"
                >
                  <ArrowDown className="h-4 w-4" />
                  <span>Duck</span>
                </button>
                <button
                  type="button"
                  onClick={() => moveLane(1)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-pink-200 bg-[#fff9fb] px-2.5 py-2 text-xs font-semibold text-stone-700 hover:border-rose-400 active:scale-95 cursor-pointer dark:border-slate-700 dark:bg-[#0e1a32] dark:text-white dark:hover:border-cyan-400 sm:flex-none sm:px-3"
                >
                  <span>Right</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <p className="hidden text-xs text-stone-500 dark:text-slate-300 sm:block">
                Quiz Accuracy:{' '}
                <strong className="text-rose-600 dark:text-cyan-300">
                  {hud.quizCorrect}/{hud.quizTotal}
                </strong>{' '}
                {hud.quizTotal > 0 ? `(${accuracyPct}%)` : ''}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Game Over */}
      {phase === 'gameover' && (
        <div className="space-y-5 rounded-3xl border border-pink-200/80 bg-white p-6 shadow-md shadow-pink-100/50 dark:border-cyan-500/20 dark:bg-[#0e1a32]/90 dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {isNewHighScore && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>New High Score!</span>
                </span>
              )}
              <h3 className="mt-2 text-3xl font-extrabold text-stone-800 dark:text-white">
                {hud.score.toLocaleString()} pts
              </h3>
              <p className="text-sm text-stone-500 dark:text-slate-300">
                Ran {hud.distance}m · {hud.coins} coins · Best quiz streak {hud.bestCombo}×
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={startRun}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-400 cursor-pointer dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Run Again</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('lobby')}
                className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-pink-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                Setup
              </button>
            </div>
          </div>

          {runLog.length > 0 && (
            <div className="space-y-2.5 border-t border-pink-100 pt-4 dark:border-slate-700/60">
              <h4 className="text-sm font-bold text-rose-600 dark:text-cyan-300">
                HUM-101 Questions From This Run ({hud.quizCorrect}/{hud.quizTotal})
              </h4>
              <ul className="space-y-2">
                {runLog.map((item, idx) => (
                  <li
                    key={`${item.card.id}-${idx}`}
                    className="rounded-2xl border border-pink-200/70 bg-[#fff9fb] p-3.5 text-xs dark:border-slate-700 dark:bg-[#081022]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-stone-800 dark:text-white">
                        {item.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500 dark:text-red-400" />
                        )}
                        <span>{item.card.answer}</span>
                      </span>
                      <span className="text-[11px] text-stone-400 dark:text-slate-400">
                        {item.mode}
                      </span>
                    </div>
                    <p className="mt-1 text-stone-600 dark:text-slate-300">{item.card.prompt}</p>
                    {!item.isCorrect && (
                      <p className="mt-1 text-red-600 dark:text-amber-300">
                        Your answer: {item.userAnswer} · {item.card.conceptNote}
                      </p>
                    )}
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
