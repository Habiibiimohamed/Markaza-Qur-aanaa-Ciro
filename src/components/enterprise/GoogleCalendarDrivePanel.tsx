import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  CloudUpload,
  Edit3,
  ExternalLink,
  FileCode2,
  FolderArchive,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Video,
} from 'lucide-react';
import {
  AdminBookMeta,
  AdmissionApplication,
  AnnouncementItem,
  LiveSessionItem,
  ManagedCourseItem,
  TeacherItem,
} from '../../types';
import { connectGoogleWorkspace, getWorkspaceAccessToken } from '../../lib/firebase';
import {
  buildCurriculumBackupBundle,
  CalendarEventItem,
  createGoogleCalendarEvent,
  deleteDriveBackupFile,
  deleteGoogleCalendarEvent,
  DriveBackupFile,
  DriveBackupPolicy,
  listDriveBackups,
  listUpcomingCalendarEvents,
  loadDriveBackupPolicy,
  saveDriveBackupPolicy,
  syncLiveSessionsTwoWay,
  TwoWaySyncSummary,
  updateGoogleCalendarEvent,
  uploadBackupToGoogleDrive,
} from '../../lib/googleCalendarAndDrive';
import { saveLiveSession } from '../../lib/adminConsoleService';
import { deriveCertificateId, generateCourseCertificatePdfBlob } from '../../lib/certificatePdf';
import { MULTI_TENANT_POSTGRES_SCHEMA_SQL } from '../../docs/multiTenantPostgresSchema';
import { INTERNATIONAL_TIMEZONES } from '../../data/multiTenantData';
import { ConfirmModal, InlineNotice, ModalDialog, StatusBadge } from '../admin/AdminShared';

interface GoogleCalendarDrivePanelProps {
  courses?: ManagedCourseItem[];
  admissions?: AdmissionApplication[];
  teachers?: TeacherItem[];
  books?: AdminBookMeta[];
  liveSessions?: LiveSessionItem[];
  announcements?: AnnouncementItem[];
  brandName?: string;
  roleLabel?: 'admin' | 'teacher';
  onRefreshCms?: () => Promise<void>;
  onNotify?: (msg: string, tone?: 'success' | 'error') => void;
}

function toDatetimeLocal(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const GoogleCalendarDrivePanel: React.FC<GoogleCalendarDrivePanelProps> = ({
  courses = [],
  admissions = [],
  teachers = [],
  books = [],
  liveSessions = [],
  announcements = [],
  brandName = "Al-Furqan / Markaza Qur'aanaa",
  roleLabel = 'admin',
  onRefreshCms,
  onNotify,
}) => {
  const [token, setToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [connecting, setConnecting] = useState(false);
  const [tab, setTab] = useState<'calendar' | 'drive'>('calendar');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(
    null
  );

  // Calendar state
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [eventType, setEventType] = useState<'study_circle' | 'admission_interview'>('study_circle');
  const [selectedAdmissionId, setSelectedAdmissionId] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [startIso, setStartIso] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toDatetimeLocal(d.toISOString());
  });
  const [durationMin, setDurationMin] = useState(45);
  const [timeZone, setTimeZone] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa'
  );
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [addMeet, setAddMeet] = useState(true);
  const [lastSync, setLastSync] = useState<TwoWaySyncSummary | null>(null);

  // Edit existing event modal state
  const [editingEvent, setEditingEvent] = useState<{
    id: string;
    summary: string;
    description: string;
    startIso: string;
    durationMin: number;
    timeZone: string;
  } | null>(null);

  // Drive backup state
  const [backups, setBackups] = useState<DriveBackupFile[]>([]);
  const [backupFilter, setBackupFilter] = useState<'all' | 'diploma' | 'curriculum'>('all');
  const [policy, setPolicy] = useState<DriveBackupPolicy>(() => loadDriveBackupPolicy());
  const [certStudentName, setCertStudentName] = useState('');
  const [certCourseTitle, setCertCourseTitle] = useState(courses[0]?.titleEn || 'Hifz & Tajweed');

  // Mandatory confirmation modal for all mutating/destructive Workspace calls
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [busyConfirm, setBusyConfirm] = useState(false);

  const showMsg = (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setNotice({ tone, message });
    if (tone !== 'info') onNotify?.(message, tone);
  };

  const updatePolicy = (patch: Partial<DriveBackupPolicy>) => {
    setPolicy((prev) => {
      const next = { ...prev, ...patch };
      saveDriveBackupPolicy(next);
      return next;
    });
  };

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await connectGoogleWorkspace();
      setToken(res.accessToken);
      showMsg('Connected Google Calendar & Google Drive.', 'success');
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'Google connection failed.', 'error');
    } finally {
      setConnecting(false);
    }
  };

  const refreshData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      if (tab === 'calendar') {
        const list = await listUpcomingCalendarEvents(token, 30);
        setEvents(list);
      } else {
        const files = await listDriveBackups(token);
        setBackups(files);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed.';
      if (msg === 'AUTH_EXPIRED') {
        setToken(null);
        showMsg('Session expired. Please reconnect Google.', 'error');
      } else {
        showMsg(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [token, tab]);

  useEffect(() => {
    if (token) refreshData();
  }, [token, tab, refreshData]);

  const syncedSessionsCount = useMemo(
    () => liveSessions.filter((s) => Boolean(s.calendarEventId)).length,
    [liveSessions]
  );
  const unsyncedSessionsCount = useMemo(
    () => liveSessions.filter((s) => !s.calendarEventId && s.scheduledAt && s.status !== 'completed').length,
    [liveSessions]
  );
  const pendingAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'pending'),
    [admissions]
  );
  const approvedAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'approved'),
    [admissions]
  );

  const filteredBackups = useMemo(() => {
    if (backupFilter === 'all') return backups;
    if (backupFilter === 'diploma') {
      return backups.filter((f) => /Diploma-|MQD-/i.test(f.name));
    }
    return backups.filter((f) => !/Diploma-|MQD-/i.test(f.name));
  }, [backups, backupFilter]);

  const handleSelectApplicantForInterview = (id: string) => {
    setSelectedAdmissionId(id);
    const app = admissions.find((a) => a.id === id);
    if (!app) return;
    setEventType('admission_interview');
    setSummary(`Admission Interview — ${app.fullName} (${app.applicationNumber})`);
    setDescription(
      `Applicant: ${app.fullName}\nApplication #: ${app.applicationNumber}\nProgram: ${app.programTitle}\nGuardian: ${app.parentName} (${app.parentPhone})\nPrior Qur'an Level: ${app.quranLevel}`
    );
  };

  const requestTwoWaySync = () => {
    if (!token) return;
    setConfirmState({
      title: 'Run Two-Way Google Calendar Sync?',
      description: `Sync ${liveSessions.length} CMS live sessions with your primary Google Calendar: push ${unsyncedSessionsCount} unsynced session(s) with Google Meet links, pull newer Calendar edits back into the CMS, and import any tagged [Quran Circle] events.`,
      confirmLabel: 'Run Two-Way Sync',
      onConfirm: async () => {
        const result = await syncLiveSessionsTwoWay(token, liveSessions, {
          brandName,
          defaultTimeZone: timeZone,
          onSaveSession: saveLiveSession,
          importTaggedEvents: true,
        });
        setLastSync(result);
        const summaryLine = `Sync complete: ${result.pushed} pushed, ${result.updatedRemote} updated on Calendar, ${result.pulledLocal} pulled into CMS, ${result.importedLocal} imported.`;
        showMsg(
          result.errors.length > 0
            ? `${summaryLine} (${result.errors.length} issue(s))`
            : summaryLine,
          result.errors.length > 0 ? 'info' : 'success'
        );
        await onRefreshCms?.();
        await refreshData();
      },
    });
  };

  const requestCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !summary.trim()) return;
    const label =
      eventType === 'study_circle' ? 'Live Quranic Study Circle' : 'Admission Interview';
    setConfirmState({
      title: `Create ${label} on Google Calendar?`,
      description: `Schedule "${summary.trim()}" at ${startIso.replace('T', ' ')} (${timeZone}) for ${durationMin} min${addMeet ? ' with a Google Meet video link' : ''}.`,
      confirmLabel: 'Schedule Event',
      onConfirm: async () => {
        const created = await createGoogleCalendarEvent(token, {
          summary: `[${eventType === 'study_circle' ? 'Quran Circle' : 'Interview'}] ${summary.trim()}`,
          description: description.trim() || `${label} scheduled via ${brandName}.`,
          startIso,
          durationMinutes: durationMin,
          timeZone,
          attendeeEmails: attendeeEmail ? attendeeEmail.split(',') : undefined,
          addGoogleMeet: addMeet,
          eventKind: eventType,
          brandName,
        });
        // If scheduling a study circle from the panel, also register it in CMS live_sessions
        if (eventType === 'study_circle' && roleLabel === 'admin') {
          await saveLiveSession({
            id: '',
            title: summary.trim(),
            courseId: courses[0]?.id || '',
            courseTitle: courses[0]?.titleEn || 'Quran Study Circle',
            teacherName: teachers[0]?.fullName || '',
            scheduledAt: startIso,
            meetingUrl: created.hangoutLink || '',
            status: 'scheduled',
            description: description.trim() || `Synced from Google Calendar.`,
            timeZone,
            calendarEventId: created.id,
            calendarHtmlLink: created.htmlLink || '',
            calendarSyncedAt: new Date().toISOString(),
          });
          await onRefreshCms?.();
        }
        setSummary('');
        setDescription('');
        setAttendeeEmail('');
        setSelectedAdmissionId('');
        showMsg('Event scheduled and synced to Google Calendar.', 'success');
        await refreshData();
      },
    });
  };

  const requestUpdateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingEvent) return;
    const draft = editingEvent;
    setConfirmState({
      title: 'Update Google Calendar Event?',
      description: `Apply changes to "${draft.summary}" scheduled at ${draft.startIso.replace('T', ' ')} (${draft.timeZone}) on your primary Google Calendar?`,
      confirmLabel: 'Save Update',
      onConfirm: async () => {
        await updateGoogleCalendarEvent(token, draft.id, {
          summary: draft.summary,
          description: draft.description,
          startIso: draft.startIso,
          durationMinutes: draft.durationMin,
          timeZone: draft.timeZone,
        });
        setEditingEvent(null);
        showMsg('Google Calendar event updated.', 'success');
        await refreshData();
      },
    });
  };

  const requestDeleteEvent = (ev: CalendarEventItem) => {
    if (!token) return;
    setConfirmState({
      title: 'Delete Calendar Event?',
      description: `Permanently remove "${ev.summary}" from your primary Google Calendar?`,
      confirmLabel: 'Delete Event',
      destructive: true,
      onConfirm: async () => {
        await deleteGoogleCalendarEvent(token, ev.id);
        showMsg('Calendar event removed.', 'success');
        await refreshData();
      },
    });
  };

  const requestBackupCertificate = () => {
    if (!token) return;
    const name = certStudentName.trim() || approvedAdmissions[0]?.fullName || admissions[0]?.fullName || 'Student';
    const course = certCourseTitle.trim() || 'Hifz & Tajweed';
    setConfirmState({
      title: 'Backup Diploma Certificate PDF to Google Drive?',
      description: `Generate a certified diploma PDF for "${name}" (${course}) and upload it to "Markaza Quraanaa Backups / Diploma Certificates".`,
      confirmLabel: 'Upload Backup',
      onConfirm: async () => {
        const certId = deriveCertificateId(name, course);
        const { blob, fileName } = generateCourseCertificatePdfBlob({
          certificateId: certId,
          studentName: name,
          courseTitle: course,
          completionDate: new Date().toISOString().slice(0, 10),
          completedLessons: 10,
          totalLessons: 10,
          averageScore: 95,
          institutionName: brandName,
          certificateStyle: 'diploma',
        });
        const uploaded = await uploadBackupToGoogleDrive(token, {
          fileName,
          mimeType: 'application/pdf',
          blob,
          category: 'Diploma Certificates',
          description: `Diploma certificate backup for ${name} — ${course}`,
        });
        updatePolicy({
          lastBackupAt: uploaded.backedUpAt,
          lastBackupSummary: `Diploma PDF backed up for ${name}`,
        });
        showMsg(`Certificate backed up to ${uploaded.folderName}.`, 'success');
        await refreshData();
      },
    });
  };

  const requestBackupCurriculum = () => {
    if (!token) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const extras = [
      policy.includeMarkdownSyllabus ? 'Markdown syllabus' : null,
      policy.includeSqlSchema ? 'PostgreSQL RLS SQL schema' : null,
    ].filter(Boolean);
    setConfirmState({
      title: 'Run Full Curriculum & Schema Backup?',
      description: `Upload JSON snapshot (${courses.length} courses, ${teachers.length} teachers, ${books.length} books, ${liveSessions.length} live sessions)${
        extras.length ? ` plus ${extras.join(' and ')}` : ''
      } into "Markaza Quraanaa Backups / Curriculum Documents".`,
      confirmLabel: 'Start Backup',
      onConfirm: async () => {
        const { jsonContent, markdownContent } = buildCurriculumBackupBundle({
          brandName,
          courses,
          teachers,
          books,
          liveSessions,
          announcements,
        });
        let count = 1;
        await uploadBackupToGoogleDrive(token, {
          fileName: `Curriculum-Backup-${stamp}.json`,
          mimeType: 'application/json',
          blob: new Blob([jsonContent], { type: 'application/json' }),
          category: 'Curriculum Documents',
        });
        if (policy.includeMarkdownSyllabus) {
          await uploadBackupToGoogleDrive(token, {
            fileName: `Curriculum-Overview-${stamp}.md`,
            mimeType: 'text/markdown',
            blob: new Blob([markdownContent], { type: 'text/markdown' }),
            category: 'Curriculum Documents',
          });
          count += 1;
        }
        if (policy.includeSqlSchema) {
          await uploadBackupToGoogleDrive(token, {
            fileName: `MultiTenant-Schema-Backup-${stamp}.sql`,
            mimeType: 'text/plain',
            blob: new Blob([MULTI_TENANT_POSTGRES_SCHEMA_SQL], { type: 'text/plain' }),
            category: 'Curriculum Documents',
          });
          count += 1;
        }
        const nowIso = new Date().toISOString();
        updatePolicy({
          lastBackupAt: nowIso,
          lastBackupSummary: `Backed up ${count} curriculum document(s)`,
        });
        showMsg(`Backed up ${count} curriculum document(s) to Google Drive.`, 'success');
        await refreshData();
      },
    });
  };

  const requestDeleteBackup = (file: DriveBackupFile) => {
    if (!token) return;
    setConfirmState({
      title: 'Delete Drive Backup File?',
      description: `Permanently delete "${file.name}" from Google Drive? This cannot be undone.`,
      confirmLabel: 'Delete File',
      destructive: true,
      onConfirm: async () => {
        await deleteDriveBackupFile(token, file.id);
        showMsg('Backup file deleted from Google Drive.', 'success');
        await refreshData();
      },
    });
  };

  if (!token) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 max-w-xl mx-auto">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0B2545] text-[#E5C97B] flex items-center justify-center">
          <Calendar className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-[#0B2545]">
          Connect Google Calendar &amp; Google Drive
        </h3>
        <p className="text-sm text-slate-600">
          Sign in with Google to enable one-click scheduling and two-way sync of live Quranic study circles and admission interviews, and to run automated Google Drive backups for student diplomas and curriculum documents.
        </p>
        <button
          type="button"
          disabled={connecting}
          onClick={handleConnect}
          className="inline-flex items-center gap-3 px-5 py-2.5 bg-white border border-slate-300 rounded-lg shadow-xs hover:bg-slate-50 text-sm font-semibold text-slate-800 cursor-pointer"
        >
          {connecting ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
          ) : (
            <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
          )}
          <span>Sign in with Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notice && (
        <InlineNotice
          tone={notice.tone}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg cursor-pointer ${
              tab === 'calendar' ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Calendar Two-Way Sync
          </button>
          <button
            type="button"
            onClick={() => setTab('drive')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg cursor-pointer ${
              tab === 'drive' ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            <FolderArchive className="w-4 h-4" />
            Automated Drive Backups
          </button>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge label={roleLabel === 'teacher' ? 'Teacher Mode' : 'Admin Mode'} tone="gold" />
          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded-lg cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {tab === 'calendar' ? (
        <div className="space-y-5">
          {/* Two-Way Live Session Sync Banner */}
          {roleLabel === 'admin' && (
            <div className="bg-[#0B2545] text-white rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-[#C8A44D]/40">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-[#E5C97B]">
                  <ArrowLeftRight className="w-4 h-4" />
                  Two-Way Sync: CMS Live Sessions ↔ Google Calendar
                </div>
                <p className="text-xs text-slate-200">
                  {syncedSessionsCount} linked · {unsyncedSessionsCount} unsynced upcoming session(s). Pushes new halaqahs with Meet links, pulls Calendar edits into Firestore, and imports tagged <code className="bg-white/10 px-1 rounded">[Quran Circle]</code> events.
                </p>
                {lastSync && (
                  <p className="text-[11px] text-emerald-300 flex items-center gap-1 pt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Last sync: {lastSync.pushed} pushed · {lastSync.updatedRemote} updated remote · {lastSync.pulledLocal} pulled · {lastSync.importedLocal} imported
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={requestTwoWaySync}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#C8A44D] text-[#071A33] rounded-lg hover:bg-[#E5C97B] cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Sync All Live Sessions
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Scheduler Form */}
            <form
              onSubmit={requestCreateEvent}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <h4 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-[#C8A44D]" />
                One-Click Scheduler
              </h4>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEventType('study_circle')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                    eventType === 'study_circle'
                      ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  Quran Study Circle
                </button>
                <button
                  type="button"
                  onClick={() => setEventType('admission_interview')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                    eventType === 'admission_interview'
                      ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  Admission Interview
                </button>
              </div>

              {eventType === 'admission_interview' && admissions.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Quick-fill from applicant ({pendingAdmissions.length} pending)
                  </label>
                  <select
                    value={selectedAdmissionId}
                    onChange={(e) => handleSelectApplicantForInterview(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-[#F2F5F9]"
                  >
                    <option value="">Choose applicant...</option>
                    {admissions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName} — {a.applicationNumber} ({a.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <input
                type="text"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={
                  eventType === 'study_circle'
                    ? 'e.g., Fajr Juz Amma Halaqah'
                    : 'e.g., Applicant Interview — Abdullah M.'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  required
                  value={startIso}
                  onChange={(e) => setStartIso(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={90}>90 minutes</option>
                </select>
                <select
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {INTERNATIONAL_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      Timezone: {tz}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={attendeeEmail}
                onChange={(e) => setAttendeeEmail(e.target.value)}
                placeholder="Attendee emails (comma-separated, optional)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes, Surah range, or interview checklist..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B2545] cursor-pointer">
                <input
                  type="checkbox"
                  checked={addMeet}
                  onChange={(e) => setAddMeet(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Automatically generate Google Meet video link
              </label>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] cursor-pointer"
              >
                Schedule &amp; Sync to Google Calendar
              </button>
            </form>

            {/* Upcoming Events */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-bold text-[#0B2545]">Upcoming Calendar Events</h4>
                <StatusBadge label={`${events.length} synced`} tone="navy" />
              </div>
              {loading ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Loading Google Calendar...
                </div>
              ) : events.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 bg-[#F2F5F9] rounded-xl">
                  No upcoming events found in your primary calendar.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                  {events.map((ev) => {
                    const isLinked = Boolean(ev.extendedProperties?.private?.mqSourceId);
                    return (
                      <div key={ev.id} className="p-3.5 border border-slate-200 rounded-xl space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0B2545] break-words">{ev.summary}</p>
                            <p className="text-xs text-slate-500">
                              {ev.start?.dateTime
                                ? new Date(ev.start.dateTime).toLocaleString()
                                : ev.start?.date || 'All Day'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingEvent({
                                  id: ev.id,
                                  summary: ev.summary || '',
                                  description: ev.description || '',
                                  startIso: toDatetimeLocal(ev.start?.dateTime) || startIso,
                                  durationMin: 45,
                                  timeZone: ev.start?.timeZone || timeZone,
                                })
                              }
                              className="p-1.5 text-[#0B2545] hover:bg-slate-100 rounded-md cursor-pointer"
                              aria-label="Edit event"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteEvent(ev)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                              aria-label="Delete event"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {isLinked && <StatusBadge label="CMS Linked" tone="emerald" dot />}
                          {ev.hangoutLink && (
                            <a
                              href={ev.hangoutLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-800 rounded-md"
                            >
                              <Video className="w-3 h-3" />
                              Join Meet
                            </a>
                          )}
                          {ev.htmlLink && (
                            <a
                              href={ev.htmlLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#F2F5F9] text-[#0B2545] rounded-md"
                            >
                              Open <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Backup Policy Card */}
          <div className="bg-[#F2F5F9] border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
                <ShieldCheck className="w-4 h-4 text-[#C8A44D]" />
                Automated Drive Backup Preferences
              </div>
              <p className="text-xs text-slate-600">
                Files are organized inside <code className="bg-white px-1 rounded border border-slate-200">Markaza Quraanaa Backups</code> with confirmation before every upload.
              </p>
              {policy.lastBackupAt && (
                <p className="text-[11px] text-emerald-700 font-medium">
                  Last backup: {new Date(policy.lastBackupAt).toLocaleString()} — {policy.lastBackupSummary}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-xs text-[#0B2545]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.promptBackupOnCertificate}
                  onChange={(e) => updatePolicy({ promptBackupOnCertificate: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Prompt on Diploma PDF export
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.promptBackupOnCurriculum}
                  onChange={(e) => updatePolicy({ promptBackupOnCurriculum: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Prompt on CMS curriculum edits
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.includeMarkdownSyllabus}
                  onChange={(e) => updatePolicy({ includeMarkdownSyllabus: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Include Markdown syllabus
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.includeSqlSchema}
                  onChange={(e) => updatePolicy({ includeSqlSchema: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Include PostgreSQL RLS SQL
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Drive Backup Actions */}
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#0B2545] font-bold">
                  <Award className="w-5 h-5 text-[#C8A44D]" />
                  <span>Backup Student Diploma Certificate (PDF)</span>
                </div>
                {approvedAdmissions.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => {
                      const picked = approvedAdmissions.find((a) => a.id === e.target.value);
                      if (picked) {
                        setCertStudentName(picked.fullName);
                        setCertCourseTitle(picked.programTitle);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-[#F2F5F9]"
                  >
                    <option value="">Pick approved student (optional)...</option>
                    {approvedAdmissions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName} — {a.programTitle}
                      </option>
                    ))}
                  </select>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={certStudentName}
                    onChange={(e) => setCertStudentName(e.target.value)}
                    placeholder="Student full name"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={certCourseTitle}
                    onChange={(e) => setCertCourseTitle(e.target.value)}
                    placeholder="Course title"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  onClick={requestBackupCertificate}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4 text-[#E5C97B]" />
                  Generate &amp; Backup Diploma PDF
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#0B2545] font-bold">
                  <FileCode2 className="w-5 h-5 text-[#C8A44D]" />
                  <span>Full Curriculum &amp; Schema Backup</span>
                </div>
                <p className="text-xs text-slate-600">
                  Archives <strong>{courses.length}</strong> courses, <strong>{teachers.length}</strong> teachers, <strong>{books.length}</strong> library books, <strong>{liveSessions.length}</strong> live sessions, and selected docs into Google Drive.
                </p>
                <button
                  type="button"
                  onClick={requestBackupCurriculum}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#071A33] bg-[#C8A44D] rounded-lg hover:bg-[#E5C97B] cursor-pointer"
                >
                  <FolderArchive className="w-4 h-4" />
                  Backup Curriculum Documents Now
                </button>
              </div>
            </div>

            {/* Drive Backups List */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-bold text-[#0B2545]">Recent Drive Backups</h4>
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg text-[11px] font-semibold">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'diploma', label: 'Diplomas' },
                      { id: 'curriculum', label: 'Curriculum' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBackupFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        backupFilter === f.id ? 'bg-[#0B2545] text-white' : 'text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              {loading ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Loading Drive backups...
                </div>
              ) : filteredBackups.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 bg-[#F2F5F9] rounded-xl">
                  No matching backup files found yet.
                </div>
              ) : (
                <ul className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {filteredBackups.map((f) => (
                    <li
                      key={f.id}
                      className="p-3 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0B2545] truncate">{f.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {f.modifiedTime ? new Date(f.modifiedTime).toLocaleString() : 'Uploaded'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {f.webViewLink && (
                          <a
                            href={f.webViewLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] rounded-md"
                          >
                            Open <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => requestDeleteBackup(f)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                          aria-label="Delete backup"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Existing Calendar Event Modal */}
      <ModalDialog
        open={Boolean(editingEvent)}
        title="Edit Google Calendar Event"
        maxWidth="max-w-lg"
        onClose={() => setEditingEvent(null)}
      >
        {editingEvent && (
          <form onSubmit={requestUpdateEvent} className="space-y-4">
            <input
              type="text"
              required
              value={editingEvent.summary}
              onChange={(e) => setEditingEvent({ ...editingEvent, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="datetime-local"
                required
                value={editingEvent.startIso}
                onChange={(e) => setEditingEvent({ ...editingEvent, startIso: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={editingEvent.durationMin}
                onChange={(e) =>
                  setEditingEvent({ ...editingEvent, durationMin: Number(e.target.value) })
                }
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={editingEvent.description}
              onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-lg cursor-pointer"
              >
                Review &amp; Update Event
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        destructive={confirmState?.destructive}
        busy={busyConfirm}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setBusyConfirm(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Operation failed.';
            if (msg === 'AUTH_EXPIRED') {
              setToken(null);
              showMsg('Google session expired. Please reconnect and try again.', 'error');
            } else {
              showMsg(msg, 'error');
            }
          } finally {
            setBusyConfirm(false);
          }
        }}
      />
    </div>
  );
};
