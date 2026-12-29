import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CalendarClock,
  CreditCard,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CURRENCY_SYMBOLS,
  detectScheduleConflicts,
  formatTriCalendarDate,
  HifzLogEntry,
  INTERNATIONAL_TIMEZONES,
  TENANT_BRANCHES,
  TimetableSession,
  TuitionInvoice,
} from '../../data/multiTenantData';
import { KpiCard, StatusBadge } from '../admin/AdminShared';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AcademicOpsPanel: React.FC<{
  activeBranchId: string;
  onNotify?: (msg: string, tone?: 'success' | 'error') => void;
}> = ({ activeBranchId, onNotify }) => {
  const [tab, setTab] = useState<'billing' | 'hifz' | 'timetable'>('billing');

  // Local prototype state persisted in localStorage
  const [invoices, setInvoices] = useState<TuitionInvoice[]>(() =>
    loadLocal<TuitionInvoice[]>('mq_ops_invoices', [])
  );
  const [hifzLogs, setHifzLogs] = useState<HifzLogEntry[]>(() =>
    loadLocal<HifzLogEntry[]>('mq_ops_hifz', [])
  );
  const [sessions, setSessions] = useState<TimetableSession[]>(() =>
    loadLocal<TimetableSession[]>('mq_ops_timetable', [])
  );

  // Forms
  const [invForm, setInvForm] = useState({
    studentName: '',
    program: 'Hifz & Tajweed',
    currency: 'ETB' as TuitionInvoice['currency'],
    amount: '1500',
    discountPercent: '0',
    installmentPlan: 'Monthly',
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: 'partial' as TuitionInvoice['status'],
  });

  const [hifzForm, setHifzForm] = useState({
    studentName: '',
    date: new Date().toISOString().slice(0, 10),
    sabaq: '',
    sabqi: '',
    manzil: '',
    grade: 'Mumtaz' as HifzLogEntry['grade'],
    teacherRemark: '',
    parentNotified: true,
  });

  const [ttForm, setTtForm] = useState({
    title: '',
    teacher: '',
    course: 'Hifz',
    dateIso: new Date().toISOString().slice(0, 10),
    startTime: '18:00',
    durationMin: 60,
    timezone: 'Africa/Addis_Ababa',
    roomOrLink: '',
  });

  const saveInvoices = (next: TuitionInvoice[]) => {
    setInvoices(next);
    localStorage.setItem('mq_ops_invoices', JSON.stringify(next));
  };
  const saveHifz = (next: HifzLogEntry[]) => {
    setHifzLogs(next);
    localStorage.setItem('mq_ops_hifz', JSON.stringify(next));
  };
  const saveSessions = (next: TimetableSession[]) => {
    setSessions(next);
    localStorage.setItem('mq_ops_timetable', JSON.stringify(next));
  };

  const targetBranchId =
    activeBranchId === 'all' ? TENANT_BRANCHES[0].id : activeBranchId;

  const visibleInvoices = useMemo(
    () => (activeBranchId === 'all' ? invoices : invoices.filter((i) => i.branchId === activeBranchId)),
    [invoices, activeBranchId]
  );
  const visibleHifz = useMemo(
    () => (activeBranchId === 'all' ? hifzLogs : hifzLogs.filter((h) => h.branchId === activeBranchId)),
    [hifzLogs, activeBranchId]
  );
  const visibleSessions = useMemo(
    () => (activeBranchId === 'all' ? sessions : sessions.filter((s) => s.branchId === activeBranchId)),
    [sessions, activeBranchId]
  );

  const conflictIds = useMemo(() => detectScheduleConflicts(visibleSessions), [visibleSessions]);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invForm.studentName.trim()) return;
    const item: TuitionInvoice = {
      id: `INV-${Date.now().toString().slice(-6)}`,
      branchId: targetBranchId,
      studentName: invForm.studentName.trim(),
      program: invForm.program,
      currency: invForm.currency,
      amount: Math.max(0, Number(invForm.amount) || 0),
      discountPercent: Math.min(100, Math.max(0, Number(invForm.discountPercent) || 0)),
      installmentPlan: invForm.installmentPlan,
      dueDate: invForm.dueDate,
      status: invForm.status,
    };
    saveInvoices([item, ...invoices]);
    setInvForm({ ...invForm, studentName: '' });
    onNotify?.(`Invoice ${item.id} created.`, 'success');
  };

  const handleAddHifz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hifzForm.studentName.trim() || !hifzForm.sabaq.trim()) return;
    const entry: HifzLogEntry = {
      id: `HFZ-${Date.now()}`,
      branchId: targetBranchId,
      ...hifzForm,
      studentName: hifzForm.studentName.trim(),
      sabaq: hifzForm.sabaq.trim(),
    };
    saveHifz([entry, ...hifzLogs]);
    setHifzForm({ ...hifzForm, studentName: '', sabaq: '', sabqi: '', manzil: '', teacherRemark: '' });
    onNotify?.(
      entry.parentNotified ? 'Hifz log recorded & parent alert queued.' : 'Hifz log recorded.',
      'success'
    );
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttForm.title.trim() || !ttForm.teacher.trim()) return;
    const s: TimetableSession = {
      id: `TT-${Date.now()}`,
      branchId: targetBranchId,
      ...ttForm,
    };
    const next = [...sessions, s];
    saveSessions(next);
    const hasConflict = detectScheduleConflicts(next).has(s.id);
    onNotify?.(
      hasConflict
        ? 'Session saved with a teacher time-overlap warning!'
        : 'Timetable session added.',
      hasConflict ? 'error' : 'success'
    );
    setTtForm({ ...ttForm, title: '' });
  };

  const triToday = formatTriCalendarDate(ttForm.dateIso);

  return (
    <div className="space-y-6">
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
        {(
          [
            { id: 'billing', label: 'Tuition & Multi-Currency Billing', icon: <CreditCard className="w-4 h-4" /> },
            { id: 'hifz', label: 'Hifz Sabaq / Sabqi / Manzil', icon: <BookMarked className="w-4 h-4" /> },
            { id: 'timetable', label: 'Tri-Calendar Timetable', icon: <CalendarClock className="w-4 h-4" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg ${
              tab === t.id ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'billing' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Invoices" value={visibleInvoices.length} icon={<CreditCard className="w-5 h-5" />} accent="navy" />
            <KpiCard
              label="Paid"
              value={visibleInvoices.filter((i) => i.status === 'paid').length}
              icon={<CreditCard className="w-5 h-5" />}
              accent="emerald"
            />
            <KpiCard
              label="Scholarships"
              value={visibleInvoices.filter((i) => i.status === 'scholarship').length}
              icon={<CreditCard className="w-5 h-5" />}
              accent="gold"
            />
            <KpiCard
              label="Overdue"
              value={visibleInvoices.filter((i) => i.status === 'overdue').length}
              icon={<AlertTriangle className="w-5 h-5" />}
              accent="rose"
            />
          </div>

          <form onSubmit={handleCreateInvoice} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[#0B2545]">Create Multi-Currency Invoice</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={invForm.studentName}
                onChange={(e) => setInvForm({ ...invForm, studentName: e.target.value })}
                placeholder="Student name *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={invForm.currency}
                onChange={(e) =>
                  setInvForm({ ...invForm, currency: e.target.value as TuitionInvoice['currency'] })
                }
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="ETB">ETB — Ethiopian Birr</option>
                <option value="USD">USD — US Dollar</option>
                <option value="SAR">SAR — Saudi Riyal</option>
                <option value="EUR">EUR — Euro</option>
              </select>
              <input
                type="number"
                min={0}
                value={invForm.amount}
                onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                placeholder="Amount"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={invForm.discountPercent}
                onChange={(e) => setInvForm({ ...invForm, discountPercent: e.target.value })}
                placeholder="Scholarship %"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={invForm.installmentPlan}
                onChange={(e) => setInvForm({ ...invForm, installmentPlan: e.target.value })}
                placeholder="Plan (Monthly / Term / Annual)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="date"
                value={invForm.dueDate}
                onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={invForm.status}
                onChange={(e) =>
                  setInvForm({ ...invForm, status: e.target.value as TuitionInvoice['status'] })
                }
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="overdue">Overdue</option>
                <option value="scholarship">Scholarship</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                <Plus className="w-4 h-4 text-[#E5C97B]" />
                Add Invoice
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#0B2545] text-white text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Net Amount</th>
                    <th className="px-4 py-3">Plan / Due</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleInvoices.map((inv) => {
                    const net = inv.amount * (1 - inv.discountPercent / 100);
                    return (
                      <tr key={inv.id} className="hover:bg-[#F2F5F9]/60">
                        <td className="px-4 py-3 font-mono text-xs">{inv.id}</td>
                        <td className="px-4 py-3 font-semibold text-[#0B2545]">{inv.studentName}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          {CURRENCY_SYMBOLS[inv.currency]}
                          {net.toFixed(2)}
                          {inv.discountPercent > 0 && (
                            <span className="ml-1.5 text-[10px] text-emerald-700">(-{inv.discountPercent}%)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {inv.installmentPlan} · {inv.dueDate}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={inv.status}
                            tone={
                              inv.status === 'paid'
                                ? 'emerald'
                                : inv.status === 'overdue'
                                ? 'rose'
                                : 'gold'
                            }
                            dot
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => saveInvoices(invoices.filter((x) => x.id !== inv.id))}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                            aria-label="Delete invoice"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                        No invoices recorded yet. Create one above to test multi-currency billing.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'hifz' && (
        <div className="space-y-5">
          <form onSubmit={handleAddHifz} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[#0B2545]">Daily Hifz Progress Log (Sabaq / Sabqi / Manzil)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={hifzForm.studentName}
                onChange={(e) => setHifzForm({ ...hifzForm, studentName: e.target.value })}
                placeholder="Student name *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="date"
                value={hifzForm.date}
                onChange={(e) => setHifzForm({ ...hifzForm, date: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={hifzForm.grade}
                onChange={(e) =>
                  setHifzForm({ ...hifzForm, grade: e.target.value as HifzLogEntry['grade'] })
                }
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Mumtaz">Mumtaz (Excellent)</option>
                <option value="Jayyid Jiddan">Jayyid Jiddan (Very Good)</option>
                <option value="Jayyid">Jayyid (Good)</option>
                <option value="Needs Review">Needs Review</option>
              </select>
              <input
                type="text"
                required
                value={hifzForm.sabaq}
                onChange={(e) => setHifzForm({ ...hifzForm, sabaq: e.target.value })}
                placeholder="Sabaq (e.g., Al-Mulk 1–10) *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={hifzForm.sabqi}
                onChange={(e) => setHifzForm({ ...hifzForm, sabqi: e.target.value })}
                placeholder="Sabqi (recent revision)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={hifzForm.manzil}
                onChange={(e) => setHifzForm({ ...hifzForm, manzil: e.target.value })}
                placeholder="Manzil (old Juz revision)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B2545]">
                <input
                  type="checkbox"
                  checked={hifzForm.parentNotified}
                  onChange={(e) => setHifzForm({ ...hifzForm, parentNotified: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Queue automated Parent Portal &amp; SMS/Email alert
              </label>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                Save Hifz Entry
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {visibleHifz.map((h) => (
              <div key={h.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0B2545]">{h.studentName}</span>
                    <StatusBadge
                      label={h.grade}
                      tone={h.grade === 'Needs Review' ? 'amber' : 'emerald'}
                    />
                    {h.parentNotified && <StatusBadge label="Parent Notified" tone="navy" />}
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Sabaq:</strong> {h.sabaq} · <strong>Sabqi:</strong> {h.sabqi || '—'} · <strong>Manzil:</strong> {h.manzil || '—'}
                  </p>
                  <p className="text-[11px] text-slate-400">{h.date}</p>
                </div>
                <button
                  type="button"
                  onClick={() => saveHifz(hifzLogs.filter((x) => x.id !== h.id))}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md self-end sm:self-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {visibleHifz.length === 0 && (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl py-10 text-center text-sm text-slate-500">
                No Hifz memorization logs recorded yet.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'timetable' && (
        <div className="space-y-5">
          {/* Tri-Calendar Live Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#0B2545] text-white p-4 rounded-xl border border-[#C8A44D]/40 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#E5C97B]">Gregorian</p>
              <p className="text-sm font-bold mt-0.5">{triToday.gregorian}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#E5C97B]">Hijri (Islamic)</p>
              <p className="text-sm font-bold mt-0.5">{triToday.hijri}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#E5C97B]">Ethiopian Calendar</p>
              <p className="text-sm font-bold mt-0.5">{triToday.ethiopian}</p>
            </div>
          </div>

          <form onSubmit={handleAddSession} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[#0B2545]">Add Scheduled Class (With Overlap Detection)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={ttForm.title}
                onChange={(e) => setTtForm({ ...ttForm, title: e.target.value })}
                placeholder="Class title *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={ttForm.teacher}
                onChange={(e) => setTtForm({ ...ttForm, teacher: e.target.value })}
                placeholder="Teacher name *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="date"
                value={ttForm.dateIso}
                onChange={(e) => setTtForm({ ...ttForm, dateIso: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="time"
                value={ttForm.startTime}
                onChange={(e) => setTtForm({ ...ttForm, startTime: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={ttForm.durationMin}
                onChange={(e) => setTtForm({ ...ttForm, durationMin: Number(e.target.value) })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
              </select>
              <select
                value={ttForm.timezone}
                onChange={(e) => setTtForm({ ...ttForm, timezone: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {INTERNATIONAL_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                Add to Timetable
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {visibleSessions.map((s) => {
              const hasConflict = conflictIds.has(s.id);
              const tri = formatTriCalendarDate(s.dateIso);
              return (
                <div
                  key={s.id}
                  className={`bg-white border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    hasConflict ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0B2545]">{s.title}</span>
                      <StatusBadge label={s.teacher} tone="navy" />
                      {hasConflict && <StatusBadge label="Time Conflict" tone="rose" dot />}
                    </div>
                    <p className="text-xs text-slate-600">
                      {s.startTime} ({s.durationMin} min) · {s.timezone}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {tri.gregorian} · {tri.hijri} · {tri.ethiopian}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSessions(sessions.filter((x) => x.id !== s.id))}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md self-end sm:self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
            {visibleSessions.length === 0 && (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl py-10 text-center text-sm text-slate-500">
                No timetable sessions scheduled yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
