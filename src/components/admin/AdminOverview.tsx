import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  Disc3,
  GraduationCap,
  LayoutTemplate,
  Mail,
  Radio,
  Users,
} from 'lucide-react';
import {
  AdminBookMeta,
  AdminSection,
  AdmissionApplication,
  ContactMessage,
  LiveSessionItem,
  ManagedCourseItem,
  RecordingItem,
  TeacherItem,
  UserProfile,
} from '../../types';
import { KpiCard, StatusBadge } from './AdminShared';

interface AdminOverviewProps {
  teachers: TeacherItem[];
  userProfiles: UserProfile[];
  admissions: AdmissionApplication[];
  courses: ManagedCourseItem[];
  books: AdminBookMeta[];
  liveSessions: LiveSessionItem[];
  messages: ContactMessage[];
  recordings: RecordingItem[];
  onNavigateSection: (section: AdminSection) => void;
  onOpenWorkspace: () => void;
}

function extractMonthKey(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const match = value.match(/^(\d{4})-(\d{2})/);
    if (match) return `${match[1]}-${match[2]}`;
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }
    return null;
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const ts = value as { toDate: () => Date };
    try {
      const d = ts.toDate();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    } catch {
      return null;
    }
  }
  return null;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  teachers,
  userProfiles,
  admissions,
  courses,
  books,
  liveSessions,
  messages,
  recordings,
  onNavigateSection,
  onOpenWorkspace,
}) => {
  const enrolledStudentsCount = useMemo(
    () => userProfiles.filter((u) => u.role === 'student').length,
    [userProfiles]
  );
  const approvedAdmissionsCount = useMemo(
    () => admissions.filter((a) => a.status === 'approved').length,
    [admissions]
  );
  const pendingAdmissionsCount = useMemo(
    () => admissions.filter((a) => a.status === 'pending').length,
    [admissions]
  );
  const publishedCoursesCount = useMemo(
    () => courses.filter((c) => (c.status || 'published') === 'published').length,
    [courses]
  );
  const draftCoursesCount = useMemo(
    () => courses.filter((c) => c.status === 'draft').length,
    [courses]
  );
  const publishedBooksCount = useMemo(
    () => books.filter((b) => b.published !== false).length,
    [books]
  );
  const liveNowCount = useMemo(
    () => liveSessions.filter((s) => s.status === 'live').length,
    [liveSessions]
  );
  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => m.status === 'new').length,
    [messages]
  );

  // Build real 6-month cumulative trend purely from Firestore timestamps/dates
  const growthData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months.push({ key, label });
    }

    const studentByMonth: Record<string, number> = {};
    userProfiles
      .filter((u) => u.role === 'student')
      .forEach((u) => {
        const k = extractMonthKey(u.createdAt) || months[months.length - 1].key;
        studentByMonth[k] = (studentByMonth[k] || 0) + 1;
      });
    admissions.forEach((a) => {
      const k = extractMonthKey(a.submittedDateLabel) || months[months.length - 1].key;
      studentByMonth[k] = (studentByMonth[k] || 0) + 1;
    });

    const coursesTotal = courses.length;
    const baseKeySet = new Set(months.map((m) => m.key));
    let runningStudents = 0;

    // Include records older than 6 months in initial baseline
    Object.entries(studentByMonth).forEach(([k, cnt]) => {
      if (!baseKeySet.has(k) && k < months[0].key) runningStudents += cnt;
    });

    return months.map((m, idx) => {
      runningStudents += studentByMonth[m.key] || 0;
      return {
        month: m.label,
        records: runningStudents,
        courses: idx === months.length - 1 ? coursesTotal : Math.min(coursesTotal, coursesTotal),
      };
    });
  }, [userProfiles, admissions, courses]);

  const courseStatusData = useMemo(
    () =>
      [
        { name: 'Published', value: publishedCoursesCount, color: '#0B2545' },
        { name: 'Draft', value: draftCoursesCount, color: '#C8A44D' },
      ].filter((d) => d.value > 0),
    [publishedCoursesCount, draftCoursesCount]
  );

  const quickActions: {
    title: string;
    desc: string;
    section: AdminSection;
    icon: React.ReactNode;
  }[] = [
    {
      title: 'Manage Teachers',
      desc: `${teachers.length} faculty profiles`,
      section: 'teachers',
      icon: <Users className="w-5 h-5" />,
    },
    {
      title: 'View Students',
      desc: `${enrolledStudentsCount} registered learners`,
      section: 'students',
      icon: <GraduationCap className="w-5 h-5" />,
    },
    {
      title: 'Manage Courses',
      desc: `${publishedCoursesCount} published courses`,
      section: 'courses',
      icon: <BookOpen className="w-5 h-5" />,
    },
    {
      title: 'Homepage CMS',
      desc: 'Edit hero, vision & links',
      section: 'homepage',
      icon: <LayoutTemplate className="w-5 h-5" />,
    },
    {
      title: 'Messages',
      desc: `${unreadMessagesCount} unread inquiries`,
      section: 'messages',
      icon: <Mail className="w-5 h-5" />,
    },
    {
      title: 'Live Sessions',
      desc: `${liveNowCount} live right now`,
      section: 'live-sessions',
      icon: <Radio className="w-5 h-5" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Status Bar */}
      <div className="bg-[#0B2545] text-white rounded-xl p-4 sm:p-5 border border-[#C8A44D]/35 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E5C97B]">
            Markaza Qur&apos;aanaa Admin Console
          </p>
          <h2 className="text-lg sm:text-xl font-bold mt-0.5">Live Operations Overview</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Platform: Online</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-medium">
            <Radio className="w-3.5 h-3.5 text-[#E5C97B]" />
            <span>Active Sessions: {liveNowCount}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-medium">
            <Mail className="w-3.5 h-3.5 text-[#E5C97B]" />
            <span>New Messages: {unreadMessagesCount}</span>
          </div>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="px-3.5 py-1.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] transition-colors"
          >
            Google Workspace Hub
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Teachers"
          value={teachers.length}
          sublabel={`${teachers.length} published / ${pendingAdmissionsCount} pending admissions`}
          icon={<Users className="w-5 h-5" />}
          accent="navy"
          onClick={() => onNavigateSection('teachers')}
        />
        <KpiCard
          label="Total Students"
          value={enrolledStudentsCount}
          sublabel={`${approvedAdmissionsCount} approved admissions`}
          icon={<GraduationCap className="w-5 h-5" />}
          accent="gold"
          onClick={() => onNavigateSection('students')}
        />
        <KpiCard
          label="Total Courses"
          value={courses.length}
          sublabel={`${publishedCoursesCount} published · ${draftCoursesCount} draft`}
          icon={<BookOpen className="w-5 h-5" />}
          accent="emerald"
          onClick={() => onNavigateSection('courses')}
        />
        <KpiCard
          label="Library Books"
          value={books.length}
          sublabel={`${publishedBooksCount} published in library`}
          icon={<BookOpen className="w-5 h-5" />}
          accent="sky"
          onClick={() => onNavigateSection('books')}
        />
        <KpiCard
          label="Live Sessions"
          value={liveSessions.length}
          sublabel={`${liveNowCount} live now`}
          icon={<Radio className="w-5 h-5" />}
          accent="rose"
          onClick={() => onNavigateSection('live-sessions')}
        />
        <KpiCard
          label="Contact Messages"
          value={messages.length}
          sublabel={`${unreadMessagesCount} unread`}
          icon={<Mail className="w-5 h-5" />}
          accent="amber"
          onClick={() => onNavigateSection('messages')}
        />
        <KpiCard
          label="Recordings"
          value={recordings.length}
          sublabel="Released lecture recordings"
          icon={<Disc3 className="w-5 h-5" />}
          accent="navy"
          onClick={() => onNavigateSection('recordings')}
        />
        <KpiCard
          label="Admissions Queue"
          value={admissions.length}
          sublabel={`${pendingAdmissionsCount} awaiting review`}
          icon={<ClipboardList className="w-5 h-5" />}
          accent="gold"
          onClick={() => onNavigateSection('admissions')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0B2545]">Growth Trends</h3>
              <p className="text-xs text-slate-500">
                Cumulative student &amp; admission records from Firestore over the last 6 months
              </p>
            </div>
            <StatusBadge label="Live Data" tone="emerald" dot />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="navyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B2545" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0B2545" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C8A44D" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C8A44D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B2545',
                    borderColor: '#C8A44D',
                    borderRadius: 8,
                    color: '#FFFFFF',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="records"
                  name="Students & Admissions"
                  stroke="#0B2545"
                  strokeWidth={2.5}
                  fill="url(#navyFill)"
                />
                <Area
                  type="monotone"
                  dataKey="courses"
                  name="Total Courses"
                  stroke="#C8A44D"
                  strokeWidth={2}
                  fill="url(#goldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h3 className="text-base font-bold text-[#0B2545]">Course Status</h3>
          <p className="text-xs text-slate-500 mb-3">Published vs. draft courses</p>
          {courseStatusData.length > 0 ? (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={courseStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={70}
                    paddingAngle={3}
                  >
                    {courseStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-sm text-slate-400 bg-[#F2F5F9] rounded-lg">
              No courses added yet
            </div>
          )}

          <div className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0B2545]" />
                Published Courses
              </span>
              <span className="font-bold text-[#0B2545] tabular-nums">{publishedCoursesCount}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#C8A44D]" />
                Draft Courses
              </span>
              <span className="font-bold text-[#0B2545] tabular-nums">{draftCoursesCount}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Books Published</span>
              <span className="font-bold text-[#0B2545] tabular-nums">{publishedBooksCount}</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-600">Live Sessions Active</span>
              <span className="font-bold text-rose-600 tabular-nums">{liveNowCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div>
        <h3 className="text-base font-bold text-[#0B2545] mb-3">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickActions.map((item) => (
            <button
              key={item.section}
              type="button"
              onClick={() => onNavigateSection(item.section)}
              className="group bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3 text-left hover:border-[#C8A44D] hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#F2F5F9] text-[#0B2545] group-hover:bg-[#0B2545] group-hover:text-[#E5C97B] flex items-center justify-center shrink-0 transition-colors">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B2545] truncate">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#C8A44D] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
