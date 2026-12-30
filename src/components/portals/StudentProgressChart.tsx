import React, { useMemo, useState } from 'react';
import {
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
import { BarChart3, CheckCircle2, Plus, RotateCcw, TrendingUp, X } from 'lucide-react';
import { Language, LearnerProgress } from '../../types';

export interface WeeklyProgressEntry {
  week: string;
  attendance: number; // 0 - 100
  tajweed: number; // 0 - 100
  note?: string;
}

export interface TajweedSkillScore {
  skill: string;
  score: number; // 0 - 100
}

interface StoredStudentProgress {
  weekly: WeeklyProgressEntry[];
  skills: TajweedSkillScore[];
  isCustom: boolean;
}

const DEFAULT_WEEKLY: WeeklyProgressEntry[] = [
  { week: 'Wk 1', attendance: 78, tajweed: 64, note: 'Makharij baseline' },
  { week: 'Wk 2', attendance: 85, tajweed: 69, note: 'Noon Sakinah' },
  { week: 'Wk 3', attendance: 90, tajweed: 74, note: 'Meem Sakinah' },
  { week: 'Wk 4', attendance: 82, tajweed: 77, note: 'Ghunnah review' },
  { week: 'Wk 5', attendance: 94, tajweed: 81, note: 'Qalqalah drills' },
  { week: 'Wk 6', attendance: 96, tajweed: 84, note: 'Madd rules' },
  { week: 'Wk 7', attendance: 92, tajweed: 87, note: 'Surah recitation' },
  { week: 'Wk 8', attendance: 98, tajweed: 91, note: 'Juz Amma check' },
];

const DEFAULT_SKILLS: TajweedSkillScore[] = [
  { skill: 'Makharij', score: 92 },
  { skill: 'Sifaat', score: 85 },
  { skill: 'Ghunnah', score: 94 },
  { skill: 'Madd', score: 88 },
  { skill: 'Qalqalah', score: 90 },
  { skill: 'Waqf', score: 79 },
];

const STORAGE_PREFIX = 'markaza_student_progress_v1_';

function loadStoredProgress(storageKey: string): StoredStudentProgress {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredStudentProgress;
      if (Array.isArray(parsed.weekly) && parsed.weekly.length > 0 && Array.isArray(parsed.skills)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    weekly: DEFAULT_WEEKLY,
    skills: DEFAULT_SKILLS,
    isCustom: false,
  };
}

interface StudentProgressChartProps {
  lang: Language;
  studentId?: string;
  progress?: Record<string, LearnerProgress>;
}

export const StudentProgressChart: React.FC<StudentProgressChartProps> = ({
  lang,
  studentId = 'default',
  progress = {},
}) => {
  const storageKey = `${STORAGE_PREFIX}${studentId}`;
  const [data, setData] = useState<StoredStudentProgress>(() => loadStoredProgress(storageKey));
  const [chartView, setChartView] = useState<'trend' | 'skills'>('trend');
  const [showLogForm, setShowLogForm] = useState(false);

  const [newWeekLabel, setNewWeekLabel] = useState(`Wk ${data.weekly.length + 1}`);
  const [newAttendance, setNewAttendance] = useState(95);
  const [newTajweed, setNewTajweed] = useState(88);
  const [newNote, setNewNote] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const persist = (next: StoredStudentProgress) => {
    setData(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  // Merge any live Firestore quiz scores into summary stats
  const syncedQuizScores = useMemo(
    () =>
      Object.values(progress)
        .map((p) => p.quizScore)
        .filter((s): s is number => typeof s === 'number'),
    [progress]
  );

  const syncedAvgQuiz = useMemo(() => {
    if (syncedQuizScores.length === 0) return null;
    return Math.round(syncedQuizScores.reduce((a, b) => a + b, 0) / syncedQuizScores.length);
  }, [syncedQuizScores]);

  const completedLessonsCount = useMemo(
    () => Object.values(progress).filter((p) => p.completed).length,
    [progress]
  );

  const avgAttendance = useMemo(() => {
    if (data.weekly.length === 0) return 0;
    return Math.round(data.weekly.reduce((sum, w) => sum + w.attendance, 0) / data.weekly.length);
  }, [data.weekly]);

  const avgTajweed = useMemo(() => {
    if (data.weekly.length === 0) return 0;
    return Math.round(data.weekly.reduce((sum, w) => sum + w.tajweed, 0) / data.weekly.length);
  }, [data.weekly]);

  const latestTrend = useMemo(() => {
    if (data.weekly.length < 2) return 0;
    const prev = data.weekly[data.weekly.length - 2].tajweed;
    const curr = data.weekly[data.weekly.length - 1].tajweed;
    return curr - prev;
  }, [data.weekly]);

  const effectiveSkills = useMemo(() => {
    if (syncedAvgQuiz === null) return data.skills;
    return data.skills.map((s) =>
      s.skill === 'Waqf' ? { ...s, score: Math.max(s.score, syncedAvgQuiz) } : s
    );
  }, [data.skills, syncedAvgQuiz]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newWeekLabel.trim() || `Wk ${data.weekly.length + 1}`;
    const att = Math.max(0, Math.min(100, Number(newAttendance) || 0));
    const taj = Math.max(0, Math.min(100, Number(newTajweed) || 0));
    const existingIdx = data.weekly.findIndex((w) => w.week.toLowerCase() === label.toLowerCase());
    const nextWeekly = [...data.weekly];
    if (existingIdx >= 0) {
      nextWeekly[existingIdx] = { week: label, attendance: att, tajweed: taj, note: newNote.trim() };
    } else {
      nextWeekly.push({ week: label, attendance: att, tajweed: taj, note: newNote.trim() });
    }
    const nextState: StoredStudentProgress = {
      weekly: nextWeekly.slice(-12),
      skills: data.skills,
      isCustom: true,
    };
    persist(nextState);
    setNewWeekLabel(`Wk ${nextState.weekly.length + 1}`);
    setNewNote('');
    setShowLogForm(false);
    setSavedNotice(
      lang === 'om' ? 'Gabaasni torbanii galmaa’eera.' : 'Weekly check-in saved to your chart.'
    );
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleResetSample = () => {
    const reset: StoredStudentProgress = {
      weekly: DEFAULT_WEEKLY,
      skills: DEFAULT_SKILLS,
      isCustom: false,
    };
    persist(reset);
    setNewWeekLabel(`Wk ${DEFAULT_WEEKLY.length + 1}`);
    setSavedNotice(lang === 'om' ? 'Fakkeenyaatti deebi’eera.' : 'Reset to sample 8-week view.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const isOm = lang === 'om';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#A68432]">
              {isOm ? 'Hordoffii Guddina Barataa' : 'Student Progress Tracker'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {data.isCustom
                ? isOm
                  ? 'Galmee dhuunfaa (biraawuzarii keessatti)'
                  : 'Personal log saved in browser'
                : isOm
                  ? 'Mul’ata fakkeenya torban 8'
                  : 'Sample 8-week view'}
            </span>
          </div>
          <h4 className="font-display text-lg sm:text-xl font-bold text-[#0B2545]">
            {isOm
              ? 'Hirmaannaa fi Dandeettii Tajwiidaa'
              : 'Attendance & Tajweed Mastery'}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-[#F2F5F9] rounded-lg gap-1">
            <button
              type="button"
              onClick={() => setChartView('trend')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                chartView === 'trend'
                  ? 'bg-white text-[#0B2545] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{isOm ? 'Adeemsa' : 'Trend'}</span>
            </button>
            <button
              type="button"
              onClick={() => setChartView('skills')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                chartView === 'skills'
                  ? 'bg-white text-[#0B2545] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{isOm ? 'Qabxii Tajwiidaa' : 'Tajweed Skills'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLogForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#E5C97B]" />
            <span>{isOm ? 'Torban Galmee' : 'Log Check-In'}</span>
          </button>

          {data.isCustom && (
            <button
              type="button"
              onClick={handleResetSample}
              title={isOm ? 'Fakkeenyaatti deebi’i' : 'Reset to sample view'}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#0B2545] hover:border-slate-300 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 text-xs font-medium text-[#16803C] bg-[#16803C]/8 border border-[#16803C]/20 rounded-lg px-3 py-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Optional Log Check-In Form */}
      {showLogForm && (
        <form
          onSubmit={handleAddEntry}
          className="bg-[#F2F5F9] border border-slate-200 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#0B2545]">
              {isOm ? 'Hirmaannaa fi Qabxii Tajwiidaa Haaraa Galchi' : 'Record Weekly Attendance & Tajweed Score'}
            </p>
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="text-slate-500 hover:text-[#0B2545] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isOm ? 'Torban' : 'Week Label'}
              </label>
              <input
                type="text"
                required
                value={newWeekLabel}
                onChange={(e) => setNewWeekLabel(e.target.value)}
                placeholder="Wk 9"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#0B2545] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isOm ? 'Hirmaannaa (%)' : 'Attendance (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={newAttendance}
                onChange={(e) => setNewAttendance(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:border-[#0B2545] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isOm ? 'Tajwiida (%)' : 'Tajweed Mastery (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={newTajweed}
                onChange={(e) => setNewTajweed(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:border-[#0B2545] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isOm ? 'Yaadannoo' : 'Focus Note'}
              </label>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder={isOm ? 'Fkn: Madd Laazim' : 'e.g. Madd Lazim'}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#0B2545] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 bg-white rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              {isOm ? 'Haqi' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold text-[#071A33] bg-[#C8A44D] rounded-lg hover:bg-[#d8b762] cursor-pointer"
            >
              {isOm ? 'Olkaa’i' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-[#F2F5F9] border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500">
            {isOm ? 'Giddu-galeessa Hirmaannaa' : 'Avg. Attendance'}
          </p>
          <p className="text-2xl font-bold text-[#0B2545] font-mono tabular-nums mt-0.5">
            {avgAttendance}%
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F2F5F9] border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500">
            {isOm ? 'Dandeettii Tajwiidaa' : 'Avg. Tajweed Score'}
          </p>
          <p className="text-2xl font-bold text-[#A68432] font-mono tabular-nums mt-0.5">
            {avgTajweed}%
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F2F5F9] border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500">
            {isOm ? 'Guddina Torbanii' : 'Latest Week Change'}
          </p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${
              latestTrend >= 0 ? 'text-[#16803C]' : 'text-rose-600'
            }`}
          >
            {latestTrend >= 0 ? `+${latestTrend}` : latestTrend}%
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F2F5F9] border border-slate-200/80">
          <p className="text-[11px] font-medium text-slate-500">
            {syncedAvgQuiz !== null
              ? isOm
                ? 'Qormaata Online (Synced)'
                : 'Synced Quiz Avg.'
              : isOm
                ? 'Barnoota Xumurame'
                : 'Synced Lessons'}
          </p>
          <p className="text-2xl font-bold text-[#0B2545] font-mono tabular-nums mt-0.5">
            {syncedAvgQuiz !== null ? `${syncedAvgQuiz}%` : completedLessonsCount}
          </p>
        </div>
      </div>

      {/* Recharts Canvas */}
      <div className="h-[290px] w-full pt-2">
        {chartView === 'trend' ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data.weekly}
              margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="week"
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value, name) => [`${value}%`, String(name)]}
                contentStyle={{
                  backgroundColor: '#0B2545',
                  borderColor: '#C8A44D',
                  borderRadius: 10,
                  color: '#FFFFFF',
                  fontSize: 12,
                }}
                labelStyle={{ color: '#E5C97B', fontWeight: 700, marginBottom: 4 }}
                itemStyle={{ color: '#F8FAFC' }}
              />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                iconType="circle"
              />
              <ReferenceLine
                y={85}
                stroke="#16803C"
                strokeDasharray="4 4"
                label={{
                  value: isOm ? 'Galma 85%' : '85% Target',
                  position: 'insideTopRight',
                  fill: '#16803C',
                  fontSize: 11,
                }}
              />
              <Bar
                dataKey="attendance"
                name={isOm ? 'Hirmaannaa' : 'Attendance'}
                fill="#0B2545"
                radius={[6, 6, 0, 0]}
                maxBarSize={38}
              />
              <Line
                type="monotone"
                dataKey="tajweed"
                name={isOm ? 'Tajwiida' : 'Tajweed Mastery'}
                stroke="#C8A44D"
                strokeWidth={3}
                dot={{ r: 4, fill: '#C8A44D', stroke: '#0B2545', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: '#E5C97B', stroke: '#0B2545', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={effectiveSkills}
              layout="vertical"
              margin={{ top: 8, right: 24, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="skill"
                width={78}
                tick={{ fontSize: 12, fill: '#0B2545', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => [`${value}%`, isOm ? 'Qabxii' : 'Mastery']}
                contentStyle={{
                  backgroundColor: '#0B2545',
                  borderColor: '#C8A44D',
                  borderRadius: 10,
                  color: '#FFFFFF',
                  fontSize: 12,
                }}
                labelStyle={{ color: '#E5C97B', fontWeight: 700 }}
                itemStyle={{ color: '#F8FAFC' }}
              />
              <ReferenceLine x={85} stroke="#16803C" strokeDasharray="4 4" />
              <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={24}>
                {effectiveSkills.map((entry) => (
                  <Cell
                    key={entry.skill}
                    fill={entry.score >= 88 ? '#0B2545' : entry.score >= 80 ? '#C8A44D' : '#64748B'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Footer Note */}
      <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 leading-relaxed">
        {isOm
          ? 'Barsii Cuquliisaan hirmaannaa agarsiisa; sararri Warqee ammoo guddina qabxii Tajwiidaa agarsiisa. Galmi barnootaa 85% dha.'
          : 'Navy bars show weekly attendance rate; the gold line tracks Tajweed mastery progression against the 85% mastery target.'}
      </p>
    </div>
  );
};
