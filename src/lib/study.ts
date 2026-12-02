import { HUM_CARDS, HUM_TOPICS, HumCard, HumTopic } from '../data/hum101';

export type QuizFormat = 'mc' | 'id' | 'concept';

export interface MeowQuizQuestion {
  card: HumCard;
  format: QuizFormat;
  promptText: string;
  options: string[];
  hint: string;
}

export interface MeowMistake {
  cardId: string;
  topic: string;
  userAnswer: string;
  correctAnswer: string;
  conceptNote: string;
  timestamp: number;
}

export type MeowTheme = 'light' | 'dark';

export interface MeowStoreState {
  theme: MeowTheme;
  sound: boolean;
  masteredIds: string[];
  flashcardStatus: Record<string, 'known' | 'review'>;
  mistakes: Record<string, MeowMistake>;
  surfBest: {
    highScore: number;
    bestDistance: number;
    bestCombo: number;
    totalCoins: number;
  };
}

const STORAGE_KEY = 'meow-reviewer-hum101-v1';
const STOP_WORDS = new Set(['a', 'an', 'the', 'of', 'in', 'and', 'to', 'for']);

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function meaningfulWords(norm: string): string[] {
  if (!norm) return [];
  return norm.split(' ').filter((w) => w.length > 0 && !STOP_WORDS.has(w));
}

export function checkIdentificationAnswer(input: string, card: HumCard): boolean {
  const normInput = normalizeText(input);
  if (!normInput) return false;

  const candidates = [card.answer, ...(card.alt ?? [])];
  const inputWords = meaningfulWords(normInput);

  for (const target of candidates) {
    const normTarget = normalizeText(target);
    if (!normTarget) continue;
    if (normInput === normTarget) return true;

    if (inputWords.length > 0) {
      const targetWords = meaningfulWords(normTarget);
      const targetSet = new Set(targetWords);
      if (
        targetSet.size > 0 &&
        inputWords.length === targetSet.size &&
        inputWords.every((w) => targetSet.has(w))
      ) {
        return true;
      }
      // Allow single-word match when it's a distinctive core word of a 2-word answer (e.g. "Abaca" for "Abaca Fiber", "Ifugao" for "Ifugao House")
      if (
        inputWords.length === 1 &&
        inputWords[0].length >= 4 &&
        targetWords[0] === inputWords[0] &&
        ['house', 'houses', 'fiber', 'cloth', 'rugs', 'art'].includes(targetWords[1] ?? '')
      ) {
        return true;
      }
    }
  }
  return false;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildHint(card: HumCard, topic?: HumTopic): string {
  const clean = card.answer.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const firstChar = clean[0]?.toUpperCase() ?? '';
  const lenLabel = words.length === 1 ? `${clean.length} letters` : `${words.length} words`;
  return `${topic ? topic.title : card.topic} · Starts with "${firstChar}" · ${lenLabel}`;
}

export function buildMcOptions(
  card: HumCard,
  allCards: readonly HumCard[] = HUM_CARDS,
  optionCount = 4
): string[] {
  const seen = new Set<string>([normalizeText(card.answer)]);
  for (const a of card.alt ?? []) {
    seen.add(normalizeText(a));
  }

  const distractors: string[] = [];
  const tryPush = (candidate: HumCard) => {
    const norm = normalizeText(candidate.answer);
    if (!norm || seen.has(norm)) return;
    seen.add(norm);
    distractors.push(candidate.answer);
  };

  const sameTopic = shuffleArray(
    allCards.filter((c) => c.id !== card.id && c.topic === card.topic)
  );
  for (const c of sameTopic) {
    if (distractors.length >= optionCount - 1) break;
    tryPush(c);
  }

  if (distractors.length < optionCount - 1) {
    const otherTopics = shuffleArray(
      allCards.filter((c) => c.id !== card.id && c.topic !== card.topic)
    );
    for (const c of otherTopics) {
      if (distractors.length >= optionCount - 1) break;
      tryPush(c);
    }
  }

  return shuffleArray([card.answer, ...distractors.slice(0, optionCount - 1)]);
}

export function buildQuizQuestions(params: {
  topicId: string;
  count: number;
  mistakesOnly?: boolean;
  mistakes?: Record<string, MeowMistake>;
  questionStyle?: 'mc' | 'mixed';
}): MeowQuizQuestion[] {
  const {
    topicId,
    count,
    mistakesOnly = false,
    mistakes = {},
    questionStyle = 'mc',
  } = params;
  const topicMap = new Map(HUM_TOPICS.map((t) => [t.id, t]));

  let pool = HUM_CARDS.filter((c) => (topicId === 'all' ? true : c.topic === topicId));
  if (mistakesOnly) {
    const mPool = pool.filter((c) => Boolean(mistakes[c.id]));
    if (mPool.length > 0) pool = mPool;
  }

  const chosen = shuffleArray(pool).slice(0, Math.min(count, pool.length));
  return chosen.map((card, idx) => {
    const mod = idx % 3;
    const format: QuizFormat =
      questionStyle === 'mc' ? 'mc' : mod === 0 ? 'mc' : mod === 1 ? 'id' : 'concept';
    const promptText =
      format === 'concept'
        ? `Concept Clue: ${card.conceptNote} — Which HUM 101 term fits best?`
        : card.prompt;
    const options = format === 'id' ? [] : buildMcOptions(card, HUM_CARDS, 3);
    return {
      card,
      format,
      promptText,
      options,
      hint: buildHint(card, topicMap.get(card.topic)),
    };
  });
}

export function loadMeowStore(): MeowStoreState {
  const fallback: MeowStoreState = {
    theme: 'light',
    sound: true,
    masteredIds: [],
    flashcardStatus: {},
    mistakes: {},
    surfBest: { highScore: 0, bestDistance: 0, bestCombo: 0, totalCoins: 0 },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MeowStoreState>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : true,
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      flashcardStatus: parsed.flashcardStatus ?? {},
      mistakes: parsed.mistakes ?? {},
      surfBest: {
        highScore: Number(parsed.surfBest?.highScore) || 0,
        bestDistance: Number(parsed.surfBest?.bestDistance) || 0,
        bestCombo: Number(parsed.surfBest?.bestCombo) || 0,
        totalCoins: Number(parsed.surfBest?.totalCoins) || 0,
      },
    };
  } catch {
    return fallback;
  }
}

export function saveMeowStore(state: MeowStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

let audioCtx: AudioContext | null = null;
export type MeowSfxKind =
  | 'lane'
  | 'jump'
  | 'slide'
  | 'coin'
  | 'powerup'
  | 'hit'
  | 'shield'
  | 'correct'
  | 'wrong'
  | 'ghost_pass'
  | 'meow_confused'
  | 'streak'
  | 'flip'
  | 'gameover';

export function playMeowSfx(
  enabled: boolean,
  kind: MeowSfxKind,
  streakLevel = 1
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;

    if (kind === 'meow_confused') {
      // Synthesized cute 2-syllable confused cat "mrr-ow?" with bandpass formant sweep
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(2.4, now);
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.09);
      filter.frequency.exponentialRampToValueAtTime(880, now + 0.26);

      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc1.type = 'triangle';
      osc2.type = 'sine';

      // "mrr-" chirp then "-ow?" confused drop
      osc1.frequency.setValueAtTime(430, now);
      osc1.frequency.exponentialRampToValueAtTime(670, now + 0.075);
      osc1.frequency.setValueAtTime(690, now + 0.095);
      osc1.frequency.exponentialRampToValueAtTime(380, now + 0.24);
      osc1.frequency.exponentialRampToValueAtTime(470, now + 0.29);

      osc2.frequency.setValueAtTime(860, now);
      osc2.frequency.exponentialRampToValueAtTime(1340, now + 0.075);
      osc2.frequency.exponentialRampToValueAtTime(760, now + 0.26);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.085);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.32);
      osc2.stop(now + 0.32);
      return;
    }

    if (kind === 'ghost_pass' || kind === 'streak') {
      // Magical ghostly shimmer + sparkle chime (escalates gently with streakLevel)
      const shift = kind === 'streak' ? Math.pow(2, Math.min(6, streakLevel - 1) / 12) : 1;
      const notes = [587.33 * shift, 880 * shift, 1174.66 * shift];
      notes.forEach((freq, idx) => {
        if (!audioCtx) return;
        const t = now + idx * 0.055;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = idx === 2 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq, t);
        o.frequency.exponentialRampToValueAtTime(freq * 1.04, t + 0.14);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.042, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(t);
        o.stop(t + 0.21);
      });
      return;
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    switch (kind) {
      case 'lane':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.05);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.065);
        break;
      case 'jump':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(290, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.13);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
        break;
      case 'slide':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.11);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
        break;
      case 'coin':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(932, now);
        osc.frequency.setValueAtTime(1244, now + 0.045);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
        break;
      case 'powerup':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(960, now + 0.18);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.23);
        break;
      case 'shield':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
        break;
      case 'hit':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
        break;
      case 'correct':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.07);
        osc.frequency.setValueAtTime(783.99, now + 0.14);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        osc.start(now);
        osc.stop(now + 0.28);
        break;
      case 'wrong':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(145, now + 0.22);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
        break;
      case 'flip':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        gain.gain.setValueAtTime(0.028, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.07);
        break;
      case 'gameover':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.setValueAtTime(260, now + 0.12);
        osc.frequency.setValueAtTime(190, now + 0.24);
        gain.gain.setValueAtTime(0.065, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.start(now);
        osc.stop(now + 0.43);
        break;
    }
  } catch {
    // ignore WebAudio failures
  }
}
