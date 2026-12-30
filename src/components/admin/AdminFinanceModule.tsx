import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Presentation,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  FeeMonthStatus,
  FinanceLedgerEntry,
  INITIAL_FEE_RECORDS,
  INITIAL_LEDGER,
  loadStore,
  MONTHS_SHORT,
  saveStore,
  STORE_KEYS,
  StudentFeeRecord,
} from '../../data/orgStore';
import { TENANT_BRANCHES } from '../../data/multiTenantData';
import { exportReport, ReportFormat, ReportPayload } from '../../lib/reportExporter';
import { Language } from '../../types';
import { KpiCard, SectionHeader } from './AdminShared';

const STATUS_CYCLE: FeeMonthStatus[] = ['paid', 'partial', 'due', 'scholarship', 'waived'];

const STATUS_META: Record<
  FeeMonthStatus,
  { short: string; label: string; cls: string }
> = {
  paid: { short: 'P', label: 'Paid', cls: 'bg-emerald-600 text-white' },
  partial: { short: 'PT', label: 'Partial', cls: 'bg-amber-400 text-[#071A33]' },
  due: { short: 'D', label: 'Due', cls: 'bg-rose-500 text-white' },
  scholarship: { short: 'SC', label: 'Scholarship', cls: 'bg-[#0B2545] text-[#E5C97B]' },
  waived: { short: 'W', label: 'Waived', cls: 'bg-slate-300 text-slate-700' },
};

export const AdminFinanceModule: React.FC<{
  lang?: Language;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}> = ({ lang = 'om', onNotify }) => {
  const isOm = lang === 'om';
  const [tab, setTab] = useState<'fees' | 'ledger' | 'overview'>('fees');
  const [year, setYear] = useState<number>(2026);
  const [fees, setFees] = useState<StudentFeeRecord[]>(() =>
    loadStore<StudentFeeRecord[]>(STORE_KEYS.feeRecords, INITIAL_FEE_RECORDS)
  );
  const [ledger, setLedger] = useState<FinanceLedgerEntry[]>(() =>
    loadStore<FinanceLedgerEntry[]>(STORE_KEYS.ledger, INITIAL_LEDGER)
  );
  const [branchFilter, setBranchFilter] = useState('all');
  const [exporting, setExporting] = useState<ReportFormat | null>(null);

  const [newFee, setNewFee] = useState({
    studentName: '',
    studentCode: '',
    branchName: TENANT_BRANCHES[0].name,
    program: 'HIFZII QURAANAA',
    currency: 'ETB' as StudentFeeRecord['currency'],
    monthlyFee: 1200,
  });

  const [newEntry, setNewEntry] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'income' as 'income' | 'expense',
    category: 'Monthly Tuition',
    description: '',
    branchName: TENANT_BRANCHES[0].name,
    currency: 'ETB' as FinanceLedgerEntry['currency'],
    amount: 0,
    reference: '',
  });

  const persistFees = (next: StudentFeeRecord[]) => {
    setFees(next);
    saveStore(STORE_KEYS.feeRecords, next);
  };

  const persistLedger = (next: FinanceLedgerEntry[]) => {
    setLedger(next);
    saveStore(STORE_KEYS.ledger, next);
  };

  const visibleFees = useMemo(
    () =>
      fees.filter(
        (f) => f.year === year && (branchFilter === 'all' || f.branchName === branchFilter)
      ),
    [fees, year, branchFilter]
  );

  const visibleLedger = useMemo(
    () =>
      ledger.filter(
        (l) => branchFilter === 'all' || l.branchName === branchFilter || l.branchName === 'All Branches'
      ),
    [ledger, branchFilter]
  );

  const totalIncome = useMemo(
    () => visibleLedger.filter((l) => l.type === 'income').reduce((s, l) => s + l.amount, 0),
    [visibleLedger]
  );
  const totalExpense = useMemo(
    () => visibleLedger.filter((l) => l.type === 'expense').reduce((s, l) => s + l.amount, 0),
    [visibleLedger]
  );
  const netBalance = totalIncome - totalExpense;

  const feeStats = useMemo(() => {
    let expected = 0;
    let collected = 0;
    let dueCount = 0;
    let paidCount = 0;
    visibleFees.forEach((rec) => {
      for (let m = 0; m < 12; m += 1) {
        const st = rec.months[m] || 'due';
        if (st === 'scholarship' || st === 'waived') continue;
        expected += rec.monthlyFee;
        if (st === 'paid') {
          collected += rec.monthlyFee;
          paidCount += 1;
        } else if (st === 'partial') {
          collected += rec.monthlyFee * 0.5;
        } else if (st === 'due') {
          dueCount += 1;
        }
      }
    });
    const rate = expected > 0 ? Math.round((collected / expected) * 100) : 0;
    return { expected, collected, outstanding: Math.max(0, expected - collected), rate, dueCount, paidCount };
  }, [visibleFees]);

  const monthlyChartData = useMemo(() => {
    return MONTHS_SHORT.map((month, mIdx) => {
      let paid = 0;
      let due = 0;
      visibleFees.forEach((rec) => {
        const st = rec.months[mIdx] || 'due';
        if (st === 'paid') paid += rec.monthlyFee;
        else if (st === 'partial') {
          paid += rec.monthlyFee * 0.5;
          due += rec.monthlyFee * 0.5;
        } else if (st === 'due') {
          due += rec.monthlyFee;
        }
      });
      return { month, Collected: Math.round(paid), Pending: Math.round(due) };
    });
  }, [visibleFees]);

  const cycleMonthStatus = (recordId: string, monthIdx: number) => {
    const next = fees.map((rec) => {
      if (rec.id !== recordId) return rec;
      const current = rec.months[monthIdx] || 'due';
      const nextSt = STATUS_CYCLE[(STATUS_CYCLE.indexOf(current) + 1) % STATUS_CYCLE.length];
      return { ...rec, months: { ...rec.months, [monthIdx]: nextSt } };
    });
    persistFees(next);
  };

  const handleAddStudentFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFee.studentName.trim()) return;
    const months: Record<number, FeeMonthStatus> = {};
    for (let i = 0; i < 12; i += 1) months[i] = 'due';
    const rec: StudentFeeRecord = {
      id: `fee-${Date.now()}`,
      studentCode: newFee.studentCode.trim() || `MQS-${year}-${String(fees.length + 101)}`,
      studentName: newFee.studentName.trim(),
      branchName: newFee.branchName,
      program: newFee.program,
      currency: newFee.currency,
      monthlyFee: Math.max(0, Number(newFee.monthlyFee) || 0),
      year,
      months,
    };
    persistFees([rec, ...fees]);
    setNewFee({ ...newFee, studentName: '', studentCode: '' });
    onNotify(`Added ${rec.studentName} to ${year} monthly fee tracker.`, 'success');
  };

  const handleAddLedger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntry.description.trim() || newEntry.amount <= 0) {
      onNotify('Enter a description and positive amount.', 'error');
      return;
    }
    const item: FinanceLedgerEntry = {
      id: `led-${Date.now()}`,
      date: newEntry.date,
      type: newEntry.type,
      category: newEntry.category,
      description: newEntry.description.trim(),
      branchName: newEntry.branchName,
      currency: newEntry.currency,
      amount: Number(newEntry.amount),
      reference: newEntry.reference.trim() || undefined,
    };
    persistLedger([item, ...ledger]);
    setNewEntry({ ...newEntry, description: '', amount: 0, reference: '' });
    onNotify(`${item.type === 'income' ? 'Income' : 'Expense'} recorded.`, 'success');
  };

  const handleExport = async (format: ReportFormat) => {
    setExporting(format);
    try {
      const payload: ReportPayload = {
        title: `Finance & Monthly Student Fee Report (${year})`,
        subtitle: `Branch scope: ${branchFilter === 'all' ? 'All 6 Branches' : branchFilter}`,
        fileName: `Markaza-Finance-Report-${year}`,
        kpis: [
          { label: 'Total Income', value: `ETB ${totalIncome.toLocaleString()}` },
          { label: 'Total Expenses', value: `ETB ${totalExpense.toLocaleString()}` },
          { label: 'Net Balance', value: `ETB ${netBalance.toLocaleString()}` },
          { label: 'Fee Collection Rate', value: `${feeStats.rate}%` },
        ],
        sheets: [
          {
            name: 'Monthly Fees',
            headers: ['Code', 'Student', 'Branch', 'Fee', ...MONTHS_SHORT],
            rows: visibleFees.map((r) => [
              r.studentCode,
              r.studentName,
              r.branchName,
              `${r.currency} ${r.monthlyFee}`,
              ...MONTHS_SHORT.map((_, i) => STATUS_META[r.months[i] || 'due'].label),
            ]),
          },
          {
            name: 'Ledger',
            headers: ['Date', 'Type', 'Category', 'Description', 'Branch', 'Amount'],
            rows: visibleLedger.map((l) => [
              l.date,
              l.type.toUpperCase(),
              l.category,
              l.description,
              l.branchName,
              `${l.currency} ${l.amount}`,
            ]),
          },
        ],
      };
      await exportReport(payload, format);
      onNotify(`Finance report downloaded as ${format.toUpperCase()}.`, 'success');
    } catch {
      onNotify('Failed to generate report.', 'error');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isOm ? 'Faayinaansii & Hordoffii Kaffaltii Ji’aa' : 'Finance & Monthly Fee Tracking'}
        subtitle={
          isOm
            ? 'Galii/baasii mana barumsaa, gabatee kaffaltii ji’a 12 barattootaa fi gabaasawwan.'
            : 'Full school cashbook, interactive 12-month student tuition grid, and multi-format reporting.'
        }
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { f: 'xlsx', label: 'Excel', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
                { f: 'csv', label: 'CSV', icon: <Download className="w-3.5 h-3.5" /> },
                { f: 'pptx', label: 'PPT', icon: <Presentation className="w-3.5 h-3.5" /> },
                { f: 'pdf', label: 'PDF', icon: <FileText className="w-3.5 h-3.5" /> },
              ] as const
            ).map((btn) => (
              <button
                key={btn.f}
                type="button"
                disabled={exporting !== null}
                onClick={() => handleExport(btn.f)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 text-[#0B2545] rounded-lg hover:border-[#0B2545] disabled:opacity-50 cursor-pointer"
              >
                {btn.icon}
                <span>{exporting === btn.f ? '...' : btn.label}</span>
              </button>
            ))}
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label={isOm ? 'Galii Waliigalaa' : 'Ledger Income'}
          value={totalIncome.toLocaleString()}
          sublabel={isOm ? 'Galii galmaa’e' : 'Recorded cash inflow'}
          icon={<ArrowUpCircle className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          label={isOm ? 'Baasii Waliigalaa' : 'Ledger Expenses'}
          value={totalExpense.toLocaleString()}
          sublabel={isOm ? 'Mindaa & hojii guyyaa' : 'Salaries, print & ops'}
          icon={<ArrowDownCircle className="w-5 h-5" />}
          accent="rose"
        />
        <KpiCard
          label={isOm ? 'Haftee Qulqulluu' : 'Net Balance'}
          value={netBalance.toLocaleString()}
          sublabel={netBalance >= 0 ? (isOm ? 'Bu’aa irra jira' : 'Surplus position') : (isOm ? 'Hir’ina' : 'Deficit alert')}
          icon={<Wallet className="w-5 h-5" />}
          accent="navy"
        />
        <KpiCard
          label={isOm ? 'Hamma Kaffaltii' : 'Fee Collection Rate'}
          value={`${feeStats.rate}%`}
          sublabel={isOm ? `Ji’oota ${feeStats.dueCount} hafan` : `${feeStats.dueCount} pending month-slots`}
          icon={<CreditCard className="w-5 h-5" />}
          accent="gold"
        />
      </div>

      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
          {(
            [
              { id: 'fees', label: isOm ? 'Gabatee Kaffaltii Ji’aa' : 'Monthly Fee Grid' },
              { id: 'ledger', label: isOm ? 'Galii & Baasii' : 'Income & Expense Ledger' },
              { id: 'overview', label: isOm ? 'Chaartii Galii' : 'Revenue Charts' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#0B2545] text-[#E5C97B]' : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
          >
            <option value="all">All 6 Branches</option>
            {TENANT_BRANCHES.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg font-mono"
          >
            <option value={2025}>2025</option>
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>
        </div>
      </div>

      {/* TAB 1: Monthly Fee Grid */}
      {tab === 'fees' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddStudentFee}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <p className="text-xs font-bold text-[#0B2545]">Add Student to Monthly Fee Tracker</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input
                type="text"
                required
                placeholder="Student name *"
                value={newFee.studentName}
                onChange={(e) => setNewFee({ ...newFee, studentName: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="ID Code (auto)"
                value={newFee.studentCode}
                onChange={(e) => setNewFee({ ...newFee, studentCode: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
              <select
                value={newFee.branchName}
                onChange={(e) => setNewFee({ ...newFee, branchName: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {TENANT_BRANCHES.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                value={newFee.currency}
                onChange={(e) =>
                  setNewFee({ ...newFee, currency: e.target.value as StudentFeeRecord['currency'] })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ETB">ETB</option>
                <option value="USD">USD</option>
                <option value="SAR">SAR</option>
                <option value="EUR">EUR</option>
              </select>
              <input
                type="number"
                min={0}
                placeholder="Monthly fee"
                value={newFee.monthlyFee}
                onChange={(e) => setNewFee({ ...newFee, monthlyFee: Number(e.target.value) })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono tabular-nums"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E5C97B]" />
                Add Row
              </button>
            </div>
          </form>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="font-semibold text-[#0B2545]">Click any month cell to cycle status:</span>
            {STATUS_CYCLE.map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5">
                <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${STATUS_META[st].cls}`}>
                  {STATUS_META[st].short}
                </span>
                {STATUS_META[st].label}
              </span>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0B2545] text-white">
                  <tr>
                    <th className="px-3 py-3 sticky left-0 bg-[#0B2545] z-10 min-w-[170px]">
                      Student
                    </th>
                    <th className="px-2 py-3 text-right">Fee/Mo</th>
                    {MONTHS_SHORT.map((m) => (
                      <th key={m} className="px-1.5 py-3 text-center">
                        {m}
                      </th>
                    ))}
                    <th className="px-3 py-3 text-right">Rate</th>
                    <th className="px-2 py-3 text-right">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleFees.map((rec) => {
                    const billed = MONTHS_SHORT.filter(
                      (_, i) => !['scholarship', 'waived'].includes(rec.months[i] || 'due')
                    ).length;
                    const paidEquiv = MONTHS_SHORT.reduce((acc, _, i) => {
                      const s = rec.months[i] || 'due';
                      return acc + (s === 'paid' ? 1 : s === 'partial' ? 0.5 : 0);
                    }, 0);
                    const pct = billed > 0 ? Math.round((paidEquiv / billed) * 100) : 100;
                    return (
                      <tr key={rec.id} className="hover:bg-[#F2F5F9]/50">
                        <td className="px-3 py-2.5 sticky left-0 bg-white z-10 border-r border-slate-100">
                          <p className="font-bold text-[#0B2545]">{rec.studentName}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {rec.studentCode} · {rec.branchName}
                          </p>
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          {rec.currency} {rec.monthlyFee}
                        </td>
                        {MONTHS_SHORT.map((m, idx) => {
                          const st = rec.months[idx] || 'due';
                          const meta = STATUS_META[st];
                          return (
                            <td key={m} className="px-1 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => cycleMonthStatus(rec.id, idx)}
                                title={`${rec.studentName} · ${m}: ${meta.label} (click to change)`}
                                className={`w-8 h-7 rounded-md font-mono font-bold text-[10px] transition-transform hover:scale-105 cursor-pointer ${meta.cls}`}
                              >
                                {meta.short}
                              </button>
                            </td>
                          );
                        })}
                        <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-[#0B2545]">
                          {pct}%
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => persistFees(fees.filter((f) => f.id !== rec.id))}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            aria-label="Delete student fee row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleFees.length === 0 && (
                    <tr>
                      <td colSpan={16} className="px-4 py-10 text-center text-slate-400">
                        No students in this fee view yet. Add a student above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Income & Expense Ledger */}
      {tab === 'ledger' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddLedger}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <p className="text-xs font-bold text-[#0B2545]">Record Income or Expense Entry</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input
                type="date"
                required
                value={newEntry.date}
                onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <select
                value={newEntry.type}
                onChange={(e) =>
                  setNewEntry({ ...newEntry, type: e.target.value as 'income' | 'expense' })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="income">Income (+)</option>
                <option value="expense">Expense (-)</option>
              </select>
              <select
                value={newEntry.category}
                onChange={(e) => setNewEntry({ ...newEntry, category: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option>Monthly Tuition</option>
                <option>Registration Fee</option>
                <option>Donations &amp; Sadaqah</option>
                <option>Grant / Sponsorship</option>
                <option>Staff Salaries</option>
                <option>Rent &amp; Utilities</option>
                <option>Books &amp; Printing</option>
                <option>Equipment &amp; IT</option>
              </select>
              <input
                type="text"
                required
                placeholder="Description *"
                value={newEntry.description}
                onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="Amount"
                value={newEntry.amount || ''}
                onChange={(e) => setNewEntry({ ...newEntry, amount: Number(e.target.value) })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono tabular-nums"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E5C97B]" />
                Post Entry
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#0B2545] text-white text-xs">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleLedger.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F2F5F9]/60">
                      <td className="px-4 py-3 text-xs font-mono text-slate-600">{item.date}</td>
                      <td className="px-4 py-3 text-xs font-bold">
                        <span
                          className={item.type === 'income' ? 'text-emerald-700' : 'text-rose-600'}
                        >
                          {item.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{item.category}</td>
                      <td className="px-4 py-3 text-xs text-[#0B2545] font-medium">
                        {item.description}
                        <span className="block text-[11px] text-slate-500 font-normal">
                          {item.branchName}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-bold tabular-nums text-xs ${
                          item.type === 'income' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {item.type === 'income' ? '+' : '-'}
                        {item.currency} {item.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => persistLedger(ledger.filter((x) => x.id !== item.id))}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Recharts Revenue Overview */}
      {tab === 'overview' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B2545]">
              Monthly Fee Collection vs. Pending ({year})
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated live from the interactive monthly student fee grid above.
            </p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B2545',
                    borderColor: '#C8A44D',
                    borderRadius: 10,
                    color: '#FFFFFF',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Collected" fill="#0B2545" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Pending" fill="#C8A44D" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
