import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  DollarSign,
  Edit3,
  GraduationCap,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ManagedCourseItem,
  TeacherItem,
  UserProfile,
  UserRole,
} from '../../types';
import {
  adminCreateStudentRecord,
  adminDeleteUserProfile,
  deleteManagedCourse,
  saveManagedCourse,
} from '../../lib/adminConsoleService';
import {
  adminDeleteTeacher,
  adminSaveTeacher,
  adminUpdateUserRole,
} from '../../lib/portalService';
import {
  ConfirmModal,
  EmptyState,
  KpiCard,
  ModalDialog,
  SearchInput,
  SectionHeader,
  StatusBadge,
} from './AdminShared';

// =========================
// 1. COURSES MODULE
// =========================
interface CoursesModuleProps {
  courses: ManagedCourseItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const EMPTY_COURSE: ManagedCourseItem = {
  id: '',
  titleOm: '',
  titleEn: '',
  teacherName: '',
  levelOm: 'Beginner',
  levelEn: 'Beginner',
  format: 'mixed',
  accessLabelOm: 'Open',
  accessLabelEn: 'Open',
  summaryOm: '',
  summaryEn: '',
  lessonCount: 12,
  arabicAccent: 'القرآن الكريم',
  priceUsd: 0,
  status: 'published',
  studentCount: 0,
  subjectCount: 1,
};

export const CoursesModule: React.FC<CoursesModuleProps> = ({
  courses,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<ManagedCourseItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ManagedCourseItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const st = c.status || 'published';
      if (tab !== 'all' && st !== tab) return false;
      if (!q) return true;
      return (
        c.titleEn.toLowerCase().includes(q) ||
        c.titleOm.toLowerCase().includes(q) ||
        (c.teacherName || '').toLowerCase().includes(q)
      );
    });
  }, [courses, search, tab]);

  const publishedCount = courses.filter((c) => (c.status || 'published') === 'published').length;
  const draftCount = courses.filter((c) => c.status === 'draft').length;
  const totalEnrolled = courses.reduce((sum, c) => sum + (Number(c.studentCount) || 0), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.titleEn.trim() && !editing.titleOm.trim()) {
      onNotify('Please enter a course title.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveManagedCourse(editing);
      onNotify(editing.id ? 'Course updated.' : 'Course created.', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save course.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await deleteManagedCourse(deleting.id);
      onNotify('Course deleted.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete course.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Courses"
        subtitle="Create, edit, publish, and organize Markaza Qur'aanaa courses."
        actions={
          <>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setEditing({ ...EMPTY_COURSE })}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
            >
              <Plus className="w-4 h-4 text-[#E5C97B]" />
              Create Course
            </button>
          </>
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Courses" value={courses.length} icon={<BookOpen className="w-5 h-5" />} accent="navy" />
        <KpiCard label="Published" value={publishedCount} icon={<BookOpen className="w-5 h-5" />} accent="emerald" />
        <KpiCard label="Drafts" value={draftCount} icon={<Edit3 className="w-5 h-5" />} accent="amber" />
        <KpiCard label="Course Seats" value={totalEnrolled} icon={<Users className="w-5 h-5" />} accent="gold" />
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg gap-1 self-start">
          {(
            [
              { id: 'all', label: `All (${courses.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Draft (${draftCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                tab === t.id
                  ? 'bg-[#0B2545] text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search courses or teacher..."
          className="w-full sm:w-72"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No courses found"
          description="Create your first course or adjust your search filter."
          action={
            <button
              type="button"
              onClick={() => setEditing({ ...EMPTY_COURSE })}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
            >
              Create First Course
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Teacher</th>
                  <th className="px-4 py-3">Format / Lessons</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Students</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  const st = c.status || 'published';
                  return (
                    <tr key={c.id} className="hover:bg-[#F2F5F9]/70 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0B2545]">{c.titleEn || c.titleOm}</p>
                        <p className="text-xs text-slate-500">{c.titleOm}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{c.teacherName || 'Unassigned'}</td>
                      <td className="px-4 py-3.5 text-slate-600 capitalize">
                        {c.format} · {c.lessonCount} lessons
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#0B2545]">
                        {c.priceUsd && c.priceUsd > 0 ? `$${c.priceUsd.toFixed(2)}` : 'Free'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 tabular-nums">{c.studentCount || 0}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          label={st}
                          tone={st === 'published' ? 'emerald' : 'amber'}
                          dot
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditing({ ...c })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md hover:bg-slate-200 mr-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Course Modal */}
      <ModalDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Course' : 'Create Course'}
        subtitle="Configure course details in Afaan Oromoo & English."
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title (English) *</label>
                <input
                  type="text"
                  required
                  value={editing.titleEn}
                  onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Afaan Oromoo) *</label>
                <input
                  type="text"
                  required
                  value={editing.titleOm}
                  onChange={(e) => setEditing({ ...editing, titleOm: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Instructor</label>
                <input
                  type="text"
                  value={editing.teacherName}
                  onChange={(e) => setEditing({ ...editing, teacherName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
                <select
                  value={editing.format}
                  onChange={(e) =>
                    setEditing({ ...editing, format: e.target.value as ManagedCourseItem['format'] })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B2545]"
                >
                  <option value="mixed">Mixed</option>
                  <option value="video">Video</option>
                  <option value="audio">Audio</option>
                  <option value="pdf">PDF</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={editing.status || 'published'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B2545]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lessons</label>
                <input
                  type="number"
                  min={0}
                  value={editing.lessonCount}
                  onChange={(e) => setEditing({ ...editing, lessonCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subjects</label>
                <input
                  type="number"
                  min={0}
                  value={editing.subjectCount || 0}
                  onChange={(e) => setEditing({ ...editing, subjectCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Students</label>
                <input
                  type="number"
                  min={0}
                  value={editing.studentCount || 0}
                  onChange={(e) => setEditing({ ...editing, studentCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  <DollarSign className="w-3 h-3 inline" /> Price (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={editing.priceUsd || 0}
                  onChange={(e) => setEditing({ ...editing, priceUsd: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Summary (English)</label>
                <textarea
                  rows={3}
                  value={editing.summaryEn}
                  onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Summary (Afaan Oromoo)</label>
                <textarea
                  rows={3}
                  value={editing.summaryOm}
                  onChange={(e) => setEditing({ ...editing, summaryOm: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Course'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Course?"
        description={`Remove "${deleting?.titleEn || deleting?.titleOm}" from Firestore permanently?`}
        confirmLabel="Delete Course"
        destructive
        busy={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

// =========================
// 2. TEACHERS MODULE
// =========================
interface TeachersModuleProps {
  teachers: TeacherItem[];
  userProfiles: UserProfile[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const EMPTY_TEACHER: TeacherItem = {
  id: '',
  fullName: '',
  roleOm: 'Barsiisaa Qur’aanaa',
  roleEn: 'Quran Instructor',
  qualifications: '',
  experienceOm: '',
  experienceEn: '',
  subjects: '',
  biographyOm: '',
  biographyEn: '',
  orderIndex: 1,
};

export const TeachersModule: React.FC<TeachersModuleProps> = ({
  teachers,
  userProfiles,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<TeacherItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<TeacherItem | null>(null);
  const [roleUpdatingUid, setRoleUpdatingUid] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.subjects.toLowerCase().includes(q) ||
        t.qualifications.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const teacherAccounts = useMemo(
    () => userProfiles.filter((u) => u.role === 'teacher' || u.role === 'admin'),
    [userProfiles]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.fullName.trim()) {
      onNotify('Teacher full name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminSaveTeacher({
        ...editing,
        orderIndex: Math.max(0, Math.round(Number(editing.orderIndex) || 0)),
      });
      onNotify(editing.id ? 'Teacher profile updated.' : 'Teacher profile added.', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save teacher.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await adminDeleteTeacher(deleting.id);
      onNotify('Teacher profile removed.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete teacher.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (profile: UserProfile, role: UserRole) => {
    setRoleUpdatingUid(profile.uid);
    try {
      await adminUpdateUserRole(profile, role);
      onNotify(`Updated ${profile.displayName}'s role to ${role}.`, 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update role.', 'error');
    } finally {
      setRoleUpdatingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Teachers"
        subtitle="Manage faculty profiles and role-based teacher access."
        actions={
          <>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setEditing({ ...EMPTY_TEACHER, orderIndex: teachers.length + 1 })}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
            >
              <Plus className="w-4 h-4 text-[#E5C97B]" />
              Add Teacher
            </button>
          </>
        }
      />

      {/* Credentials Notice */}
      <div className="bg-[#0B2545]/5 border border-[#0B2545]/15 rounded-xl p-4 flex items-start gap-3">
        <KeyRound className="w-5 h-5 text-[#0B2545] shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700">
          <p className="font-semibold text-[#0B2545]">Teacher Account Credentials Notice</p>
          <p className="text-xs text-slate-600 mt-0.5">
            Faculty sign in securely through the Role-Based Portal (<code className="font-mono">#/auth</code>) using their verified email/password or Google account. Promote a signed-up user to <strong>Teacher</strong> below.
          </p>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search teachers by name, subject, or qualification..."
        className="max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No teachers found"
          description="Add faculty profiles to display them on the public Teachers page."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0B2545]">{t.fullName}</h3>
                    <p className="text-xs font-medium text-[#A68432]">{t.roleEn || t.roleOm}</p>
                  </div>
                  <StatusBadge label={`#${t.orderIndex}`} tone="navy" />
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <p>
                    <strong className="text-slate-800">Subjects:</strong> {t.subjects || '—'}
                  </p>
                  <p>
                    <strong className="text-slate-800">Qualifications:</strong> {t.qualifications || '—'}
                  </p>
                  <p>
                    <strong className="text-slate-800">Experience:</strong> {t.experienceEn || t.experienceOm || '—'}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ ...t })}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md hover:bg-slate-200"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(t)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md hover:bg-rose-100"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Role-Assigned Staff Accounts */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F2F5F9] border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0B2545]" />
            <h3 className="text-sm font-bold text-[#0B2545]">Role-Based Account Assignments</h3>
          </div>
          <span className="text-xs text-slate-500">{userProfiles.length} total accounts</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Current Role</th>
                <th className="px-4 py-2.5 text-right">Assign Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(teacherAccounts.length > 0 ? userProfiles : userProfiles).slice(0, 20).map((u) => (
                <tr key={u.uid} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-[#0B2545]">{u.displayName}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      label={u.role}
                      tone={u.role === 'admin' ? 'navy' : u.role === 'teacher' ? 'gold' : 'slate'}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <select
                      disabled={roleUpdatingUid === u.uid}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                      className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="student">Student</option>
                      <option value="parent">Parent</option>
                      <option value="teacher">Teacher</option>
                      <option value="editor">Editor</option>
                      <option value="registrar">Registrar</option>
                      <option value="accountant">Accountant</option>
                      <option value="board_member">Board Member</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
              {userProfiles.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-400">
                    No registered portal accounts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Teacher Modal */}
      <ModalDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Teacher Profile' : 'Add Teacher Profile'}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editing.fullName}
                  onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={editing.orderIndex}
                  onChange={(e) => setEditing({ ...editing, orderIndex: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role (English)</label>
                <input
                  type="text"
                  value={editing.roleEn}
                  onChange={(e) => setEditing({ ...editing, roleEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role (Afaan Oromoo)</label>
                <input
                  type="text"
                  value={editing.roleOm}
                  onChange={(e) => setEditing({ ...editing, roleOm: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subjects Taught</label>
                <input
                  type="text"
                  value={editing.subjects}
                  onChange={(e) => setEditing({ ...editing, subjects: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qualifications</label>
                <input
                  type="text"
                  value={editing.qualifications}
                  onChange={(e) => setEditing({ ...editing, qualifications: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (EN)</label>
                <input
                  type="text"
                  value={editing.experienceEn}
                  onChange={(e) => setEditing({ ...editing, experienceEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (OM)</label>
                <input
                  type="text"
                  value={editing.experienceOm}
                  onChange={(e) => setEditing({ ...editing, experienceOm: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Biography (EN)</label>
                <textarea
                  rows={3}
                  value={editing.biographyEn}
                  onChange={(e) => setEditing({ ...editing, biographyEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Biography (OM)</label>
                <textarea
                  rows={3}
                  value={editing.biographyOm}
                  onChange={(e) => setEditing({ ...editing, biographyOm: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Teacher'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Remove Teacher Profile?"
        description={`Delete "${deleting?.fullName}" from the published Teachers directory?`}
        confirmLabel="Delete"
        destructive
        busy={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

// =========================
// 3. STUDENTS MODULE
// =========================
interface StudentsModuleProps {
  userProfiles: UserProfile[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const StudentsModule: React.FC<StudentsModuleProps> = ({
  userProfiles,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<UserProfile | null>(null);
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    age: '',
    phone: '',
    courseInterest: '',
  });

  const students = useMemo(
    () => userProfiles.filter((u) => u.role === 'student' || u.role === 'parent'),
    [userProfiles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.courseInterest || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.displayName.trim() || !form.email.trim()) {
      onNotify('Student name and email are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminCreateStudentRecord(form);
      onNotify('Student record created in Firestore.', 'success');
      setShowAdd(false);
      setForm({ displayName: '', email: '', age: '', phone: '', courseInterest: '' });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create student.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await adminDeleteUserProfile(deleting.uid);
      onNotify('Student record deleted.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete student.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Students"
        subtitle="Directory of registered students and parent accounts."
        actions={
          <>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
            >
              <UserPlus className="w-4 h-4 text-[#E5C97B]" />
              Add Student
            </button>
          </>
        }
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by name, email, phone, or course..."
        className="max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-6 h-6" />}
          title="No students found"
          description="Register a student manually or wait for learners to sign up via the portal."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Age</th>
                  <th className="px-4 py-3">Course / Interest</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.uid} className="hover:bg-[#F2F5F9]/70">
                    <td className="px-4 py-3 font-semibold text-[#0B2545]">
                      {s.displayName}
                      <span className="ml-2 text-[10px] uppercase text-slate-400">{s.role}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.email}</td>
                    <td className="px-4 py-3 text-slate-600">{s.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{s.age || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{s.courseInterest || '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={s.status || 'active'}
                        tone={s.status === 'suspended' ? 'rose' : 'emerald'}
                        dot
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleting(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ModalDialog
        open={showAdd}
        title="Register New Student"
        subtitle="Create a student profile record directly in Firestore."
        maxWidth="max-w-lg"
        onClose={() => setShowAdd(false)}
      >
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
              <input
                type="text"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Course / Program</label>
            <input
              type="text"
              value={form.courseInterest}
              onChange={(e) => setForm({ ...form, courseInterest: e.target.value })}
              placeholder="e.g., Hifz & Tajweed"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Create Student'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Remove Student Record?"
        description={`Delete "${deleting?.displayName}" (${deleting?.email}) from user profiles?`}
        confirmLabel="Remove"
        destructive
        busy={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
