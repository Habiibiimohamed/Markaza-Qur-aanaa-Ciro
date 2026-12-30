import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Flame,
  Plus,
  Settings2,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { Language } from '../../types';
import { ALL_SURAHS_META } from '../../data/quranReciters';

export type RevisionKind = 'sabaq' | 'sabqi' | 'manzil';
export type RetentionQuality = 'strong' | 'good' | 'review';

export interface DailyHifzLog {
  id: string;
  date: string; // YYYY-MM-DD
  kind: RevisionKind;
  juz: number; // 1..30
  surahNumber: number;
  surahName: string;
  ayahRange?: string;
  pages: number;
  quality: RetentionQuality;
  note?: string;
  createdAt: string;
}

export interface DailyHifzTargets {
  sabaqPages: number;
  sabqiPages: number;
  manzilPages: number;
}

interface StoredHifzTracker {
  targets: DailyHifzTargets;
  logs: DailyHifzLog[];
}

const DEFAULT_TARGETS: DailyHifzTargets = {
  sabaqPages: 2,
  sabqiPages: 5,
  manzilPages: 20, // 1 Juz
};

const STORAGE_PREFIX = 'markaza_daily_hifz_tracker_v1_';

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getLast7Days(todayIso: string): { iso: string; label: string }[] {
  const base = new Date(`${todayIso}T12:00:00`);
  const list: { iso: string; label: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    list.push({
      iso,
      label: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
    });
  }
  return list;
}

function loadTracker(key: string): StoredHifzTracker {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredHifzTracker>;
      return {
        targets: {
          sabaqPages: Math.max(0.5, Number(parsed.targets?.sabaqPages) || DEFAULT_TARGETS.sabaqPages),
          sabqiPages: Math.max(1, Number(parsed.targets?.sabqiPages) || DEFAULT_TARGETS.sabqiPages),
          manzilPages: Math.max(1, Number(parsed.targets?.manzilPages) || DEFAULT_TARGETS.manzilPages),
        },
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  const today = getTodayIso();
  return {
    targets: DEFAULT_TARGETS,
    logs: [
      {
        id: 'seed-1',
        date: today,
        kind: 'sabaq',
        juz: 30,
        surahNumber: 78,
        surahName: 'An-Naba',
        ayahRange: '1–20',
        pages: 1,
        quality: 'strong',
        note: 'Clear Ghunnah & Qalqalah',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'seed-2',
        date: today,
        kind: 'sabqi',
        juz: 30,
        surahNumber: 79,
        surahName: 'An-Naziat',
        ayahRange: '1–46',
        pages: 2,
        quality: 'good',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function computeStreak(logs: DailyHifzLog[], todayIso: string): number {
  const days = new Set(logs.map((l) => l.date));
  let streak = 0;
  const cursor = new Date(`${todayIso}T12:00:00`);
  if (!days.has(todayIso)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (days.has(iso)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

interface DailyHifzTrackerProps {
  lang: Language;
  studentId?: string;
}

export const DailyHifzTracker: React.FC<DailyHifzTrackerProps> = ({
  lang,
  studentId = 'default',
}) => {
  const isOm = lang === 'om';
  const todayIso = useMemo(() => getTodayIso(), []);
  const storageKey = `${STORAGE_PREFIX}${studentId}`;
  const [data, setData] = useState<StoredHifzTracker>(() => loadTracker(storageKey));
  const [showTargets, setShowTargets] = useState(false);

  // Target editor state
  const [tSabaq, setTSabaq] = useState(data.targets.sabaqPages);
  const [tSabqi, setTSabqi] = useState(data.targets.sabqiPages);
  const [tManzil, setTManzil] = useState(data.targets.manzilPages);

  // Quick log form state
  const [kind, setKind] = useState<RevisionKind>('sabaq');
  const [juz, setJuz] = useState(30);
  const [surahNum, setSurahNum] = useState(67);
  const [ayahRange, setAyahRange] = useState('');
  const [pages, setPages] = useState(1);
  const [quality, setQuality] = useState<RetentionQuality>('strong');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');

  const persist = (next: StoredHifzTracker) => {
    setData(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const todayLogs = useMemo(
    () => data.logs.filter((l) => l.date === todayIso),
    [data.logs, todayIso]
  );

  const todayTotals = useMemo(() => {
    const totals = { sabaq: 0, sabqi: 0, manzil: 0 };
    todayLogs.forEach((l) => {
      totals[l.kind] += l.pages;
    });
    return totals;
  }, [todayLogs]);

  const pct = (done: number, goal: number) =>
    goal > 0 ? Math.min(100, Math.round((done / goal) * 100)) : 0;

  const sabaqPct = pct(todayTotals.sabaq, data.targets.sabaqPages);
  const sabqiPct = pct(todayTotals.sabqi, data.targets.sabqiPages);
  const manzilPct = pct(todayTotals.manzil, data.targets.manzilPages);
  const overallGoal = data.targets.sabaqPages + data.targets.sabqiPages + data.targets.manzilPages;
  const overallDone = todayTotals.sabaq + todayTotals.sabqi + todayTotals.manzil;
  const overallPct = pct(overallDone, overallGoal);

  const streak = useMemo(() => computeStreak(data.logs, todayIso), [data.logs, todayIso]);
  const last7 = useMemo(() => getLast7Days(todayIso), [todayIso]);
  const activeDates = useMemo(() => new Set(data.logs.map((l) => l.date)), [data.logs]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2800);
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const nextTargets: DailyHifzTargets = {
      sabaqPages: Math.max(0.5, Number(tSabaq) || 1),
      sabqiPages: Math.max(1, Number(tSabqi) || 5),
      manzilPages: Math.max(1, Number(tManzil) || 20),
    };
    persist({ ...data, targets: nextTargets });
    setShowTargets(false);
    flash(isOm ? 'Kaayyoon guyyaa haaromfameera.' : 'Daily Hifz targets updated.');
  };

  const handleLogRevision = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = ALL_SURAHS_META.find((s) => s.number === surahNum) || ALL_SURAHS_META[0];
    const entry: DailyHifzLog = {
      id: `hl-${Date.now()}`,
      date: todayIso,
      kind,
      juz: Math.max(1, Math.min(30, Number(juz) || 1)),
      surahNumber: meta.number,
      surahName: meta.nameEn,
      ayahRange: ayahRange.trim() || undefined,
      pages: Math.max(0.25, Number(pages) || 0.5),
      quality,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    persist({
      ...data,
      logs: [entry, ...data.logs].slice(0, 100),
    });
    setAyahRange('');
    setNote('');
    flash(
      isOm
        ? `Irra deebiin (${meta.nameEn}) har’aaf galmaa’eera.`
        : `Logged ${meta.nameEn} (${kind}) for today.`
    );
  };

  const handleDeleteLog = (id: string) => {
    persist({
      ...data,
      logs: data.logs.filter((l) => l.id !== id),
    });
  };

  const kindLabel = (k: RevisionKind) =>
    k === 'sabaq'
      ? isOm
        ? 'Sabaq (Haaraa)'
        : 'Sabaq (New)'
      : k === 'sabqi'
        ? isOm
          ? 'Sabqii (Dhiyoo)'
          : 'Sabqi (Recent)'
        : isOm
          ? 'Manzil (Irra deebii)'
          : 'Manzil (Review)';

  const qualityBadge = (q: RetentionQuality) =>
    q === 'strong'
      ? 'bg-emerald-100 text-emerald-800'
      : q === 'good'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-rose-100 text-rose-800';

  const qualityLabel = (q: RetentionQuality) =>
    q === 'strong'
      ? isOm
        ? 'Cimaa'
        : 'Strong'
      : q === 'good'
        ? isOm
          ? 'Gaarii'
          : 'Good'
        : isOm
          ? 'Irra deebi’i'
          : 'Needs Review';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="p-5 bg-[#0B2545] text-white border-b border-[#C8A44D]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
            <Target className="w-4 h-4" />
            <span>
              {isOm ? 'Hordoffii Kaayyoo Hifzii Guyyaa' : 'Daily Hifz Memorization Target Tracker'}
            </span>
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-bold">
            {isOm ? `Irra Deebii Har’aa · ${todayIso}` : `Today’s Juz & Surah Log · ${todayIso}`}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-bold text-[#E5C97B] font-mono tabular-nums">
            <Flame className="w-4 h-4 text-amber-400" />
            {streak} {isOm ? 'guyyaa' : streak === 1 ? 'day streak' : 'day streak'}
          </span>
          <button
            type="button"
            onClick={() => setShowTargets((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] cursor-pointer"
          >
            {showTargets ? <X className="w-3.5 h-3.5" /> : <Settings2 className="w-3.5 h-3.5" />}
            <span>{isOm ? 'Kaayyoo Sirreessi' : 'Set Targets'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Target Editor */}
      {showTargets && (
        <form
          onSubmit={handleSaveTargets}
          className="p-4 sm:p-5 bg-[#FFFCF5] border-b border-[#C8A44D]/40 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Sabaq (fuula/guyyaa)' : 'Sabaq Goal (pages/day)'}
            </label>
            <input
              type="number"
              step="0.5"
              min={0.5}
              max={20}
              value={tSabaq}
              onChange={(e) => setTSabaq(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Sabqii (fuula/guyyaa)' : 'Sabqi Goal (pages/day)'}
            </label>
            <input
              type="number"
              step="0.5"
              min={1}
              max={60}
              value={tSabqi}
              onChange={(e) => setTSabqi(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0B2545] mb-1">
              {isOm ? 'Manzil (fuula/guyyaa)' : 'Manzil Goal (pages/day)'}
            </label>
            <input
              type="number"
              step="1"
              min={1}
              max={100}
              value={tManzil}
              onChange={(e) => setTManzil(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer"
          >
            {isOm ? 'Kaayyoo Olkaa’i' : 'Save Goals'}
          </button>
        </form>
      )}

      {/* Progress Cards Row */}
      <div className="p-5 space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: isOm ? 'Sabaq (Haaraa)' : 'Sabaq (New)', done: todayTotals.sabaq, goal: data.targets.sabaqPages, pct: sabaqPct, color: 'bg-[#C8A44D]' },
            { label: isOm ? 'Sabqii (Dhiyoo)' : 'Sabqi (Recent)', done: todayTotals.sabqi, goal: data.targets.sabqiPages, pct: sabqiPct, color: 'bg-[#0F766E]' },
            { label: isOm ? 'Manzil (Irra deebii)' : 'Manzil (Review)', done: todayTotals.manzil, goal: data.targets.manzilPages, pct: manzilPct, color: 'bg-[#0B2545]' },
          ].map((item) => (
            <div key={item.label} className="p-3.5 rounded-xl bg-[#F2F5F9]/80 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0B2545]">
                <span className="truncate">{item.label}</span>
                <span className="font-mono tabular-nums">{item.pct}%</span>
              </div>
              <p className="text-lg font-bold font-mono tabular-nums text-[#0B2545]">
                {item.done} <span className="text-xs font-normal text-slate-500">/ {item.goal} p</span>
              </p>
              <div className="h-2 rounded-full bg-white border border-slate-200 overflow-hidden">
                <div className={`h-full ${item.color} transition-all`} style={{ width: `${item.pct}%` }} />
              </div>
            </div>
          ))}

          <div className="p-3.5 rounded-xl bg-[#F8F2E2]/80 border border-[#C8A44D]/60 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#0B2545]">
              <span>{isOm ? 'Waliigala Har’aa' : 'Overall Today'}</span>
              <span className="font-mono tabular-nums">{overallPct}%</span>
            </div>
            <div className="flex items-center gap-1 pt-1">
              {last7.map((d) => {
                const active = activeDates.has(d.iso);
                const isToday = d.iso === todayIso;
                return (
                  <span
                    key={d.iso}
                    title={d.iso}
                    className={`flex-1 h-7 rounded-md text-[10px] font-bold flex items-center justify-center border ${
                      active
                        ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                        : isToday
                          ? 'bg-white text-[#0B2545] border-[#C8A44D]'
                          : 'bg-white/60 text-slate-400 border-slate-200'
                    }`}
                  >
                    {d.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Log Revision Form */}
        <form
          onSubmit={handleLogRevision}
          className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
        >
          <p className="text-xs font-bold text-[#0B2545] flex items-center gap-1.5">
            <BookMarked className="w-4 h-4 text-[#C8A44D]" />
            <span>{isOm ? 'Irra deebii Juz ykn Suuraa galmeessi' : 'Log Juz or Surah Revision'}</span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isOm ? 'Gosa' : 'Type'}
              </label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as RevisionKind)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                <option value="sabaq">Sabaq (New)</option>
                <option value="sabqi">Sabqi (Recent)</option>
                <option value="manzil">Manzil (Review)</option>
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Juz</label>
              <input
                type="number"
                min={1}
                max={30}
                value={juz}
                onChange={(e) => setJuz(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isOm ? 'Suuraa' : 'Surah'}
              </label>
              <select
                value={surahNum}
                onChange={(e) => setSurahNum(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                {ALL_SURAHS_META.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isOm ? 'Aayata (fkn 1-20)' : 'Ayahs (opt.)'}
              </label>
              <input
                type="text"
                value={ayahRange}
                onChange={(e) => setAyahRange(e.target.value)}
                placeholder="1–15"
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <div className="lg:col-span-1">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isOm ? 'Fuula' : 'Pages'}
              </label>
              <input
                type="number"
                step="0.5"
                min={0.25}
                max={100}
                value={pages}
                onChange={(e) => setPages(Number(e.target.value))}
                className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isOm ? 'Qulqullina' : 'Quality'}
              </label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value as RetentionQuality)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                <option value="strong">{isOm ? 'Cimaa (Strong)' : 'Strong'}</option>
                <option value="good">{isOm ? 'Gaarii (Good)' : 'Good'}</option>
                <option value="review">{isOm ? 'Irra deebi’i' : 'Needs Review'}</option>
              </select>
            </div>
            <div className="lg:col-span-1">
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E5C97B]" />
                <span>{isOm ? 'Dabali' : 'Log'}</span>
              </button>
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isOm
                ? 'Yaadannoo Tajwiidaa ykn bakka itti dhaabbate (dirqama miti)...'
                : 'Optional Tajweed note or stopping point...'
            }
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
          />
        </form>

        {/* Recent Log List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <h4 className="font-bold text-[#0B2545]">
              {isOm ? 'Galmee Irra Deebii Dhiyoo' : 'Recent Revision Entries'}
            </h4>
            <span className="font-mono text-slate-500">
              {data.logs.length} {isOm ? 'galmee' : 'entries'}
            </span>
          </div>

          {data.logs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
              {isOm
                ? 'Har’a hin galmoofne. Gubbatti irra deebii keessan galmeessaa.'
                : 'No entries logged yet. Add your first Sabaq, Sabqi, or Manzil session above.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-56 overflow-y-auto">
              {data.logs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-slate-500">{log.date}</span>
                    <span className="px-2 py-0.5 rounded bg-[#0B2545] text-[#E5C97B] font-bold text-[10px] uppercase">
                      {kindLabel(log.kind)}
                    </span>
                    <span className="font-bold text-[#0B2545]">
                      Juz {log.juz} · {log.surahName}
                      {log.ayahRange ? ` (${log.ayahRange})` : ''}
                    </span>
                    <span className="font-mono text-slate-600">
                      {log.pages} {isOm ? 'fuula' : 'p'}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${qualityBadge(log.quality)}`}>
                      {qualityLabel(log.quality)}
                    </span>
                    {log.note && <span className="text-slate-500 italic">— {log.note}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteLog(log.id)}
                    aria-label="Delete log"
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
