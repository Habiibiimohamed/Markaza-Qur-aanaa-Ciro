import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { Language } from '../types';
import {
  DAILY_QUIZ_CATEGORY_LABELS,
  DailyQuizCategory,
  DailyQuizQuestion,
  getDailyQuizSet,
  getPracticeQuizSet,
  getTodayKey,
} from '../data/dailyQuizBank';
import { FAMOUS_RECITERS, getAyahAudioUrl } from '../data/quranReciters';
import { saveUserLessonProgress } from '../lib/portalService';
import { SocialShareButton } from './SocialShareButton';

interface QuizAttemptRecord {
  dateKey: string;
  score: number;
  total: number;
  percent: number;
  mode: 'daily' | 'practice';
  category: 'all' | DailyQuizCategory;
  timestamp: string;
}

interface CategoryStat {
  correct: number;
  total: number;
}

interface DailyQuizStorage {
  dailyCompletedDates: Record<string, { score: number; total: number; percent: number }>;
  history: QuizAttemptRecord[];
  categoryStats: Record<DailyQuizCategory, CategoryStat>;
  bestPercent: number;
}

const STORAGE_KEY_PREFIX = 'markaza_daily_quran_quiz_v1_';

function createEmptyStats(): DailyQuizStorage {
  return {
    dailyCompletedDates: {},
    history: [],
    categoryStats: {
      tajweed: { correct: 0, total: 0 },
      makharij: { correct: 0, total: 0 },
      madd: { correct: 0, total: 0 },
      quran: { correct: 0, total: 0 },
    },
    bestPercent: 0,
  };
}

function loadQuizStorage(storageKey: string): DailyQuizStorage {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<DailyQuizStorage>;
    return {
      dailyCompletedDates: parsed.dailyCompletedDates || {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 30) : [],
      categoryStats: {
        tajweed: parsed.categoryStats?.tajweed || { correct: 0, total: 0 },
        makharij: parsed.categoryStats?.makharij || { correct: 0, total: 0 },
        madd: parsed.categoryStats?.madd || { correct: 0, total: 0 },
        quran: parsed.categoryStats?.quran || { correct: 0, total: 0 },
      },
      bestPercent: typeof parsed.bestPercent === 'number' ? parsed.bestPercent : 0,
    };
  } catch {
    return createEmptyStats();
  }
}

function computeStreak(completedDates: Record<string, unknown>, todayKey: string): number {
  let streak = 0;
  const cursor = new Date(`${todayKey}T12:00:00`);
  // If today is not yet completed, allow streak to continue from yesterday
  if (!completedDates[todayKey]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (completedDates[key]) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function getLast7Days(todayKey: string): { key: string; label: string }[] {
  const days: { key: string; label: string }[] = [];
  const base = new Date(`${todayKey}T12:00:00`);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
    days.push({ key, label });
  }
  return days;
}

interface DailyQuranQuizProps {
  lang: Language;
  user?: User | null;
  studentKey?: string;
  compact?: boolean;
  onScoreSaved?: (percent: number, lessonId: string) => void;
}

export const DailyQuranQuiz: React.FC<DailyQuranQuizProps> = ({
  lang,
  user = null,
  studentKey,
  compact = false,
  onScoreSaved,
}) => {
  const todayKey = useMemo(() => getTodayKey(), []);
  const storageKey = `${STORAGE_KEY_PREFIX}${user?.uid || studentKey || 'guest'}`;

  const [stats, setStats] = useState<DailyQuizStorage>(() => loadQuizStorage(storageKey));
  const [mode, setMode] = useState<'daily' | 'practice'>('daily');
  const [practiceCat, setPracticeCat] = useState<'all' | DailyQuizCategory>('all');
  const [questions, setQuestions] = useState<DailyQuizQuestion[]>(() => getDailyQuizSet(todayKey, 5));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [syncNotice, setSyncNotice] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setStats(loadQuizStorage(storageKey));
  }, [storageKey]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const currentQuestion = questions[currentIdx];
  const streak = useMemo(() => computeStreak(stats.dailyCompletedDates, todayKey), [stats, todayKey]);
  const last7 = useMemo(() => getLast7Days(todayKey), [todayKey]);
  const todayRecord = stats.dailyCompletedDates[todayKey];

  const totalAnswered = useMemo(
    () =>
      Object.values(stats.categoryStats).reduce((acc, item) => acc + item.total, 0),
    [stats]
  );
  const totalCorrect = useMemo(
    () =>
      Object.values(stats.categoryStats).reduce((acc, item) => acc + item.correct, 0),
    [stats]
  );
  const avgAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingAudioId(null);
  };

  const toggleSampleAudio = (q: DailyQuizQuestion) => {
    if (!q.audioRef) return;
    if (playingAudioId === q.id) {
      stopAudio();
      return;
    }
    stopAudio();
    const url = getAyahAudioUrl(FAMOUS_RECITERS[0], q.audioRef.surah, q.audioRef.ayah);
    const el = new Audio(url);
    audioRef.current = el;
    setPlayingAudioId(q.id);
    el.onended = () => setPlayingAudioId(null);
    el.onerror = () => setPlayingAudioId(null);
    el.play().catch(() => setPlayingAudioId(null));
  };

  const persistStats = (next: DailyQuizStorage) => {
    setStats(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(optionIdx);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
  };

  const handleNext = async () => {
    stopAudio();
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedOption(null);
      return;
    }

    // Complete quiz & persist score tracking
    let correctCount = 0;
    const nextCatStats: Record<DailyQuizCategory, CategoryStat> = {
      tajweed: { ...stats.categoryStats.tajweed },
      makharij: { ...stats.categoryStats.makharij },
      madd: { ...stats.categoryStats.madd },
      quran: { ...stats.categoryStats.quran },
    };

    questions.forEach((q) => {
      const chosen = answers[q.id];
      const isRight = chosen === q.correctIndex;
      if (isRight) correctCount += 1;
      nextCatStats[q.category].total += 1;
      if (isRight) nextCatStats[q.category].correct += 1;
    });

    const percent = Math.round((correctCount / questions.length) * 100);
    const nextDaily = { ...stats.dailyCompletedDates };
    if (mode === 'daily') {
      const prevBest = nextDaily[todayKey]?.percent ?? -1;
      if (percent >= prevBest) {
        nextDaily[todayKey] = { score: correctCount, total: questions.length, percent };
      }
    }

    const attempt: QuizAttemptRecord = {
      dateKey: todayKey,
      score: correctCount,
      total: questions.length,
      percent,
      mode,
      category: mode === 'daily' ? 'all' : practiceCat,
      timestamp: new Date().toISOString(),
    };

    const nextStorage: DailyQuizStorage = {
      dailyCompletedDates: nextDaily,
      history: [attempt, ...stats.history].slice(0, 30),
      categoryStats: nextCatStats,
      bestPercent: Math.max(stats.bestPercent, percent),
    };
    persistStats(nextStorage);
    setFinished(true);

    // Sync signed-in verified student daily score to Firestore
    if (mode === 'daily' && user && user.emailVerified) {
      const lessonId = `daily-quiz-${todayKey}`;
      setSyncNotice('saving');
      try {
        await saveUserLessonProgress(user.uid, lessonId, 'daily-tajweed-quiz', true, percent);
        setSyncNotice('saved');
        onScoreSaved?.(percent, lessonId);
      } catch {
        setSyncNotice('error');
      }
    }
  };

  const startDaily = () => {
    stopAudio();
    setMode('daily');
    setQuestions(getDailyQuizSet(todayKey, 5));
    setCurrentIdx(0);
    setSelectedOption(null);
    setAnswers({});
    setFinished(false);
    setSyncNotice('idle');
  };

  const startPractice = (cat: 'all' | DailyQuizCategory) => {
    stopAudio();
    setMode('practice');
    setPracticeCat(cat);
    setQuestions(getPracticeQuizSet(cat, 5));
    setCurrentIdx(0);
    setSelectedOption(null);
    setAnswers({});
    setFinished(false);
    setSyncNotice('idle');
  };

  const finalScore = questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );
  const finalPercent = questions.length > 0 ? Math.round((finalScore / questions.length) * 100) : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header Banner */}
      <div className="pattern-royal text-white p-5 sm:p-6 border-b border-[#C8A44D]/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>
              {lang === 'om'
                ? 'Qormaata Guyyaa Qur’aanaa fi Tajwiidaa'
                : 'Interactive Daily Quran & Tajweed Quiz'}
            </span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
            {mode === 'daily'
              ? lang === 'om'
                ? `Qormaata Har’aa · ${todayKey}`
                : `Daily Challenge · ${todayKey}`
              : lang === 'om'
                ? 'Shaakala Dabalataa'
                : 'Practice Round'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/85">
            {lang === 'om'
              ? 'Deebii battalee, ibsa Tajwiidaa fi hordoffii qabxii guyyaa guyyaan.'
              : 'Instant feedback, audio recitation hints, and daily streak tracking.'}
          </p>
        </div>

        {/* Mode Switch */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startDaily}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'daily'
                ? 'bg-[#C8A44D] text-[#071A33]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {lang === 'om' ? 'Qormaata Guyyaa' : 'Daily 5'}
          </button>
          <button
            type="button"
            onClick={() => startPractice(practiceCat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'practice'
                ? 'bg-[#C8A44D] text-[#071A33]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {lang === 'om' ? 'Shaakala Walmakaa' : 'Practice Shuffle'}
          </button>
        </div>
      </div>

      {/* Live Score & Streak Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-[#F2F5F9]/70">
        <div className="p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {lang === 'om' ? 'Walitti Fufinsa' : 'Daily Streak'}
            </p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0B2545]">
              {streak} {lang === 'om' ? 'Guyyaa' : streak === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>
        <div className="p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-blue-100 text-[#0B2545] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {lang === 'om' ? 'Qabxii Olaanaa' : 'Best Score'}
            </p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0B2545]">
              {stats.bestPercent}%
            </p>
          </div>
        </div>
        <div className="p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {lang === 'om' ? 'Sirrummaa' : 'Accuracy'}
            </p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0B2545]">
              {avgAccuracy}%
            </p>
          </div>
        </div>
        <div className="p-4 flex flex-col justify-center gap-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'om' ? 'Guyyoota 7 Darban' : 'Last 7 Days'}
          </p>
          <div className="flex items-center gap-1.5">
            {last7.map((d) => {
              const done = Boolean(stats.dailyCompletedDates[d.key]);
              const isToday = d.key === todayKey;
              return (
                <span
                  key={d.key}
                  title={`${d.key}${done ? ` — ${stats.dailyCompletedDates[d.key].percent}%` : ''}`}
                  className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center border ${
                    done
                      ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                      : isToday
                        ? 'bg-[#F8F2E2] text-[#0B2545] border-[#C8A44D]'
                        : 'bg-white text-slate-400 border-slate-200'
                  }`}
                >
                  {d.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filter Row (Practice Mode) */}
      {mode === 'practice' && (
        <div className="px-5 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">
            {lang === 'om' ? 'Gosa Gaaffii:' : 'Focus:'}
          </span>
          {(['all', 'tajweed', 'makharij', 'madd', 'quran'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => startPractice(cat)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                practiceCat === cat
                  ? 'bg-[#0B2545] text-[#E5C97B]'
                  : 'bg-[#F2F5F9] text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat === 'all'
                ? lang === 'om'
                  ? 'Hunda'
                  : 'All Topics'
                : lang === 'om'
                  ? DAILY_QUIZ_CATEGORY_LABELS[cat].om
                  : DAILY_QUIZ_CATEGORY_LABELS[cat].en}
            </button>
          ))}
        </div>
      )}

      {/* Main Quiz Body */}
      <div className={compact ? 'p-5 sm:p-6' : 'p-5 sm:p-8'}>
        {!finished && currentQuestion ? (
          <div className="space-y-6">
            {/* Progress & Meta */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold tabular-nums text-[#0B2545]">
                    {lang === 'om' ? 'Gaaffii' : 'Question'} {currentIdx + 1} / {questions.length}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#F8F2E2] text-[#A68432] font-semibold">
                    {lang === 'om'
                      ? DAILY_QUIZ_CATEGORY_LABELS[currentQuestion.category].om
                      : DAILY_QUIZ_CATEGORY_LABELS[currentQuestion.category].en}
                  </span>
                  <span className="capitalize text-slate-500 font-medium">
                    · {currentQuestion.difficulty}
                  </span>
                </div>
                {mode === 'daily' && todayRecord && (
                  <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {lang === 'om'
                      ? `Har’a xumurame (${todayRecord.percent}%)`
                      : `Today logged (${todayRecord.percent}%)`}
                  </span>
                )}
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#C8A44D] transition-all duration-300"
                  style={{
                    width: `${((currentIdx + (selectedOption !== null ? 1 : 0)) / questions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Question Prompt */}
            <div className="space-y-4">
              {currentQuestion.arabicExample && (
                <div className="p-4 sm:p-5 rounded-xl bg-[#FFFCF5] border border-[#C8A44D]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-mushaf text-3xl sm:text-4xl text-[#071A33] leading-relaxed"
                  >
                    {currentQuestion.arabicExample}
                  </p>
                  {currentQuestion.audioRef && (
                    <button
                      type="button"
                      onClick={() => toggleSampleAudio(currentQuestion)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] shrink-0 self-start sm:self-center cursor-pointer"
                    >
                      {playingAudioId === currentQuestion.id ? (
                        <>
                          <Square className="w-3.5 h-3.5 text-[#E5C97B]" />
                          <span>{lang === 'om' ? 'Dhaabi' : 'Stop Audio'}</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-[#E5C97B]" />
                          <span>
                            {lang === 'om' ? 'Sagalee Dhaggeeffadhu' : 'Hear Recitation'}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <h3 className="text-lg sm:text-xl font-bold text-[#0B2545] leading-snug">
                {lang === 'om' ? currentQuestion.questionOm : currentQuestion.questionEn}
              </h3>
            </div>

            {/* Options Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(lang === 'om' ? currentQuestion.optionsOm : currentQuestion.optionsEn).map(
                (opt, idx) => {
                  const answered = selectedOption !== null;
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;

                  let style =
                    'border-slate-200 bg-white text-[#1F2937] hover:border-[#0B2545] hover:bg-[#F2F5F9]/70';
                  if (answered) {
                    if (isCorrect) {
                      style = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (isChosen && !isCorrect) {
                      style = 'border-rose-500 bg-rose-50 text-rose-950';
                    } else {
                      style = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectOption(idx)}
                      className={`p-4 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-3 ${
                        answered ? 'cursor-default' : 'cursor-pointer'
                      } ${style}`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                            answered && isCorrect
                              ? 'bg-emerald-600 text-white'
                              : answered && isChosen && !isCorrect
                                ? 'bg-rose-600 text-white'
                                : 'bg-[#F2F5F9] text-[#0B2545]'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-sm sm:text-[15px] leading-snug">{opt}</span>
                      </span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                }
              )}
            </div>

            {/* Instant Feedback Panel */}
            {selectedOption !== null && (
              <div
                className={`p-4 sm:p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  selectedOption === currentQuestion.correctIndex
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    {selectedOption === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          {lang === 'om' ? 'Maasha Allaah! Deebii sirrii dha.' : 'Correct! Ma sha Allah.'}
                        </span>
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-4 h-4 text-amber-700" />
                        <span>
                          {lang === 'om'
                            ? 'Yaalii gaarii! Deebiin sirrii:'
                            : 'Good try! Correct answer:'}{' '}
                          {(lang === 'om' ? currentQuestion.optionsOm : currentQuestion.optionsEn)[
                            currentQuestion.correctIndex
                          ]}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed opacity-90">
                    {lang === 'om' ? currentQuestion.explanationOm : currentQuestion.explanationEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-[#0B2545] text-white text-xs sm:text-sm font-bold hover:bg-[#071A33] inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span>
                    {currentIdx + 1 < questions.length
                      ? lang === 'om'
                        ? 'Gaaffii Itti Aanu'
                        : 'Next Question'
                      : lang === 'om'
                        ? 'Bu’aa Ilaali'
                        : 'See Score'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Results & Score Summary */
          <div className="space-y-6">
            <div className="rounded-2xl bg-[#0B2545] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>
                    {mode === 'daily'
                      ? lang === 'om'
                        ? 'Qormaanni Guyyaa Xumurame!'
                        : 'Daily Challenge Completed!'
                      : lang === 'om'
                        ? 'Shaakalli Xumurame!'
                        : 'Practice Round Completed!'}
                  </span>
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-bold">
                  {finalScore} / {questions.length} ({finalPercent}%)
                </h3>
                <p className="text-sm text-blue-100/85">
                  {finalPercent >= 80
                    ? lang === 'om'
                      ? 'Raajii! Hubannoon Tajwiidaa fi Qur’aanaa keessan bay’ee gaarii dha.'
                      : 'Excellent mastery of Quran & Tajweed! Keep your daily streak going.'
                    : lang === 'om'
                      ? 'Hojii gaarii! Shaakala dabalataa hojjedhaa qabxii keessan fooyyessaa.'
                      : 'Great effort! Review the explanations and try another round to boost accuracy.'}
                </p>
                {syncNotice === 'saved' && (
                  <p className="text-xs text-emerald-300 font-semibold">
                    {lang === 'om'
                      ? '✓ Qabxiin akkaawuntii barataa keessanitti olkaa’ameera.'
                      : '✓ Score synced to your student account.'}
                  </p>
                )}
                {syncNotice === 'saving' && (
                  <p className="text-xs text-[#E5C97B]">
                    {lang === 'om' ? 'Olkaa’amaa jira...' : 'Syncing score...'}
                  </p>
                )}
                {syncNotice === 'error' && (
                  <p className="text-xs text-amber-300">
                    {lang === 'om'
                      ? 'Meeshaa kana irratti olkaa’ameera (cloud sync hin milkoofne).'
                      : 'Saved locally on this device.'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => startPractice('all')}
                  className="px-4 py-2.5 rounded-xl bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{lang === 'om' ? 'Shaakala Haaraa' : 'Practice Again'}</span>
                </button>
                <SocialShareButton
                  lang={lang}
                  title={
                    lang === 'om'
                      ? `Qormaata Guyyaa Qur’aanaa & Tajwiidaa — ${finalPercent}%!`
                      : `Daily Quran & Tajweed Quiz — ${finalPercent}%!`
                  }
                  text={
                    lang === 'om'
                      ? `Qormaata guyyaa Qur’aanaa fi Tajwiidaa irratti ${finalScore}/${questions.length} (${finalPercent}%) argadheera! Walitti fufinsa guyyaa ${streak}.`
                      : `I scored ${finalScore}/${questions.length} (${finalPercent}%) on today's Quran & Tajweed Quiz! Current streak: ${streak} days.`
                  }
                  tone="dark"
                />
              </div>
            </div>

            {/* Category Mastery Bars */}
            {!compact && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl border border-slate-200 bg-[#F2F5F9]/50 space-y-3">
                  <h4 className="text-sm font-bold text-[#0B2545]">
                    {lang === 'om' ? 'Gahumsa Gosa Gosaan' : 'Topic Mastery Tracker'}
                  </h4>
                  <div className="space-y-3">
                    {(['tajweed', 'makharij', 'madd', 'quran'] as DailyQuizCategory[]).map(
                      (cat) => {
                        const s = stats.categoryStats[cat];
                        const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-medium">
                              <span className="text-slate-700">
                                {lang === 'om'
                                  ? DAILY_QUIZ_CATEGORY_LABELS[cat].om
                                  : DAILY_QUIZ_CATEGORY_LABELS[cat].en}
                              </span>
                              <span className="font-mono tabular-nums text-[#0B2545]">
                                {pct}% ({s.correct}/{s.total})
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-white border border-slate-200 overflow-hidden">
                              <div
                                className="h-full bg-[#0B2545] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Recent Attempts */}
                <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h4 className="text-sm font-bold text-[#0B2545]">
                    {lang === 'om' ? 'Seenaa Qabxii Dhiyoo' : 'Recent Quiz History'}
                  </h4>
                  {stats.history.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {lang === 'om' ? 'Qabxiin hin galmoofne.' : 'No quiz attempts yet.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                      {stats.history.slice(0, 6).map((item, idx) => (
                        <div
                          key={`${item.timestamp}-${idx}`}
                          className="py-2 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#0B2545]">
                              {item.mode === 'daily'
                                ? lang === 'om'
                                  ? 'Qormaata Guyyaa'
                                  : 'Daily Challenge'
                                : lang === 'om'
                                  ? 'Shaakala'
                                  : 'Practice'}{' '}
                              · <span className="font-mono text-slate-500">{item.dateKey}</span>
                            </p>
                          </div>
                          <span
                            className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded-md ${
                              item.percent >= 80
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.percent >= 50
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {item.score}/{item.total} ({item.percent}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
