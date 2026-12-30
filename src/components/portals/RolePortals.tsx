import React, { Suspense, lazy, useState } from 'react';
import {
  Award,
  Bell,
  BookMarked,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  Loader2,
  Radio,
  Users,
  Video,
} from 'lucide-react';
import { CourseItem, Language, LearnerProgress, PageRoute, UserRole } from '../../types';
import { TENANT_BRANCHES, formatTriCalendarDate } from '../../data/multiTenantData';
import { StatusBadge } from '../admin/AdminShared';

const StudentProgressChart = lazy(() =>
  import('./StudentProgressChart').then((m) => ({ default: m.StudentProgressChart }))
);
const HonorRollSection = lazy(() =>
  import('../HonorRollSection').then((m) => ({ default: m.HonorRollSection }))
);
const DailyQuranQuiz = lazy(() =>
  import('../DailyQuranQuiz').then((m) => ({ default: m.DailyQuranQuiz }))
);
const StudentPerformanceAnalytics = lazy(() =>
  import('../analytics/StudentPerformanceAnalytics').then((m) => ({
    default: m.StudentPerformanceAnalytics,
  }))
);
const DailyHifzTracker = lazy(() =>
  import('./DailyHifzTracker').then((m) => ({ default: m.DailyHifzTracker }))
);
const RecitationPlaylistManager = lazy(() =>
  import('../RecitationPlaylistManager').then((m) => ({ default: m.RecitationPlaylistManager }))
);

interface RolePortalsProps {
  initialRole: UserRole;
  displayName: string;
  courses: CourseItem[];
  navigate: (route: PageRoute) => void;
  onOpenCalendar?: () => void;
  lang?: Language;
  studentId?: string;
  progress?: Record<string, LearnerProgress>;
}

export const RolePortals: React.FC<RolePortalsProps> = ({
  initialRole,
  displayName,
  courses,
  navigate,
  onOpenCalendar,
  lang = 'en',
  studentId,
  progress,
}) => {
  const [activePortal, setActivePortal] = useState<'teacher' | 'student' | 'parent'>(
    initialRole === 'teacher' ? 'teacher' : initialRole === 'parent' ? 'parent' : 'student'
  );
  const [selectedBranchId, setSelectedBranchId] = useState(TENANT_BRANCHES[0].id);
  const [linkedChildIdx, setLinkedChildIdx] = useState(0);
  const [attendanceState, setAttendanceState] = useState<'present' | 'late' | 'absent'>('present');

  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa';
  const todayTri = formatTriCalendarDate(new Date().toISOString().slice(0, 10));

  const linkedChildren = [
    { name: 'Primary Enrolled Student', branch: TENANT_BRANCHES[0], track: 'Hifz & Tajweed' },
    { name: 'Online Branch Sibling', branch: TENANT_BRANCHES[2], track: 'Arabic & Tafsir' },
  ];
  const activeChild = linkedChildren[linkedChildIdx];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#A68432]">
            Dedicated Role Workspaces
          </p>
          <h3 className="text-lg font-bold text-[#0B2545]">
            {activePortal === 'teacher'
              ? 'Teacher Portal'
              : activePortal === 'parent'
              ? 'Parent Portal'
              : 'Student Portal'}
          </h3>
        </div>
        <div className="inline-flex p-1 bg-[#F2F5F9] rounded-xl gap-1">
          {(
            [
              { id: 'teacher', label: 'Teacher', icon: <Users className="w-3.5 h-3.5" /> },
              { id: 'student', label: 'Student', icon: <GraduationCap className="w-3.5 h-3.5" /> },
              { id: 'parent', label: 'Parent', icon: <Bell className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActivePortal(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg ${
                activePortal === t.id ? 'bg-[#0B2545] text-[#E5C97B]' : 'text-slate-600 hover:bg-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TEACHER PORTAL */}
      {activePortal === 'teacher' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#0B2545] text-white rounded-xl">
            <div>
              <p className="text-xs text-[#E5C97B]">Assalamu Alaikum, {displayName}</p>
              <p className="text-sm font-bold mt-0.5">
                {todayTri.gregorian} · {todayTri.hijri} · {todayTri.ethiopian}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white/10 border border-white/25 rounded-lg text-white"
              >
                {TENANT_BRANCHES.map((b) => (
                  <option key={b.id} value={b.id} className="text-slate-900">
                    {b.name}
                  </option>
                ))}
              </select>
              {onOpenCalendar && (
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#C8A44D] text-[#071A33] rounded-lg"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Sync Calendar
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <ClipboardCheck className="w-4 h-4 text-[#C8A44D]" />
                Quick Attendance
              </div>
              <p className="text-xs text-slate-500">Mark session status for active halaqah:</p>
              <div className="flex gap-1.5 pt-1">
                {(['present', 'late', 'absent'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAttendanceState(st)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md capitalize border ${
                      attendanceState === st
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <BookMarked className="w-4 h-4 text-[#C8A44D]" />
                Hifz Progress &amp; Grading
              </div>
              <p className="text-xs text-slate-600">
                Record Sabaq, Sabqi, Manzil, and tajweed feedback directly from the Admin &amp; Teacher Operations console.
              </p>
              <StatusBadge label="Synced with Parent Alerts" tone="emerald" dot />
            </div>

            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <Radio className="w-4 h-4 text-rose-600" />
                Live Class Launcher
              </div>
              <p className="text-xs text-slate-600">
                Timezone: <strong>{localTz}</strong>. Launch scheduled Google Meet study circles automatically.
              </p>
              <button
                type="button"
                onClick={() => navigate('elearning')}
                className="text-xs font-bold text-[#0B2545] underline"
              >
                Open E-Learning →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT PORTAL */}
      {activePortal === 'student' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#F2F5F9] rounded-xl space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <Video className="w-4 h-4 text-[#C8A44D]" />
                Live Session Timezone
              </div>
              <p className="text-xs text-slate-600">
                Join links auto-convert to your local timezone: <strong>{localTz}</strong>.
              </p>
            </div>
            <div className="p-4 bg-[#F2F5F9] rounded-xl space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <BookMarked className="w-4 h-4 text-[#C8A44D]" />
                Enrolled Courses
              </div>
              <p className="text-xs text-slate-600">
                {courses.length} active portal courses available in Library &amp; E-Learning.
              </p>
            </div>
            <div className="p-4 bg-[#F2F5F9] rounded-xl space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <Award className="w-4 h-4 text-[#C8A44D]" />
                Progress Badges &amp; Diploma
              </div>
              <p className="text-xs text-slate-600">
                Complete lessons to unlock your printable Islamic Diploma PDF below.
              </p>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="h-[260px] rounded-2xl border border-slate-200 bg-[#F2F5F9]/60 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
                <span>{lang === 'om' ? 'Hordoffii Hifzii fe’aa jira...' : 'Loading daily Hifz tracker...'}</span>
              </div>
            }
          >
            <DailyHifzTracker lang={lang} studentId={studentId} />
          </Suspense>

          <Suspense
            fallback={
              <div className="h-[280px] rounded-2xl border border-slate-200 bg-[#F2F5F9]/60 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
                <span>{lang === 'om' ? 'Tarree qira’ataa fe’aa jira...' : 'Loading recitation playlists...'}</span>
              </div>
            }
          >
            <RecitationPlaylistManager lang={lang} />
          </Suspense>

          <Suspense
            fallback={
              <div className="h-[280px] rounded-2xl border border-slate-200 bg-[#F2F5F9]/60 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
                <span>{lang === 'om' ? 'Chaartii fe’aa jira...' : 'Loading progress chart...'}</span>
              </div>
            }
          >
            <StudentProgressChart lang={lang} studentId={studentId} progress={progress} />
          </Suspense>

          <Suspense
            fallback={
              <div className="h-[260px] rounded-2xl border border-slate-200 bg-[#F2F5F9]/60 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
                <span>{lang === 'om' ? 'Qormaata guyyaa fe’aa jira...' : 'Loading daily quiz...'}</span>
              </div>
            }
          >
            <DailyQuranQuiz lang={lang} studentKey={studentId} compact />
          </Suspense>

          <Suspense
            fallback={
              <div className="h-[320px] rounded-2xl border border-slate-200 bg-[#F2F5F9]/60 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
                <span>{lang === 'om' ? 'Xiinxala Hifzii fe’aa jira...' : 'Loading analytics dashboard...'}</span>
              </div>
            }
          >
            <StudentPerformanceAnalytics
              lang={lang}
              mode="student"
              studentId={studentId}
              studentName={displayName}
              progress={progress}
            />
          </Suspense>

          <Suspense
            fallback={
              <div className="h-[220px] rounded-2xl border border-slate-200 bg-[#F2F5F9]/60 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
                <span>{lang === 'om' ? 'Galmee kabajaa fe’aa jira...' : 'Loading Honor Roll...'}</span>
              </div>
            }
          >
            <div className="border-t border-slate-200 pt-6">
              <HonorRollSection lang={lang} compact />
            </div>
          </Suspense>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('live-sessions')}
              className="px-4 py-2 text-xs font-bold bg-rose-600 text-white rounded-lg cursor-pointer hover:bg-rose-700"
            >
              Join Live Sessions
            </button>
            <button
              type="button"
              onClick={() => navigate('elearning')}
              className="px-4 py-2 text-xs font-bold bg-[#0B2545] text-white rounded-lg cursor-pointer"
            >
              Open Recorded Lectures
            </button>
            <button
              type="button"
              onClick={() => navigate('library')}
              className="px-4 py-2 text-xs font-bold bg-[#C8A44D]/20 text-[#0B2545] border border-[#C8A44D]/40 rounded-lg cursor-pointer"
            >
              Open Digital Library Reader
            </button>
          </div>
        </div>
      )}

      {/* PARENT PORTAL */}
      {activePortal === 'parent' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F2F5F9] border border-slate-200 rounded-xl">
            <div>
              <p className="text-[11px] uppercase font-bold text-slate-500">Linked Child Switcher (Multi-Branch)</p>
              <p className="text-sm font-bold text-[#0B2545] mt-0.5">
                {activeChild.name} · {activeChild.branch.name}
              </p>
            </div>
            <div className="flex gap-2">
              {linkedChildren.map((child, idx) => (
                <button
                  key={child.name}
                  type="button"
                  onClick={() => setLinkedChildIdx(idx)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    linkedChildIdx === idx
                      ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {child.branch.code}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#0B2545]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Attendance Alerts
              </div>
              <p className="text-xs text-slate-600">
                Real-time notifications appear here when teachers log Sabaq, Sabqi, Manzil, or absence updates.
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#0B2545]">
                <BookMarked className="w-4 h-4 text-[#C8A44D]" />
                Teacher Remarks
              </div>
              <p className="text-xs text-slate-600">
                Branch timezone: <strong>{activeChild.branch.timezone}</strong> · Track: {activeChild.track}.
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#0B2545]">
                <CreditCard className="w-4 h-4 text-[#0B2545]" />
                Tuition &amp; Fee Status
              </div>
              <p className="text-xs text-slate-600">
                Currency: <strong>{activeChild.branch.currency}</strong>. Invoices and installment reminders are managed per branch.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
