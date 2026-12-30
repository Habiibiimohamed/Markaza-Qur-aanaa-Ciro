import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  CalendarClock,
  Disc3,
  Edit3,
  ExternalLink,
  FolderPlus,
  PlayCircle,
  Plus,
  Radio,
  Trash2,
  Video,
} from 'lucide-react';
import {
  AdminBookMeta,
  LibraryCategory,
  LiveSessionItem,
  LiveSessionStatus,
  ManagedCourseItem,
  RecordingItem,
  RecordingTopic,
  VideoItem,
} from '../../types';
import {
  deleteAdminBook,
  deleteLiveSession,
  deleteRecordingItem,
  deleteVideoItem,
  saveAdminBook,
  saveLiveSession,
  saveRecordingItem,
  saveRecordingTopic,
  saveVideoItem,
} from '../../lib/adminConsoleService';
import { sanitizeExternalUrl } from '../../lib/crypto';
import { connectGoogleWorkspace, getWorkspaceAccessToken } from '../../lib/firebase';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  syncLiveSessionsTwoWay,
  updateGoogleCalendarEvent,
} from '../../lib/googleCalendarAndDrive';
import { INTERNATIONAL_TIMEZONES } from '../../data/multiTenantData';
import { saveStore, STORE_KEYS } from '../../data/orgStore';
import {
  ConfirmModal,
  EmptyState,
  KpiCard,
  ModalDialog,
  SearchInput,
  SectionHeader,
  StatusBadge,
} from './AdminShared';

function getYouTubeEmbedId(url: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

// =========================
// 1. LIVE SESSIONS MODULE
// =========================
interface LiveSessionsModuleProps {
  sessions: LiveSessionItem[];
  courses: ManagedCourseItem[];
  brandName?: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const EMPTY_SESSION: LiveSessionItem = {
  id: '',
  title: '',
  courseId: '',
  courseTitle: '',
  teacherName: '',
  scheduledAt: '',
  meetingUrl: '',
  status: 'scheduled',
  description: '',
};

export const LiveSessionsModule: React.FC<LiveSessionsModuleProps> = ({
  sessions,
  courses,
  brandName = "Al-Furqan / Markaza Qur'aanaa",
  onRefresh,
  onNotify,
}) => {
  const defaultTz = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa',
    []
  );
  const [tab, setTab] = useState<'all' | LiveSessionStatus>('all');
  const [editing, setEditing] = useState<LiveSessionItem | null>(null);
  const [deleting, setDeleting] = useState<LiveSessionItem | null>(null);
  const [syncWithCalendar, setSyncWithCalendar] = useState(true);
  const [deleteCalendarToo, setDeleteCalendarToo] = useState(true);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const liveCount = sessions.filter((s) => s.status === 'live').length;
  const scheduledCount = sessions.filter((s) => s.status === 'scheduled').length;
  const completedCount = sessions.filter((s) => s.status === 'completed').length;
  const syncedCount = sessions.filter((s) => Boolean(s.calendarEventId)).length;

  const filtered = useMemo(
    () => (tab === 'all' ? sessions : sessions.filter((s) => s.status === tab)),
    [sessions, tab]
  );

  const ensureGoogleToken = async (): Promise<string> => {
    const existing = getWorkspaceAccessToken();
    if (existing) return existing;
    const res = await connectGoogleWorkspace();
    return res.accessToken;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) {
      onNotify('Session title is required.', 'error');
      return;
    }
    const course = courses.find((c) => c.id === editing.courseId);
    const payload: LiveSessionItem = {
      ...editing,
      courseTitle: course ? course.titleEn || course.titleOm : editing.courseTitle,
      timeZone: editing.timeZone || defaultTz,
    };

    const runSave = async (withCalendar: boolean) => {
      setSaving(true);
      try {
        let finalSession: LiveSessionItem = { ...payload };
        if (withCalendar && finalSession.scheduledAt) {
          const token = await ensureGoogleToken();
          if (finalSession.calendarEventId) {
            const updated = await updateGoogleCalendarEvent(token, finalSession.calendarEventId, {
              summary: `[Quran Circle] ${finalSession.title}`,
              description: finalSession.description || `${finalSession.courseTitle || 'Quran Study Circle'}`,
              startIso: finalSession.scheduledAt,
              timeZone: finalSession.timeZone || defaultTz,
            });
            finalSession = {
              ...finalSession,
              calendarEventId: updated.id,
              calendarHtmlLink: updated.htmlLink || finalSession.calendarHtmlLink || '',
              calendarSyncedAt: new Date().toISOString(),
            };
          } else {
            const created = await createGoogleCalendarEvent(token, {
              summary: `[Quran Circle] ${finalSession.title}`,
              description:
                finalSession.description ||
                `${finalSession.courseTitle || 'Quran Study Circle'} — ${finalSession.teacherName || brandName}`,
              startIso: finalSession.scheduledAt,
              durationMinutes: 60,
              timeZone: finalSession.timeZone || defaultTz,
              addGoogleMeet: !finalSession.meetingUrl,
              sourceId: finalSession.id || undefined,
              eventKind: 'study_circle',
              brandName,
            });
            finalSession = {
              ...finalSession,
              meetingUrl: finalSession.meetingUrl || created.hangoutLink || '',
              calendarEventId: created.id,
              calendarHtmlLink: created.htmlLink || '',
              calendarSyncedAt: new Date().toISOString(),
            };
          }
        }
        await saveLiveSession(finalSession);
        saveStore(
          STORE_KEYS.liveSessionsMirror,
          finalSession.id
            ? sessions.map((s) => (s.id === finalSession.id ? finalSession : s))
            : [{ ...finalSession, id: `ls-${Date.now()}` }, ...sessions]
        );
        onNotify(
          withCalendar && finalSession.scheduledAt
            ? 'Live session saved and synced with Google Calendar.'
            : editing.id
            ? 'Live session updated.'
            : 'Live session scheduled.',
          'success'
        );
        setEditing(null);
        await onRefresh();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save session.';
        onNotify(
          msg === 'AUTH_EXPIRED' ? 'Google session expired. Please try again to reconnect.' : msg,
          'error'
        );
      } finally {
        setSaving(false);
      }
    };

    if (syncWithCalendar && payload.scheduledAt) {
      setConfirmAction({
        title: payload.calendarEventId
          ? 'Update Session & Google Calendar Event?'
          : 'Schedule Session on Google Calendar?',
        description: `Save "${payload.title}" and ${
          payload.calendarEventId ? 'update the linked event' : 'create a new Google Calendar event with a Meet link'
        } for ${payload.scheduledAt.replace('T', ' ')} (${payload.timeZone || defaultTz})?`,
        confirmLabel: 'Save & Sync',
        onConfirm: () => runSave(true),
      });
      return;
    }

    await runSave(false);
  };

  const requestQuickCalendarPush = (s: LiveSessionItem) => {
    if (!s.scheduledAt) {
      onNotify('Add a scheduled date & time before syncing to Google Calendar.', 'error');
      return;
    }
    setConfirmAction({
      title: 'Sync Session to Google Calendar?',
      description: `Create a Google Calendar event for "${s.title}" at ${s.scheduledAt.replace('T', ' ')} (${s.timeZone || defaultTz}) and generate a Google Meet link if missing?`,
      confirmLabel: 'Sync to Calendar',
      onConfirm: async () => {
        setSaving(true);
        try {
          const token = await ensureGoogleToken();
          const created = await createGoogleCalendarEvent(token, {
            summary: `[Quran Circle] ${s.title}`,
            description: s.description || `${s.courseTitle || 'Quran Study Circle'} — ${s.teacherName || brandName}`,
            startIso: s.scheduledAt,
            durationMinutes: 60,
            timeZone: s.timeZone || defaultTz,
            addGoogleMeet: !s.meetingUrl,
            sourceId: s.id,
            eventKind: 'study_circle',
            brandName,
          });
          await saveLiveSession({
            ...s,
            meetingUrl: s.meetingUrl || created.hangoutLink || '',
            calendarEventId: created.id,
            calendarHtmlLink: created.htmlLink || '',
            calendarSyncedAt: new Date().toISOString(),
            timeZone: s.timeZone || defaultTz,
          });
          onNotify('Session synced to Google Calendar.', 'success');
          await onRefresh();
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Calendar sync failed.', 'error');
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const requestTwoWaySync = () => {
    setConfirmAction({
      title: 'Two-Way Google Calendar Sync?',
      description: `Sync all ${sessions.length} live sessions with your primary Google Calendar (pushes unsynced sessions with Google Meet links, pulls newer Calendar edits into Firestore, and imports tagged [Quran Circle] events).`,
      confirmLabel: 'Run Two-Way Sync',
      onConfirm: async () => {
        setSaving(true);
        try {
          const token = await ensureGoogleToken();
          const result = await syncLiveSessionsTwoWay(token, sessions, {
            brandName,
            defaultTimeZone: defaultTz,
            onSaveSession: saveLiveSession,
            importTaggedEvents: true,
          });
          onNotify(
            `Calendar sync done: ${result.pushed} pushed, ${result.updatedRemote} updated, ${result.pulledLocal} pulled, ${result.importedLocal} imported.`,
            'success'
          );
          await onRefresh();
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Two-way sync failed.', 'error');
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      if (deleteCalendarToo && deleting.calendarEventId) {
        try {
          const token = await ensureGoogleToken();
          await deleteGoogleCalendarEvent(token, deleting.calendarEventId);
        } catch {
          // continue deleting Firestore record even if remote event was already removed
        }
      }
      await deleteLiveSession(deleting.id);
      saveStore(
        STORE_KEYS.liveSessionsMirror,
        sessions.filter((s) => s.id !== deleting.id)
      );
      onNotify('Live session deleted.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete session.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Live Sessions"
        subtitle={`Schedule live Quran halaqah classes and run two-way Google Calendar sync (${syncedCount}/${sessions.length} linked).`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={requestTwoWaySync}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-[#071A33] bg-[#C8A44D] rounded-lg hover:bg-[#E5C97B]"
            >
              <ArrowLeftRight className="w-4 h-4" />
              Two-Way Calendar Sync
            </button>
            <button
              type="button"
              onClick={() => {
                setSyncWithCalendar(true);
                setEditing({ ...EMPTY_SESSION, timeZone: defaultTz });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
            >
              <Plus className="w-4 h-4 text-[#E5C97B]" />
              Schedule Session
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Sessions" value={sessions.length} icon={<Radio className="w-5 h-5" />} accent="navy" />
        <KpiCard label="Live Now" value={liveCount} icon={<Radio className="w-5 h-5" />} accent="rose" />
        <KpiCard label="Scheduled" value={scheduledCount} icon={<CalendarClock className="w-5 h-5" />} accent="gold" />
        <KpiCard label="Completed" value={completedCount} icon={<PlayCircle className="w-5 h-5" />} accent="emerald" />
      </div>

      <div className="inline-flex p-1 bg-slate-200/70 rounded-lg gap-1">
        {(
          [
            { id: 'all', label: `All (${sessions.length})` },
            { id: 'live', label: `Live Now (${liveCount})` },
            { id: 'scheduled', label: `Upcoming (${scheduledCount})` },
            { id: 'completed', label: `Completed (${completedCount})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              tab === t.id ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Radio className="w-6 h-6" />}
          title="No live sessions in this view"
          description="Schedule a live recitation or tafsir session to share the meeting link."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((s) => {
            const safeUrl = sanitizeExternalUrl(s.meetingUrl);
            return (
              <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#0B2545]">{s.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.courseTitle || 'General'} · {s.teacherName || 'TBA'}
                    </p>
                  </div>
                  <StatusBadge
                    label={s.status}
                    tone={s.status === 'live' ? 'rose' : s.status === 'completed' ? 'emerald' : 'gold'}
                    dot
                  />
                </div>
                <p className="text-xs text-slate-600">{s.description || 'No session notes added.'}</p>
                <div className="text-xs font-medium text-[#0B2545] bg-[#F2F5F9] px-3 py-2 rounded-lg">
                  <CalendarClock className="w-3.5 h-3.5 inline mr-1.5" />
                  {s.scheduledAt ? s.scheduledAt.replace('T', ' ') : 'Schedule TBA'}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    {safeUrl && safeUrl !== '#' ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2545] hover:text-[#C8A44D]"
                      >
                        Join Link <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">No meeting URL</span>
                    )}
                    {s.calendarEventId ? (
                      <a
                        href={s.calendarHtmlLink || 'https://calendar.google.com'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-800 rounded-md"
                      >
                        <Calendar className="w-3 h-3" />
                        Calendar Synced
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => requestQuickCalendarPush(s)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#C8A44D]/20 text-[#071A33] rounded-md hover:bg-[#C8A44D]/35"
                      >
                        <Calendar className="w-3 h-3" />
                        Push to Calendar
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSyncWithCalendar(Boolean(s.calendarEventId));
                        setEditing({ ...s, timeZone: s.timeZone || defaultTz });
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md hover:bg-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteCalendarToo(Boolean(s.calendarEventId));
                        setDeleting(s);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Live Session' : 'Schedule Live Session'}
        maxWidth="max-w-lg"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Session Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
                <select
                  value={editing.courseId}
                  onChange={(e) => setEditing({ ...editing, courseId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">General</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleEn || c.titleOm}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as LiveSessionStatus })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live Now</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher Name</label>
                <input
                  type="text"
                  value={editing.teacherName}
                  onChange={(e) => setEditing({ ...editing, teacherName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={editing.scheduledAt}
                  onChange={(e) => setEditing({ ...editing, scheduledAt: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meeting URL (Zoom/Meet)</label>
              <input
                type="url"
                value={editing.meetingUrl}
                onChange={(e) => setEditing({ ...editing, meetingUrl: e.target.value })}
                placeholder="https://meet.google.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#F2F5F9] rounded-lg border border-slate-200">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B2545] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncWithCalendar}
                  onChange={(e) => setSyncWithCalendar(e.target.checked)}
                  className="rounded border-slate-300"
                />
                {editing.calendarEventId
                  ? 'Sync updates to Google Calendar'
                  : 'Create Google Calendar & Meet link'}
              </label>
              <select
                value={editing.timeZone || defaultTz}
                onChange={(e) => setEditing({ ...editing, timeZone: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {INTERNATIONAL_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                {saving ? 'Saving...' : 'Save Session'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Live Session?"
        description={`Remove "${deleting?.title || ''}"?${
          deleting?.calendarEventId && deleteCalendarToo
            ? ' The linked Google Calendar event will also be deleted.'
            : ''
        }`}
        confirmLabel="Delete"
        destructive
        busy={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
      <ConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        busy={saving}
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          const fn = confirmAction.onConfirm;
          setConfirmAction(null);
          await fn();
        }}
      />
    </div>
  );
};

// =========================
// 2. VIDEOS MODULE
// =========================
interface VideosModuleProps {
  videos: VideoItem[];
  courses: ManagedCourseItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const VideosModule: React.FC<VideosModuleProps> = ({
  videos,
  courses,
  onRefresh,
  onNotify,
}) => {
  const [editing, setEditing] = useState<VideoItem | null>(null);
  const [deleting, setDeleting] = useState<VideoItem | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const course = courses.find((c) => c.id === editing.courseId);
    setSaving(true);
    try {
      await saveVideoItem({
        ...editing,
        courseTitle: course ? course.titleEn || course.titleOm : editing.courseTitle,
        publishedDate: editing.publishedDate || new Date().toISOString().slice(0, 10),
      });
      onNotify(editing.id ? 'Video updated.' : 'Video published.', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save video.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await deleteVideoItem(deleting.id);
      onNotify('Video deleted.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete video.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Videos"
        subtitle="Manage YouTube and educational video lessons."
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                id: '',
                title: '',
                category: 'Tajweed',
                courseId: '',
                courseTitle: '',
                videoUrl: '',
                publishedDate: new Date().toISOString().slice(0, 10),
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
          >
            <Plus className="w-4 h-4 text-[#E5C97B]" />
            Add Video
          </button>
        }
      />

      {videos.length === 0 ? (
        <EmptyState
          icon={<Video className="w-6 h-6" />}
          title="No videos yet"
          description="Add YouTube lesson links to build your video library."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {videos.map((v) => {
            const ytId = getYouTubeEmbedId(v.videoUrl);
            const safeUrl = sanitizeExternalUrl(v.videoUrl);
            return (
              <div key={v.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-video bg-[#071A33] flex items-center justify-center relative">
                  {ytId ? (
                    <iframe
                      title={v.title}
                      src={`https://www.youtube.com/embed/${ytId}`}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  ) : (
                    <Video className="w-10 h-10 text-[#C8A44D]/60" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <StatusBadge label={v.category || 'Lesson'} tone="gold" />
                      <span className="text-[11px] text-slate-400">{v.publishedDate}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0B2545]">{v.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{v.courseTitle || 'General Library'}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {safeUrl && safeUrl !== '#' ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1 hover:text-[#C8A44D]"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">No link</span>
                    )}
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...v })}
                        className="px-2.5 py-1 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(v)}
                        className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Video' : 'Add New Video'}
        maxWidth="max-w-lg"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Video Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <input
                  type="text"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
                <select
                  value={editing.courseId}
                  onChange={(e) => setEditing({ ...editing, courseId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">General</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleEn || c.titleOm}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube / Video URL *</label>
              <input
                type="url"
                required
                value={editing.videoUrl}
                onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                {saving ? 'Saving...' : 'Save Video'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Video?"
        description={`Remove "${deleting?.title}" permanently?`}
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
// 3. BOOKS MODULE (LIBRARY)
// =========================
interface BooksModuleProps {
  books: AdminBookMeta[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const EMPTY_BOOK: AdminBookMeta = {
  id: '',
  titleOm: '',
  titleEn: '',
  author: '',
  category: 'quran',
  gradeLevel: 'All Levels',
  fileFormat: 'PDF',
  fileSizeLabel: '',
  downloadUrl: '',
  coverUrl: '',
  published: true,
  dateAdded: new Date().toISOString().slice(0, 10),
  descriptionOm: '',
  descriptionEn: '',
};

export const BooksModule: React.FC<BooksModuleProps> = ({
  books,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdminBookMeta | null>(null);
  const [deleting, setDeleting] = useState<AdminBookMeta | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.titleEn.toLowerCase().includes(q) ||
        b.titleOm.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [books, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || (!editing.titleEn.trim() && !editing.titleOm.trim())) {
      onNotify('Book title is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveAdminBook(editing);
      onNotify(editing.id ? 'Book updated.' : 'Book added to library.', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save book.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await deleteAdminBook(deleting.id);
      onNotify('Book removed from library.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete book.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Books"
        subtitle="Manage downloadable PDFs and Islamic library resources."
        actions={
          <button
            type="button"
            onClick={() => setEditing({ ...EMPTY_BOOK, dateAdded: new Date().toISOString().slice(0, 10) })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
          >
            <Plus className="w-4 h-4 text-[#E5C97B]" />
            Add Book
          </button>
        }
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search books by title, author, or category..."
        className="max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No books found"
          description="Add PDF resources or Google Drive links to populate the Library."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Book Title</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date Added</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F2F5F9]/70">
                    <td className="px-4 py-3 font-semibold text-[#0B2545]">
                      {b.titleEn || b.titleOm}
                      <p className="text-xs font-normal text-slate-500">{b.titleOm}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{b.author || '—'}</td>
                    <td className="px-4 py-3 capitalize text-slate-600">{b.category.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-slate-600">{b.gradeLevel || 'All Levels'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={b.published ? 'Published' : 'Draft'}
                        tone={b.published ? 'emerald' : 'amber'}
                        dot
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{b.dateAdded}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...b })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md mr-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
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
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Book' : 'Add Book to Library'}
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Afaan Oromoo) *</label>
                <input
                  type="text"
                  required
                  value={editing.titleOm}
                  onChange={(e) => setEditing({ ...editing, titleOm: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Author</label>
                <input
                  type="text"
                  value={editing.author}
                  onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as LibraryCategory })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="quran">Quran</option>
                  <option value="tafsir">Tafsir</option>
                  <option value="hadith">Hadith</option>
                  <option value="fiqh">Fiqh</option>
                  <option value="arabic">Arabic</option>
                  <option value="educational_pdfs">Educational PDFs</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Grade / Level</label>
                <input
                  type="text"
                  value={editing.gradeLevel}
                  onChange={(e) => setEditing({ ...editing, gradeLevel: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">File Format / Size</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editing.fileFormat}
                    onChange={(e) => setEditing({ ...editing, fileFormat: e.target.value })}
                    placeholder="PDF"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={editing.fileSizeLabel}
                    onChange={(e) => setEditing({ ...editing, fileSizeLabel: e.target.value })}
                    placeholder="4.2 MB"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PDF Download URL</label>
                <input
                  type="url"
                  value={editing.downloadUrl === '#' ? '' : editing.downloadUrl}
                  onChange={(e) => setEditing({ ...editing, downloadUrl: e.target.value })}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cover Image URL</label>
                <input
                  type="url"
                  value={editing.coverUrl}
                  onChange={(e) => setEditing({ ...editing, coverUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                className="rounded border-slate-300"
              />
              Published in public Library
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                {saving ? 'Saving...' : 'Save Book'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Book?"
        description={`Remove "${deleting?.titleEn || deleting?.titleOm}" from the Library?`}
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
// 4. RECORDINGS MODULE
// =========================
interface RecordingsModuleProps {
  courses: ManagedCourseItem[];
  topics: RecordingTopic[];
  recordings: RecordingItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const RecordingsModule: React.FC<RecordingsModuleProps> = ({
  courses,
  topics,
  recordings,
  onRefresh,
  onNotify,
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [newTopicName, setNewTopicName] = useState('');
  const [form, setForm] = useState({
    title: '',
    topicId: '',
    youtubeUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<RecordingItem | null>(null);

  const visibleTopics = useMemo(
    () =>
      selectedCourseId
        ? topics.filter((t) => t.courseId === selectedCourseId)
        : topics,
    [topics, selectedCourseId]
  );

  const visibleRecordings = useMemo(
    () =>
      selectedCourseId
        ? recordings.filter((r) => r.courseId === selectedCourseId)
        : recordings,
    [recordings, selectedCourseId]
  );

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    setSaving(true);
    try {
      await saveRecordingTopic({
        id: '',
        name: newTopicName.trim(),
        courseId: selectedCourseId || courses[0]?.id || '',
      });
      setNewTopicName('');
      onNotify('Topic created.', 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create topic.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.youtubeUrl.trim()) {
      onNotify('Title and YouTube URL are required.', 'error');
      return;
    }
    const course = courses.find((c) => c.id === selectedCourseId);
    const topic = topics.find((t) => t.id === form.topicId);
    setSaving(true);
    try {
      await saveRecordingItem({
        id: '',
        title: form.title.trim(),
        courseId: selectedCourseId || '',
        courseTitle: course ? course.titleEn || course.titleOm : 'General',
        topicId: form.topicId,
        topicName: topic?.name || 'General',
        youtubeUrl: form.youtubeUrl.trim(),
        publishedDate: new Date().toISOString().slice(0, 10),
      });
      setForm({ title: '', topicId: '', youtubeUrl: '' });
      onNotify('Recording released.', 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to release recording.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await deleteRecordingItem(deleting.id);
      onNotify('Recording deleted.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete recording.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Recordings"
        subtitle="Organize lecture recordings by course and topic."
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar: Courses & Topics */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Connected Courses
            </h3>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedCourseId('')}
                className={`w-full text-left px-3 py-2 text-sm rounded-lg font-medium ${
                  selectedCourseId === ''
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-700 hover:bg-[#F2F5F9]'
                }`}
              >
                All Courses ({recordings.length})
              </button>
              {courses.map((c) => {
                const count = recordings.filter((r) => r.courseId === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCourseId(c.id)}
                    className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center justify-between gap-2 ${
                      selectedCourseId === c.id
                        ? 'bg-[#0B2545] text-white font-semibold'
                        : 'text-slate-700 hover:bg-[#F2F5F9]'
                    }`}
                  >
                    <span className="truncate">{c.titleEn || c.titleOm}</span>
                    <span className="text-xs opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Topics ({visibleTopics.length})
            </h3>
            <ul className="space-y-1.5 mb-3 text-sm">
              {visibleTopics.map((t) => (
                <li key={t.id} className="px-2.5 py-1.5 bg-[#F2F5F9] rounded-md text-[#0B2545] font-medium">
                  {t.name}
                </li>
              ))}
              {visibleTopics.length === 0 && (
                <li className="text-xs text-slate-400">No topics yet.</li>
              )}
            </ul>
            <form onSubmit={handleAddTopic} className="flex gap-1.5">
              <input
                type="text"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                placeholder="New topic..."
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-2.5 py-1.5 bg-[#0B2545] text-white rounded-lg text-xs"
                aria-label="Add topic"
              >
                <FolderPlus className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Main Panel: Release Form + List */}
        <div className="lg:col-span-3 space-y-5">
          <form onSubmit={handleRelease} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
              <Disc3 className="w-4 h-4 text-[#C8A44D]" />
              Release New Recording
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Recording title *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={form.topicId}
                onChange={(e) => setForm({ ...form, topicId: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Select topic...</option>
                {visibleTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <input
                type="url"
                required
                value={form.youtubeUrl}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                placeholder="YouTube URL *"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
              >
                {saving ? 'Publishing...' : 'Release Recording'}
              </button>
            </div>
          </form>

          {visibleRecordings.length === 0 ? (
            <EmptyState
              icon={<Disc3 className="w-6 h-6" />}
              title="No recordings released yet"
              description="Use the form above to publish a recorded lesson linked to a course and topic."
            />
          ) : (
            <div className="space-y-3">
              {visibleRecordings.map((r) => {
                const safeUrl = sanitizeExternalUrl(r.youtubeUrl);
                return (
                  <div
                    key={r.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <StatusBadge label={r.courseTitle || 'General'} tone="navy" />
                        <StatusBadge label={r.topicName || 'General'} tone="gold" />
                        <span className="text-xs text-slate-400">{r.publishedDate}</span>
                      </div>
                      <h4 className="text-sm font-bold text-[#0B2545]">{r.title}</h4>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {safeUrl && safeUrl !== '#' && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] rounded-lg hover:bg-slate-200"
                        >
                          Watch <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleting(r)}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg hover:bg-rose-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Recording?"
        description={`Remove "${deleting?.title}"?`}
        confirmLabel="Delete"
        destructive
        busy={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
