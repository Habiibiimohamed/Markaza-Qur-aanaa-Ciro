import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Download, Plus, Trophy, X } from 'lucide-react';
import { Language } from '../types';
import {
  HonorRollEntry,
  INITIAL_HONOR_ROLL,
  loadStore,
  MilestoneTier,
  saveStore,
  STORE_KEYS,
} from '../data/orgStore';
import { TENANT_BRANCHES } from '../data/multiTenantData';
import { SocialShareButton } from './SocialShareButton';
import {
  deriveTypedCertificateId,
  downloadAchievementCertificatePdf,
} from '../lib/certificatePdf';

interface HonorRollSectionProps {
  lang: Language;
  compact?: boolean;
  allowAdd?: boolean;
}

export const HonorRollSection: React.FC<HonorRollSectionProps> = ({
  lang,
  compact = false,
  allowAdd = false,
}) => {
  const isOm = lang === 'om';
  const [entries, setEntries] = useState<HonorRollEntry[]>(() =>
    loadStore<HonorRollEntry[]>(STORE_KEYS.honorRoll, INITIAL_HONOR_ROLL)
  );
  const [filter, setFilter] = useState<'all' | MilestoneTier>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    studentName: '',
    arabicName: '',
    branchName: TENANT_BRANCHES[0].name,
    teacherName: '',
    juzCompleted: 30,
    tier: 'full-hafiz' as MilestoneTier,
    milestoneLabel: 'Completed Full Quran (30 Juz · Hafiz)',
    completedDate: new Date().toISOString().slice(0, 10),
    note: '',
  });

  const filtered = useMemo(
    () => (filter === 'all' ? entries : entries.filter((e) => e.tier === filter)),
    [entries, filter]
  );

  const displayed = compact ? filtered.slice(0, 4) : filtered;
  const fullHafizCount = entries.filter((e) => e.juzCompleted >= 30).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentName.trim()) return;
    const item: HonorRollEntry = {
      id: `hr-${Date.now()}`,
      studentName: form.studentName.trim(),
      arabicName: form.arabicName.trim() || undefined,
      branchName: form.branchName,
      teacherName: form.teacherName.trim() || 'Center Faculty',
      juzCompleted: Math.max(1, Math.min(30, Number(form.juzCompleted) || 1)),
      tier: form.tier,
      milestoneLabel: form.milestoneLabel.trim() || `Completed ${form.juzCompleted} Juz`,
      completedDate: form.completedDate,
      note: form.note.trim() || undefined,
    };
    const next = [item, ...entries];
    setEntries(next);
    saveStore(STORE_KEYS.honorRoll, next);
    setShowAdd(false);
    setForm({
      ...form,
      studentName: '',
      arabicName: '',
      teacherName: '',
      note: '',
    });
    setNotice(isOm ? 'Galmeen kabajaa dabalamera.' : 'Honor Roll milestone added.');
    window.setTimeout(() => setNotice(''), 3000);
  };

  return (
    <div className={compact ? 'space-y-5' : 'max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8'}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#A68432]">
            <Trophy className="w-4 h-4" />
            <span>{isOm ? 'Galmee Kabajaa & Milkaa’ina Hifzii' : 'Honor Roll & Hifz Milestones'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500 font-normal tabular-nums">
              {fullHafizCount} {isOm ? 'Hafizoota (Juz 30)' : 'Full Hafiz (30 Juz)'}
            </span>
          </div>
          <h2
            className={`font-display font-bold text-[#0B2545] tracking-tight ${
              compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {isOm
              ? 'Barattoota Adda-Duree & Boqonnaalee Qur’aanaa'
              : 'Top Students Honor Roll & Hifz Milestones'}
          </h2>
          {!compact && (
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              {isOm
                ? 'Barattoota Qur’aana guutuu fi boqonnaalee gurguddoo xumuran kabajna.'
                : 'Celebrating dedicated students who have completed full Quran memorization and key chapter milestones across all six branches.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-[#F2F5F9] border border-slate-200 rounded-lg gap-1">
            {(
              [
                { id: 'all', label: isOm ? 'Hunda' : 'All' },
                { id: 'full-hafiz', label: isOm ? 'Juz 30' : 'Full 30 Juz' },
                { id: 'half-plus', label: isOm ? 'Juz 15+' : '15+ Juz' },
                { id: 'juz-amma', label: isOm ? 'Juz Amma' : 'Juz Amma' },
                { id: 'tajweed', label: 'Tajweed' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === t.id
                    ? 'bg-[#0B2545] text-[#E5C97B]'
                    : 'text-slate-600 hover:bg-white hover:text-[#0B2545]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {allowAdd && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#d8b762] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isOm ? 'Milkaa’ina Dabali' : 'Add Milestone'}</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-xs font-medium text-[#16803C] bg-[#16803C]/10 border border-[#16803C]/25 rounded-lg px-3 py-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-[#F2F5F9] border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B2545]">
              {isOm ? 'Barataa Galmee Kabajaatti Dabali' : 'Record New Student Hifz Milestone'}
            </h3>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-slate-500 hover:text-[#0B2545] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder={isOm ? 'Maqaa barataa *' : 'Student full name *'}
              value={form.studentName}
              onChange={(e) => setForm({ ...form, studentName: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder={isOm ? 'Maqaa Afaan Arabaa (filannoo)' : 'Arabic Name (optional)'}
              dir="rtl"
              value={form.arabicName}
              onChange={(e) => setForm({ ...form, arabicName: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-arabic"
            />
            <select
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              {TENANT_BRANCHES.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder={isOm ? 'Maqaa barsiisaa' : 'Instructor / Ustadz name'}
              value={form.teacherName}
              onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="number"
              min={1}
              max={30}
              value={form.juzCompleted}
              onChange={(e) => setForm({ ...form, juzCompleted: Number(e.target.value) })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono tabular-nums"
            />
            <select
              value={form.tier}
              onChange={(e) => setForm({ ...form, tier: e.target.value as MilestoneTier })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="full-hafiz">{isOm ? 'Qur’aana Guutuu (Juz 30)' : 'Full Quran (30 Juz)'}</option>
              <option value="half-plus">{isOm ? 'Milkaa’ina Juz 15+' : '15+ Juz Milestone'}</option>
              <option value="juz-amma">{isOm ? 'Juz Amma / Filatamaa' : 'Juz Amma / Selected Juz'}</option>
              <option value="tajweed">{isOm ? 'Dandeettii Tajwiidaa' : 'Tajweed Mastery'}</option>
            </select>
            <input
              type="text"
              placeholder={isOm ? 'Mata duree milkaa’inaa' : 'Milestone title'}
              value={form.milestoneLabel}
              onChange={(e) => setForm({ ...form, milestoneLabel: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg sm:col-span-2"
            />
            <input
              type="date"
              value={form.completedDate}
              onChange={(e) => setForm({ ...form, completedDate: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              {isOm ? 'Haqi' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] cursor-pointer"
            >
              {isOm ? 'Milkaa’ina Olkaa’i' : 'Save Milestone'}
            </button>
          </div>
        </form>
      )}

      {/* Honor Cards Grid */}
      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-5`}>
        {displayed.map((entry, idx) => {
          const pct = Math.min(100, Math.round((entry.juzCompleted / 30) * 100));
          const isFull = entry.juzCompleted >= 30;
          return (
            <article
              key={entry.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                isFull
                  ? 'bg-[#0B2545] text-white border-[#C8A44D]/60'
                  : 'bg-white text-[#1F2937] border-slate-200 hover:border-[#C8A44D]/70'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className={`text-[11px] font-mono tabular-nums ${
                        isFull ? 'text-[#E5C97B]' : 'text-[#A68432]'
                      }`}
                    >
                      #{String(idx + 1).padStart(2, '0')} · {entry.completedDate}
                    </p>
                    <h3
                      className={`font-display text-lg font-bold leading-snug mt-0.5 ${
                        isFull ? 'text-white' : 'text-[#0B2545]'
                      }`}
                    >
                      {entry.studentName}
                    </h3>
                    {entry.arabicName && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className={`font-arabic text-base mt-0.5 ${
                          isFull ? 'text-[#E5C97B]' : 'text-[#A68432]'
                        }`}
                      >
                        {entry.arabicName}
                      </p>
                    )}
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isFull
                        ? 'bg-[#C8A44D] text-[#071A33]'
                        : 'bg-[#F8F2E2] text-[#A68432]'
                    }`}
                  >
                    {isFull ? <Trophy className="w-5 h-5" /> : <Award className="w-5 h-5" />}
                  </div>
                </div>

                <p className={`text-sm font-semibold ${isFull ? 'text-blue-50' : 'text-[#0B2545]'}`}>
                  {entry.milestoneLabel}
                </p>

                {entry.note && (
                  <p className={`text-xs leading-relaxed ${isFull ? 'text-blue-100/80' : 'text-slate-600'}`}>
                    {entry.note}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className={isFull ? 'text-[#E5C97B]' : 'text-[#0B2545] font-semibold'}>
                    <BookOpen className="w-3.5 h-3.5 inline mr-1" />
                    {entry.juzCompleted} / 30 Juz
                  </span>
                  <span className={isFull ? 'text-blue-100' : 'text-slate-500'}>{pct}%</span>
                </div>
                <div
                  className={`w-full h-2 rounded-full overflow-hidden ${
                    isFull ? 'bg-white/20' : 'bg-[#F2F5F9]'
                  }`}
                >
                  <div
                    className="h-full bg-[#C8A44D] rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div
                  className={`text-[11px] flex flex-wrap items-center justify-between gap-2 pt-1 ${
                    isFull ? 'text-blue-100/80' : 'text-slate-500'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                    <span>{entry.branchName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.teacherName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const certId = deriveTypedCertificateId('MQH', entry.id, `${entry.juzCompleted}`);
                        downloadAchievementCertificatePdf({
                          kind: 'hifz',
                          certificateId: certId,
                          studentName: entry.studentName,
                          achievementTitle: entry.milestoneLabel,
                          subtitle: entry.note,
                          juzCompleted: entry.juzCompleted,
                          riwayah: "Hafs 'an 'Asim",
                          gradeLabel: entry.juzCompleted >= 30 ? 'Mumtaz (Hafiz Honors)' : 'Mumtaz (Excellent)',
                          branchName: entry.branchName,
                          teacherName: entry.teacherName,
                          completionDate: entry.completedDate,
                          institutionName: "Markaza Qur'aanaa",
                          certificateStyle: 'hifz-gold',
                        });
                      }}
                      title={isOm ? 'Waraqaa ragaa PDF buufadhu' : 'Download PDF certificate'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        isFull
                          ? 'bg-[#C8A44D] text-[#071A33] border-[#C8A44D] hover:bg-[#E5C97B]'
                          : 'bg-[#0B2545] text-white border-[#0B2545] hover:bg-[#071A33]'
                      }`}
                    >
                      <Download className="w-3 h-3" />
                      <span>PDF</span>
                    </button>
                    <SocialShareButton
                      lang={lang}
                      variant="compact"
                      tone={isFull ? 'dark' : 'light'}
                      title={`${entry.studentName} — ${entry.milestoneLabel}`}
                      text={`${entry.juzCompleted}/30 Juz · ${entry.branchName}${entry.note ? ` — ${entry.note}` : ''}`}
                      url={`${window.location.origin}${window.location.pathname}#/`}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {displayed.length === 0 && (
        <div className="p-10 rounded-xl border border-dashed border-slate-300 bg-white text-center text-sm text-slate-500">
          {isOm ? 'Boqonnaa kanaaf galmeen hin argamne.' : 'No milestones found in this category yet.'}
        </div>
      )}
    </div>
  );
};
