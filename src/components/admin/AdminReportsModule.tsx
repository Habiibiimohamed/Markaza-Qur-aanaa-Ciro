import React, { useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Presentation,
} from 'lucide-react';
import {
  AdmissionApplication,
  Language,
  LiveSessionItem,
  ManagedCourseItem,
  TeacherItem,
  UserProfile,
} from '../../types';
import {
  BoardMemberRecord,
  FinanceLedgerEntry,
  HonorRollEntry,
  INITIAL_BOARD_MEMBERS,
  INITIAL_FEE_RECORDS,
  INITIAL_HONOR_ROLL,
  INITIAL_LEDGER,
  loadStore,
  MONTHS_SHORT,
  STORE_KEYS,
  StudentFeeRecord,
} from '../../data/orgStore';
import { exportReport, ReportFormat, ReportPayload } from '../../lib/reportExporter';
import { SectionHeader } from './AdminShared';

interface AdminReportsModuleProps {
  lang?: Language;
  brandName: string;
  students: UserProfile[];
  admissions: AdmissionApplication[];
  teachers: TeacherItem[];
  courses: ManagedCourseItem[];
  liveSessions: LiveSessionItem[];
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const AdminReportsModule: React.FC<AdminReportsModuleProps> = ({
  lang = 'om',
  brandName,
  students,
  admissions,
  teachers,
  courses,
  liveSessions,
  onNotify,
}) => {
  const isOm = lang === 'om';
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const buildPayload = (kind: string): ReportPayload => {
    const fees = loadStore<StudentFeeRecord[]>(STORE_KEYS.feeRecords, INITIAL_FEE_RECORDS);
    const ledger = loadStore<FinanceLedgerEntry[]>(STORE_KEYS.ledger, INITIAL_LEDGER);
    const board = loadStore<BoardMemberRecord[]>(STORE_KEYS.board, INITIAL_BOARD_MEMBERS);
    const honor = loadStore<HonorRollEntry[]>(STORE_KEYS.honorRoll, INITIAL_HONOR_ROLL);
    const totalIncome = ledger.filter((l) => l.type === 'income').reduce((s, l) => s + l.amount, 0);
    const totalExpense = ledger.filter((l) => l.type === 'expense').reduce((s, l) => s + l.amount, 0);

    if (kind === 'finance') {
      return {
        title: 'Finance & Monthly Fee Report',
        organization: brandName,
        fileName: 'Markaza-Finance-Report',
        kpis: [
          { label: 'Total Income', value: `ETB ${totalIncome.toLocaleString()}` },
          { label: 'Total Expense', value: `ETB ${totalExpense.toLocaleString()}` },
          { label: 'Net Balance', value: `ETB ${(totalIncome - totalExpense).toLocaleString()}` },
          { label: 'Tracked Students', value: String(fees.length) },
        ],
        sheets: [
          {
            name: 'Monthly Fees',
            headers: ['Code', 'Student', 'Branch', 'Monthly Fee', ...MONTHS_SHORT],
            rows: fees.map((f) => [
              f.studentCode,
              f.studentName,
              f.branchName,
              `${f.currency} ${f.monthlyFee}`,
              ...MONTHS_SHORT.map((_, i) => (f.months[i] || 'due').toUpperCase()),
            ]),
          },
          {
            name: 'Ledger',
            headers: ['Date', 'Type', 'Category', 'Description', 'Amount'],
            rows: ledger.map((l) => [l.date, l.type, l.category, l.description, `${l.currency} ${l.amount}`]),
          },
        ],
      };
    }

    if (kind === 'honor') {
      return {
        title: 'Top Students Honor Roll & Hifz Milestones',
        organization: brandName,
        fileName: 'Markaza-Honor-Roll-Report',
        kpis: [
          { label: 'Honor Roll Students', value: String(honor.length) },
          { label: 'Full Hafiz (30 Juz)', value: String(honor.filter((h) => h.juzCompleted >= 30).length) },
          { label: 'Admissions', value: String(admissions.length) },
        ],
        sheets: [
          {
            name: 'Honor Roll',
            headers: ['Student', 'Branch', 'Teacher', 'Juz', 'Milestone', 'Date'],
            rows: honor.map((h) => [
              h.studentName,
              h.branchName,
              h.teacherName,
              h.juzCompleted,
              h.milestoneLabel,
              h.completedDate,
            ]),
          },
        ],
      };
    }

    if (kind === 'board') {
      return {
        title: 'School Board & Management Report',
        organization: brandName,
        fileName: 'Markaza-Board-Report',
        kpis: [
          { label: 'Board Members', value: String(board.length) },
          { label: 'Active', value: String(board.filter((b) => b.status === 'Active').length) },
          { label: 'Teachers', value: String(teachers.length) },
        ],
        sheets: [
          {
            name: 'Board Members',
            headers: ['Code', 'Name', 'Role', 'Scope', 'Email', 'Phone', 'Status'],
            rows: board.map((b) => [b.memberCode, b.fullName, b.roleTitle, b.branchScope, b.email, b.phone, b.status]),
          },
        ],
      };
    }

    return {
      title: 'Full Institutional Summary Report',
      organization: brandName,
      fileName: 'Markaza-Full-Institutional-Report',
      kpis: [
        { label: 'Courses', value: String(courses.length) },
        { label: 'Teachers', value: String(teachers.length) },
        { label: 'Students', value: String(students.length || fees.length) },
        { label: 'Net Finance', value: `ETB ${(totalIncome - totalExpense).toLocaleString()}` },
      ],
      sheets: [
        {
          name: 'Board',
          headers: ['Code', 'Name', 'Role', 'Status'],
          rows: board.map((b) => [b.memberCode, b.fullName, b.roleTitle, b.status]),
        },
        {
          name: 'Teachers',
          headers: ['Name', 'Role', 'Subjects'],
          rows: teachers.map((t) => [t.fullName, t.roleEn, t.subjects]),
        },
        {
          name: 'Live Sessions',
          headers: ['Title', 'Teacher', 'Status', 'Schedule'],
          rows: liveSessions.map((s) => [s.title, s.teacherName, s.status, s.scheduledAt]),
        },
        {
          name: 'Honor Roll',
          headers: ['Student', 'Juz', 'Branch', 'Milestone'],
          rows: honor.map((h) => [h.studentName, h.juzCompleted, h.branchName, h.milestoneLabel]),
        },
      ],
    };
  };

  const runExport = async (kind: string, format: ReportFormat) => {
    const key = `${kind}-${format}`;
    setBusyKey(key);
    try {
      await exportReport(buildPayload(kind), format);
      onNotify(`Exported ${kind} report as ${format.toUpperCase()}.`, 'success');
    } catch {
      onNotify('Failed to generate report.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const cards = [
    {
      id: 'full',
      title: isOm ? 'Gabaasa Dhaabbataa Guutuu' : 'Full Institutional Report',
      desc: isOm
        ? 'Boordii, barsiisota, koorsiiwwan, barnoota live, galmee kabajaa fi herrega faayinaansii.'
        : 'Executive overview covering board members, teachers, courses, live sessions, honor roll, and financial balance.',
    },
    {
      id: 'finance',
      title: isOm ? 'Gabaasa Faayinaansii & Kaffaltii Ji’aa' : 'Finance & Monthly Fee Report',
      desc: isOm
        ? 'Gabatee hordoffii kaffaltii ji’a 12 barattootaa fi galmee galii/baasii.'
        : '12-month student tuition tracking grid plus complete income and expense ledger.',
    },
    {
      id: 'honor',
      title: isOm ? 'Galmee Kabajaa & Milkaa’ina Hifzii' : 'Honor Roll & Hifz Milestones',
      desc: isOm
        ? 'Barattoota Juz 30, Juz 15+, Juz Amma fi Tajwiida xumuran.'
        : 'Top students who completed 30 Juz, 15+ Juz, Juz Amma, and Tajweed honors.',
    },
    {
      id: 'board',
      title: isOm ? 'Galmee Boordii & Bulchiinsaa' : 'School Board & Management Directory',
      desc: isOm
        ? 'Tarree miseensota boordii, gahee hojii, bara hojii fi quunnamtii isaanii.'
        : 'Official roster of board members, organizational roles, terms, and contact details.',
    },
  ];

  const formats: { id: ReportFormat; label: string; icon: React.ReactNode }[] = [
    { id: 'xlsx', label: 'Excel (.xlsx)', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { id: 'csv', label: 'CSV (.csv)', icon: <Download className="w-3.5 h-3.5" /> },
    { id: 'pptx', label: 'PowerPoint (.pptx)', icon: <Presentation className="w-3.5 h-3.5" /> },
    { id: 'pdf', label: 'PDF (.pdf)', icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isOm ? 'Giddugala Gabaasawwan Addaa' : 'Multi-Format Reports Center'}
        subtitle={
          isOm
            ? 'Gabaasa dhaabbataa Excel, CSV, PowerPoint (PPT) fi PDF’n qopheessi buufadhu.'
            : 'Generate and download branded institutional reports in Excel, CSV, PowerPoint (PPT), and PDF.'
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cards.map((card) => (
          <div
            key={card.id}
            className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-[#0B2545]">{card.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {formats.map((fmt) => {
                const key = `${card.id}-${fmt.id}`;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => runExport(card.id, fmt.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
                      fmt.id === 'pdf'
                        ? 'bg-[#0B2545] text-white hover:bg-[#071A33]'
                        : fmt.id === 'pptx'
                          ? 'bg-[#C8A44D]/20 text-[#071A33] border border-[#C8A44D]/60 hover:bg-[#C8A44D]/35'
                          : 'bg-[#F2F5F9] text-[#0B2545] border border-slate-200 hover:border-[#0B2545]'
                    }`}
                  >
                    {fmt.icon}
                    <span>{busyKey === key ? (isOm ? 'Qophaa’aa...' : 'Generating...') : fmt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
