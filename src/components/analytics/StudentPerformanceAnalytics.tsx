import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BarChart3,
  BookOpenCheck,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { Language, LearnerProgress, UserProfile } from '../../types';
import { INITIAL_HONOR_ROLL, HonorRollEntry } from '../../data/orgStore';
import { downloadAcademicReportCardPdf, ReportAttendanceRow } from '../../lib/academicReportPdf';

export interface HifzMilestonePoint {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  juzCompleted: number; // 0..30 cumulative
  sabaqPages: number;
  sabqiPages: number;
  manzilPages: number;
  quizScore?: number; // 0..100
  note?: string;
}

interface QuizHistoryEntry {
  dateKey: string;
  score: number;
  total: number;
  percent: number;
  mode: 'daily' | 'practice';
  category: string;
  timestamp: string;
}

interface StoredQuizBlob {
  history?: QuizHistoryEntry[];
  categoryStats?: Record<string, { correct: number; total: number }>;
}

const DEFAULT_STUDENT_MILESTONES: HifzMilestonePoint[] = [
  { id: 'ms-1', date: '2026-07-05', label: 'Juz 30 (Amma)', juzCompleted: 1, sabaqPages: 4, sabqiPages: 6, manzilPages: 10, quizScore: 72, note: 'Surah An-Naba to An-Nas' },
  { id: 'ms-2', date: '2026-07-24', label: 'Juz 29 (Tabarak)', juzCompleted: 2, sabaqPages: 5, sabqiPages: 8, manzilPages: 12, quizScore: 78, note: 'Surah Al-Mulk fluent' },
  { id: 'ms-3', date: '2026-08-15', label: 'Juz 28 (Qad Sami)', juzCompleted: 3, sabaqPages: 5, sabqiPages: 10, manzilPages: 15, quizScore: 81, note: 'Improved Ghunnah' },
  { id: 'ms-4', date: '2026-09-04', label: 'Juz 27 (Qala Fama)', juzCompleted: 4, sabaqPages: 6, sabqiPages: 12, manzilPages: 18, quizScore: 85, note: 'Madd rules strong' },
  { id: 'ms-5', date: '2026-09-25', label: 'Juz 26 (Ha Meem)', juzCompleted: 5, sabaqPages: 6, sabqiPages: 12, manzilPages: 20, quizScore: 88, note: 'Completed Last 5 Juz!' },
  { id: 'ms-6', date: '2026-10-18', label: 'Juz 1 (Alif Lam Meem)', juzCompleted: 6, sabaqPages: 7, sabqiPages: 14, manzilPages: 22, quizScore: 90, note: 'Al-Baqarah opening' },
  { id: 'ms-7', date: '2026-11-12', label: 'Juz 2 (Sayaqool)', juzCompleted: 7, sabaqPages: 7, sabqiPages: 16, manzilPages: 24, quizScore: 92, note: 'Clean Tajweed oral test' },
  { id: 'ms-8', date: '2026-12-08', label: 'Juz 3 (Tilkar Rusul)', juzCompleted: 8, sabaqPages: 8, sabqiPages: 16, manzilPages: 26, quizScore: 94, note: 'Distinction in Hifz review' },
];

const DEFAULT_CATEGORY_SCORES = [
  { category: 'Tajweed', accuracy: 88 },
  { category: 'Makharij', accuracy: 84 },
  { category: 'Madd', accuracy: 91 },
  { category: 'Quran & Hifz', accuracy: 93 },
];

const STORAGE_PREFIX = 'markaza_hifz_analytics_v1_';
const DAILY_QUIZ_PREFIX = 'markaza_daily_quran_quiz_v1_';

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function loadMilestones(key: string): HifzMilestonePoint[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as HifzMilestonePoint[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_STUDENT_MILESTONES;
}

function loadLocalQuizBlob(studentKey: string): StoredQuizBlob | null {
  try {
    const raw = localStorage.getItem(`${DAILY_QUIZ_PREFIX}${studentKey}`);
    if (raw) return JSON.parse(raw) as StoredQuizBlob;
    const guestRaw = localStorage.getItem(`${DAILY_QUIZ_PREFIX}guest`);
    if (guestRaw) return JSON.parse(guestRaw) as StoredQuizBlob;
  } catch {
    // ignore storage errors
  }
  return null;
}

function loadHonorRoll(): HonorRollEntry[] {
  try {
    const raw = localStorage.getItem('markaza_honor_roll_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as HonorRollEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_HONOR_ROLL;
}

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export interface StudentPerformanceAnalyticsProps {
  lang: Language;
  mode?: 'student' | 'admin';
  studentId?: string;
  studentName?: string;
  progress?: Record<string, LearnerProgress>;
  students?: UserProfile[];
}

export const StudentPerformanceAnalytics: React.FC<StudentPerformanceAnalyticsProps> = ({
  lang,
  mode = 'student',
  studentId = 'guest',
  studentName,
  progress = {},
  students = [],
}) => {
  const isOm = lang === 'om';
  const storageKey = `${STORAGE_PREFIX}${mode === 'admin' ? 'admin_cohort' : studentId}`;
  const [milestones, setMilestones] = useState<HifzMilestonePoint[]>(() =>
    loadMilestones(storageKey)
  );
  const [range, setRange] = useState<'all' | '30d' | '90d' | '180d'>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add milestone form state
  const [mLabel, setMLabel] = useState('');
  const [mDate, setMDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mJuz, setMJuz] = useState(() => {
    const max = milestones.reduce((acc, m) => Math.max(acc, m.juzCompleted), 0);
    return Math.min(30, max + 1);
  });
  const [mSabaq, setMSabaq] = useState(6);
  const [mSabqi, setMSabqi] = useState(12);
  const [mManzil, setMManzil] = useState(20);
  const [mQuiz, setMQuiz] = useState(90);
  const [mNote, setMNote] = useState('');
  const [toast, setToast] = useState('');

  const persistMilestones = (next: HifzMilestonePoint[]) => {
    const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
    setMilestones(sorted);
    try {
      localStorage.setItem(storageKey, JSON.stringify(sorted));
    } catch {
      // ignore quota errors
    }
  };

  // Range filter cutoff
  const cutoffIso = useMemo(() => {
    if (range === 'all') return '';
    const days = range === '30d' ? 30 : range === '90d' ? 90 : 180;
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }, [range]);

  const filteredMilestones = useMemo(() => {
    const base = cutoffIso ? milestones.filter((m) => m.date >= cutoffIso) : milestones;
    return base.length > 0 ? base : milestones;
  }, [milestones, cutoffIso]);

  // Quiz score series combining milestones + DailyQuranQuiz localStorage + live Firestore progress
  const quizSeries = useMemo(() => {
    const points: { date: string; label: string; score: number; rollingAvg: number; source: string }[] = [];

    filteredMilestones.forEach((m) => {
      if (typeof m.quizScore === 'number') {
        points.push({
          date: m.date,
          label: formatShortDate(m.date),
          score: m.quizScore,
          rollingAvg: m.quizScore,
          source: m.label,
        });
      }
    });

    if (mode === 'student') {
      const localBlob = loadLocalQuizBlob(studentId);
      if (localBlob?.history?.length) {
        [...localBlob.history]
          .reverse()
          .slice(-10)
          .forEach((h) => {
            if (!cutoffIso || h.dateKey >= cutoffIso) {
              points.push({
                date: h.dateKey,
                label: formatShortDate(h.dateKey),
                score: h.percent,
                rollingAvg: h.percent,
                source: h.mode === 'daily' ? 'Daily Quiz' : 'Practice Quiz',
              });
            }
          });
      }

      Object.values(progress).forEach((p) => {
        if (typeof p.quizScore === 'number') {
          const matchDate = p.lessonId.match(/\d{4}-\d{2}-\d{2}/)?.[0] || new Date().toISOString().slice(0, 10);
          if (!cutoffIso || matchDate >= cutoffIso) {
            points.push({
              date: matchDate,
              label: formatShortDate(matchDate),
              score: p.quizScore,
              rollingAvg: p.quizScore,
              source: p.lessonId.startsWith('daily-quiz') ? 'Synced Daily Quiz' : p.lessonId,
            });
          }
        }
      });
    }

    points.sort((a, b) => a.date.localeCompare(b.date));

    // Compute 3-point rolling average trendline
    return points.map((pt, idx) => {
      const slice = points.slice(Math.max(0, idx - 2), idx + 1);
      const avg = Math.round(slice.reduce((s, item) => s + item.score, 0) / slice.length);
      return { ...pt, rollingAvg: avg };
    });
  }, [filteredMilestones, mode, studentId, progress, cutoffIso]);

  // Category accuracy chart (student mode uses live DailyQuiz stats if available)
  const categoryData = useMemo(() => {
    if (mode === 'student') {
      const localBlob = loadLocalQuizBlob(studentId);
      const stats = localBlob?.categoryStats;
      if (stats) {
        const rows = [
          { key: 'tajweed', category: isOm ? 'Tajwiida' : 'Tajweed' },
          { key: 'makharij', category: isOm ? 'Makharija' : 'Makharij' },
          { key: 'madd', category: isOm ? 'Maddii' : 'Madd' },
          { key: 'quran', category: isOm ? 'Qur’aana' : 'Quran & Hifz' },
        ];
        const hasAny = rows.some((r) => (stats[r.key]?.total || 0) > 0);
        if (hasAny) {
          return rows.map((r) => {
            const item = stats[r.key];
            const acc = item && item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
            return { category: r.category, accuracy: acc };
          });
        }
      }
    }
    return DEFAULT_CATEGORY_SCORES.map((c) => ({
      category:
        isOm && c.category === 'Tajweed'
          ? 'Tajwiida'
          : isOm && c.category === 'Makharij'
            ? 'Makharija'
            : isOm && c.category === 'Madd'
              ? 'Maddii'
              : isOm && c.category === 'Quran & Hifz'
                ? 'Qur’aana & Hifzii'
                : c.category,
      accuracy: c.accuracy,
    }));
  }, [mode, studentId, isOm]);

  // Admin branch/cohort chart
  const honorRoll = useMemo(() => loadHonorRoll(), []);
  const branchChartData = useMemo(() => {
    const map = new Map<string, { branch: string; avgJuz: number; totalJuz: number; students: number }>();
    honorRoll.forEach((h) => {
      const shortName = h.branchName.replace(/^Damee\s+/i, '');
      const prev = map.get(shortName) || { branch: shortName, avgJuz: 0, totalJuz: 0, students: 0 };
      prev.totalJuz += h.juzCompleted;
      prev.students += 1;
      prev.avgJuz = Math.round((prev.totalJuz / prev.students) * 10) / 10;
      map.set(shortName, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.totalJuz - a.totalJuz);
  }, [honorRoll]);

  // KPI metrics
  const currentJuz = useMemo(
    () =>
      mode === 'admin'
        ? Math.round(
            (honorRoll.reduce((sum, h) => sum + h.juzCompleted, 0) / Math.max(1, honorRoll.length)) * 10
          ) / 10
        : milestones.reduce((max, m) => Math.max(max, m.juzCompleted), 0),
    [mode, honorRoll, milestones]
  );
  const juzPercent = Math.min(100, Math.round((currentJuz / 30) * 100));

  const avgQuizScore = useMemo(() => {
    if (quizSeries.length === 0) return 0;
    return Math.round(quizSeries.reduce((sum, q) => sum + q.score, 0) / quizSeries.length);
  }, [quizSeries]);

  const quizDelta = useMemo(() => {
    if (quizSeries.length < 2) return 0;
    return quizSeries[quizSeries.length - 1].score - quizSeries[0].score;
  }, [quizSeries]);

  const totalSabaqPages = useMemo(
    () => filteredMilestones.reduce((sum, m) => sum + m.sabaqPages, 0),
    [filteredMilestones]
  );

  const areaChartData = useMemo(
    () =>
      filteredMilestones.map((m) => ({
        dateLabel: formatShortDate(m.date),
        juz: m.juzCompleted,
        milestone: m.label,
        sabaq: m.sabaqPages,
        sabqi: m.sabqiPages,
        manzil: m.manzilPages,
      })),
    [filteredMilestones]
  );

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: HifzMilestonePoint = {
      id: `ms-${Date.now()}`,
      date: mDate || new Date().toISOString().slice(0, 10),
      label: mLabel.trim() || `Juz ${mJuz} Milestone`,
      juzCompleted: Math.max(0, Math.min(30, Number(mJuz) || 0)),
      sabaqPages: Math.max(0, Number(mSabaq) || 0),
      sabqiPages: Math.max(0, Number(mSabqi) || 0),
      manzilPages: Math.max(0, Number(mManzil) || 0),
      quizScore: Math.max(0, Math.min(100, Number(mQuiz) || 0)),
      note: mNote.trim(),
    };
    persistMilestones([...milestones, entry]);
    setMLabel('');
    setMNote('');
    setMJuz((prev) => Math.min(30, prev + 1));
    setShowAddForm(false);
    setToast(isOm ? 'Milkiin Hifzii haaraan galmaa’eera.' : 'New Hifz milestone added.');
    window.setTimeout(() => setToast(''), 3000);
  };

  const handleDeleteMilestone = (id: string) => {
    const next = milestones.filter((m) => m.id !== id);
    if (next.length === 0) return;
    persistMilestones(next);
  };

  const handleReset = () => {
    persistMilestones(DEFAULT_STUDENT_MILESTONES);
    setToast(isOm ? 'Daataan fakkeenyaatti deebi’eera.' : 'Reset to default milestone baseline.');
    window.setTimeout(() => setToast(''), 3000);
  };

  const handleExportCsv = () => {
    const headers = ['Date', 'Milestone', 'Juz Completed', 'Sabaq Pages', 'Sabqi Pages', 'Manzil Pages', 'Quiz Score (%)', 'Note'];
    const rows = milestones.map((m) =>
      [m.date, m.label, m.juzCompleted, m.sabaqPages, m.sabqiPages, m.manzilPages, m.quizScore ?? '', m.note ?? '']
        .map(csvEscape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `markaza-hifz-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportReportCardPdf = () => {
    const defaultAttendance: ReportAttendanceRow[] = [
      { week: 'Wk 1', attendance: 78, tajweed: 64, note: 'Makharij baseline' },
      { week: 'Wk 2', attendance: 85, tajweed: 69, note: 'Noon Sakinah' },
      { week: 'Wk 3', attendance: 90, tajweed: 74, note: 'Meem Sakinah' },
      { week: 'Wk 4', attendance: 82, tajweed: 77, note: 'Ghunnah review' },
      { week: 'Wk 5', attendance: 94, tajweed: 81, note: 'Qalqalah drills' },
      { week: 'Wk 6', attendance: 96, tajweed: 84, note: 'Madd rules' },
      { week: 'Wk 7', attendance: 92, tajweed: 87, note: 'Surah recitation' },
      { week: 'Wk 8', attendance: 98, tajweed: 91, note: 'Juz Amma check' },
    ];
    let attendanceRows: ReportAttendanceRow[] = defaultAttendance;
    try {
      const raw =
        localStorage.getItem(`markaza_student_progress_v1_${studentId}`) ||
        localStorage.getItem('markaza_student_progress_v1_default');
      if (raw) {
        const parsed = JSON.parse(raw) as { weekly?: ReportAttendanceRow[] };
        if (Array.isArray(parsed.weekly) && parsed.weekly.length > 0) {
          attendanceRows = parsed.weekly;
        }
      }
    } catch {
      // fall back to baseline rows
    }

    const avgAttendance =
      attendanceRows.length > 0
        ? Math.round(
            attendanceRows.reduce((sum, r) => sum + r.attendance, 0) / attendanceRows.length
          )
        : 0;

    const refId = downloadAcademicReportCardPdf({
      institutionName: "Markaza Qur'aanaa",
      studentName:
        mode === 'admin'
          ? 'School-Wide Cohort Summary'
          : studentName || 'Enrolled Student',
      mode,
      trackLabel: mode === 'admin' ? 'All Hifz & Tajweed Branches' : 'Hifz & Tajweed Track',
      currentJuz,
      avgQuizScore,
      avgAttendance,
      milestones: filteredMilestones,
      attendanceRows,
      categoryRows: categoryData,
      quizRows: quizSeries.map((q) => ({ date: q.date, source: q.source, score: q.score })),
    });
    setToast(
      isOm
        ? `Gabaasni barnootaa fi hirmaannaa PDF (${refId}) buufameera.`
        : `Academic Report Card & Attendance PDF (${refId}) downloaded.`
    );
    window.setTimeout(() => setToast(''), 3500);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="pattern-royal text-white p-5 sm:p-6 border-b border-[#C8A44D]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4" />
            <span>
              {mode === 'admin'
                ? isOm
                  ? 'Xiinxala Raawwii Barattootaa (Bulchiinsa)'
                  : 'School-Wide Student Performance Analytics'
                : isOm
                  ? 'Xiinxala Hifzii fi Qabxii Qormaataa'
                  : 'Student Hifz & Quiz Performance Analytics'}
            </span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
            {mode === 'admin'
              ? isOm
                ? 'Guddina Hifzii fi Qabxii Barattootaa'
                : 'Hifz Milestones & Quiz Trends'
              : studentName
                ? `${studentName} — ${isOm ? 'Guddina Hifzii' : 'Performance Dashboard'}`
                : isOm
                  ? 'Guddina Hifzii fi Qabxii Kee'
                  : 'Your Hifz & Quiz Analytics'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/85">
            {isOm
              ? 'Juz’oota xumuraman, Sabaq/Sabqii/Manzil fi jijjiirama qabxii qormaataa yeroo waliin hordofaa.'
              : 'Track cumulative Juz milestones, Sabaq/Sabqi/Manzil pace, and quiz accuracy trends over time.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-white/10 rounded-lg gap-1">
            {(
              [
                { id: 'all', om: 'Hunda', en: 'All' },
                { id: '30d', om: 'Guy 30', en: '30d' },
                { id: '90d', om: 'Guy 90', en: '90d' },
                { id: '180d', om: 'Ji 6', en: '6m' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  range === opt.id ? 'bg-[#C8A44D] text-[#071A33]' : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                {isOm ? opt.om : opt.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] cursor-pointer"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isOm ? 'Milkiin Dabali' : 'Log Milestone'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportReportCardPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-[#0B2545] text-xs font-bold hover:bg-[#F8F2E2] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#A68432]" />
            <span>{isOm ? 'Gabaasa PDF' : 'Report Card PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20 border border-white/20 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-800">
          ✓ {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-[#F2F5F9]/60">
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {mode === 'admin'
                ? isOm
                  ? 'Giddugaleessa Juz’ii'
                  : 'Avg Honor Roll Juz'
                : isOm
                  ? 'Hifzii Xumurame'
                  : 'Hifz Completed'}
            </span>
            <BookOpenCheck className="w-4 h-4 text-[#C8A44D]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B2545]">
            {currentJuz} <span className="text-sm font-medium text-slate-500">/ 30 Juz</span>
          </p>
          <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-[#0B2545]" style={{ width: `${juzPercent}%` }} />
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {isOm ? 'Giddugaleessa Qabxii' : 'Avg Quiz Score'}
            </span>
            <Target className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B2545]">
            {avgQuizScore}%
          </p>
          <p className={`text-xs font-semibold ${quizDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {quizDelta >= 0 ? `+${quizDelta}%` : `${quizDelta}%`}{' '}
            {isOm ? 'jijjiirama' : 'over range'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {mode === 'admin'
                ? isOm
                  ? 'Barattoota Galmaa’an'
                  : 'Tracked Students'
                : isOm
                  ? 'Milkiilee Galmaa’an'
                  : 'Milestones Logged'}
            </span>
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B2545]">
            {mode === 'admin' ? Math.max(honorRoll.length, students.length) : filteredMilestones.length}
          </p>
          <p className="text-xs text-slate-500">
            {mode === 'admin'
              ? `${honorRoll.filter((h) => h.juzCompleted >= 30).length} ${isOm ? 'Haafizoota' : 'Full Hafiz'}`
              : `${totalSabaqPages} ${isOm ? 'fuula Sabaq' : 'Sabaq pages'}`}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {isOm ? 'Qormaata Galmaa’e' : 'Quiz Checkpoints'}
            </span>
            <TrendingUp className="w-4 h-4 text-[#0B2545]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B2545]">
            {quizSeries.length}
          </p>
          <p className="text-xs text-slate-500">
            {isOm ? 'Kaayyoo mastery: 80%+' : 'Mastery benchmark: 80%+'}
          </p>
        </div>
      </div>

      {/* Add Milestone Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddMilestone}
          className="p-5 sm:p-6 bg-[#FFFCF5] border-b border-[#C8A44D]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Maqaa Milkii / Juz’ii' : 'Milestone Label / Surah'}
            </label>
            <input
              type="text"
              required
              value={mLabel}
              onChange={(e) => setMLabel(e.target.value)}
              placeholder={isOm ? 'fkn. Juz 4 (Lan Tanaaloo)' : 'e.g. Juz 4 (Lan Tanaloo)'}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Guyyaa' : 'Date'}
            </label>
            <input
              type="date"
              required
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Juz’ii Xumurame (0–30)' : 'Total Juz Completed (0–30)'}
            </label>
            <input
              type="number"
              min={0}
              max={30}
              required
              value={mJuz}
              onChange={(e) => setMJuz(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Fuula Sabaq' : 'Sabaq Pages'}
            </label>
            <input
              type="number"
              min={0}
              max={604}
              value={mSabaq}
              onChange={(e) => setMSabaq(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Fuula Sabqii' : 'Sabqi Pages'}
            </label>
            <input
              type="number"
              min={0}
              max={604}
              value={mSabqi}
              onChange={(e) => setMSabqi(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Fuula Manzil' : 'Manzil Pages'}
            </label>
            <input
              type="number"
              min={0}
              max={604}
              value={mManzil}
              onChange={(e) => setMManzil(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Qabxii Qormaataa (%)' : 'Quiz Score (%)'}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={mQuiz}
              onChange={(e) => setMQuiz(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Yaadannoo Barsiisaa' : 'Teacher / Self Note'}
            </label>
            <input
              type="text"
              value={mNote}
              onChange={(e) => setMNote(e.target.value)}
              placeholder={isOm ? 'Qulqullina Tajwiidaa fi irra deebii...' : 'Tajweed precision or revision notes...'}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer"
            >
              {isOm ? 'Olkaa’i' : 'Save Entry'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title={isOm ? 'Deebisi' : 'Reset baseline'}
              className="p-2 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Charts Grid */}
      <div className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Chart 1: Hifz Memorization Milestones Over Time */}
          <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">
                  {isOm ? 'Guddina Hifzii Yeroo Waliin (Juz 0–30)' : 'Hifz Memorization Milestones Over Time'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isOm ? 'Lakkoofsa Juz’oota walitti qabamanii' : 'Cumulative Juz completed across recorded checkpoints'}
                </p>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#F8F2E2] text-[#A68432]">
                {juzPercent}%
              </span>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="hifzGoldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C8A44D" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#C8A44D" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis domain={[0, 30]} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B2545',
                      border: '1px solid #C8A44D',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [`${String(value)} Juz`, isOm ? 'Hifzii' : 'Completed']}
                    labelFormatter={(label, payload) =>
                      payload?.[0]?.payload?.milestone
                        ? `${String(label)} — ${payload[0].payload.milestone}`
                        : String(label)
                    }
                  />
                  <ReferenceLine
                    y={30}
                    stroke="#0F766E"
                    strokeDasharray="4 4"
                    label={{ value: '30 Juz', position: 'insideTopRight', fill: '#0F766E', fontSize: 10 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="juz"
                    stroke="#0B2545"
                    strokeWidth={2.5}
                    fill="url(#hifzGoldFill)"
                    dot={{ r: 4, fill: '#C8A44D', stroke: '#0B2545', strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: '#C8A44D', stroke: '#0B2545', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Quiz Scores Over Time */}
          <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">
                  {isOm ? 'Qabxii Qormaataa fi Tajwiidaa Yeroo Waliin' : 'Quiz Scores & Mastery Trend Over Time'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isOm ? 'Qabxii dhuunfaa fi giddugaleessa tarkaanfii' : 'Individual scores paired with rolling average trendline'}
                </p>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                Avg {avgQuizScore}%
              </span>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={quizSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B2545',
                      border: '1px solid #C8A44D',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name: unknown) => [
                      `${String(value)}%`,
                      name === 'score'
                        ? isOm
                          ? 'Qabxii'
                          : 'Quiz Score'
                        : isOm
                          ? 'Giddugaleessa'
                          : 'Rolling Avg',
                    ]}
                    labelFormatter={(label, payload) =>
                      payload?.[0]?.payload?.source
                        ? `${String(label)} · ${payload[0].payload.source}`
                        : String(label)
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <ReferenceLine
                    y={80}
                    stroke="#0F766E"
                    strokeDasharray="4 4"
                    label={{ value: '80%', position: 'insideTopRight', fill: '#0F766E', fontSize: 10 }}
                  />
                  <Bar
                    dataKey="score"
                    name={isOm ? 'Qabxii Qormaataa' : 'Quiz Score'}
                    fill="#0B2545"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={28}
                  />
                  <Line
                    type="monotone"
                    dataKey="rollingAvg"
                    name={isOm ? 'Giddugaleessa' : 'Rolling Avg'}
                    stroke="#C8A44D"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#C8A44D' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Sabaq / Sabqi / Manzil Pace */}
          <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#0B2545]">
                {isOm ? 'Wal-morkii Sabaq · Sabqii · Manzil' : 'Sabaq, Sabqi & Manzil Revision Balance'}
              </h3>
              <p className="text-xs text-slate-500">
                {isOm ? 'Fuula haaraa, irra deebii dhiyoo fi irra deebii durii' : 'Pages memorized vs. recent and long-term revision'}
              </p>
            </div>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={areaChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B2545',
                      border: '1px solid #C8A44D',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="sabaq" name="Sabaq" fill="#C8A44D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sabqi" name="Sabqi" fill="#0F766E" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="manzil" name="Manzil" fill="#0B2545" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Category Mastery (Student) OR Branch Juz Distribution (Admin) */}
          <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#0B2545]">
                {mode === 'admin'
                  ? isOm
                    ? 'Juz’ii Xumurame Damee Dameen'
                    : 'Total Juz Completed by Branch'
                  : isOm
                    ? 'Sirrummaa Qormaataa Gosa Gosaan'
                    : 'Quiz Accuracy by Topic'}
              </h3>
              <p className="text-xs text-slate-500">
                {mode === 'admin'
                  ? isOm
                    ? 'Raawwii dameelee Honor Roll irraa'
                    : 'Aggregated from verified Honor Roll milestones'
                  : isOm
                    ? 'Qormaata guyyaa fi shaakala irraa walitti qabame'
                    : 'Synced from your Daily Quiz performance'}
              </p>
            </div>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {mode === 'admin' ? (
                  <BarChart
                    data={branchChartData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      type="category"
                      dataKey="branch"
                      width={110}
                      tick={{ fontSize: 10, fill: '#334155' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B2545',
                        border: '1px solid #C8A44D',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="totalJuz" name="Total Juz" fill="#0B2545" radius={[0, 5, 5, 0]} />
                  </BarChart>
                ) : (
                  <BarChart
                    data={categoryData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={96}
                      tick={{ fontSize: 11, fill: '#334155' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B2545',
                        border: '1px solid #C8A44D',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [`${String(val)}%`, isOm ? 'Sirrummaa' : 'Accuracy']}
                    />
                    <Bar dataKey="accuracy" radius={[0, 5, 5, 0]} barSize={22}>
                      {categoryData.map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={idx === 0 ? '#0B2545' : idx === 1 ? '#0F766E' : idx === 2 ? '#C8A44D' : '#1E40AF'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Milestone Timeline Table */}
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-[#F2F5F9] border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-bold text-[#0B2545] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#C8A44D]" />
              <span>
                {mode === 'admin'
                  ? isOm
                    ? 'Tarree Milkiilee Hifzii Barattootaa'
                    : 'Cohort Honor Roll & Hifz Milestones'
                  : isOm
                    ? 'Tarree Milkiilee Hifzii Keetii'
                    : 'Recorded Hifz Milestone Log'}
              </span>
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              {mode === 'admin' ? `${honorRoll.length} entries` : `${milestones.length} entries`}
            </span>
          </div>
          <div className="overflow-x-auto">
            {mode === 'admin' ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">{isOm ? 'Barataa' : 'Student'}</th>
                    <th className="px-4 py-2.5">{isOm ? 'Damee' : 'Branch'}</th>
                    <th className="px-4 py-2.5">{isOm ? 'Barsiisaa' : 'Teacher'}</th>
                    <th className="px-4 py-2.5">{isOm ? 'Juz’ii' : 'Juz'}</th>
                    <th className="px-4 py-2.5">{isOm ? 'Guyyaa' : 'Completed'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {honorRoll.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold text-[#0B2545]">{h.studentName}</td>
                      <td className="px-4 py-2.5 text-slate-600">{h.branchName}</td>
                      <td className="px-4 py-2.5 text-slate-600">{h.teacherName}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#A68432]">
                        {h.juzCompleted} / 30
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{h.completedDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">{isOm ? 'Guyyaa' : 'Date'}</th>
                    <th className="px-4 py-2.5">{isOm ? 'Milkii / Juz’ii' : 'Milestone'}</th>
                    <th className="px-4 py-2.5">Juz</th>
                    <th className="px-4 py-2.5">Sabaq / Sabqi / Manzil</th>
                    <th className="px-4 py-2.5">{isOm ? 'Qormaata' : 'Quiz'}</th>
                    <th className="px-4 py-2.5 text-right">{isOm ? 'Haqi' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...milestones].reverse().map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap">{m.date}</td>
                      <td className="px-4 py-2.5 font-semibold text-[#0B2545]">
                        {m.label}
                        {m.note && <p className="font-normal text-[11px] text-slate-500">{m.note}</p>}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#A68432] whitespace-nowrap">
                        {m.juzCompleted} / 30
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                        {m.sabaqPages} / {m.sabqiPages} / {m.manzilPages}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {typeof m.quizScore === 'number' ? (
                          <span
                            className={`font-mono font-bold px-2 py-0.5 rounded ${
                              m.quizScore >= 85
                                ? 'bg-emerald-100 text-emerald-800'
                                : m.quizScore >= 70
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {m.quizScore}%
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteMilestone(m.id)}
                          disabled={milestones.length <= 1}
                          aria-label="Remove milestone"
                          className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
