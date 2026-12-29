import type {
  AdminBookMeta,
  AnnouncementItem,
  LiveSessionItem,
  ManagedCourseItem,
  TeacherItem,
} from '../types';

export interface CalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  hangoutLink?: string;
  updated?: string;
  status?: string;
  start: { dateTime?: string; date?: string; timeZone?: string };
  end: { dateTime?: string; date?: string; timeZone?: string };
  attendees?: { email: string; responseStatus?: string }[];
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

export interface CreateCalendarEventInput {
  summary: string;
  description: string;
  location?: string;
  startIso: string; // e.g. "2026-12-30T14:00"
  durationMinutes: number;
  timeZone: string;
  attendeeEmails?: string[];
  addGoogleMeet?: boolean;
  sourceId?: string;
  eventKind?: 'study_circle' | 'admission_interview';
  brandName?: string;
}

export interface UpdateCalendarEventInput {
  summary?: string;
  description?: string;
  location?: string;
  startIso?: string;
  durationMinutes?: number;
  timeZone?: string;
  attendeeEmails?: string[];
}

export interface TwoWaySyncSummary {
  pushed: number;
  updatedRemote: number;
  pulledLocal: number;
  importedLocal: number;
  unchanged: number;
  errors: string[];
}

export interface DriveBackupResult {
  fileId: string;
  name: string;
  folderName: string;
  webViewLink: string;
  backedUpAt: string;
}

export interface DriveBackupFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  description?: string;
}

export interface DriveBackupPolicy {
  promptBackupOnCertificate: boolean;
  promptBackupOnCurriculum: boolean;
  includeSqlSchema: boolean;
  includeMarkdownSyllabus: boolean;
  lastBackupAt?: string;
  lastBackupSummary?: string;
}

const BACKUP_POLICY_KEY = 'mq_drive_backup_policy_v1';

export const DEFAULT_BACKUP_POLICY: DriveBackupPolicy = {
  promptBackupOnCertificate: true,
  promptBackupOnCurriculum: true,
  includeSqlSchema: true,
  includeMarkdownSyllabus: true,
};

export function loadDriveBackupPolicy(): DriveBackupPolicy {
  try {
    const raw = window.localStorage.getItem(BACKUP_POLICY_KEY);
    if (!raw) return { ...DEFAULT_BACKUP_POLICY };
    const parsed = JSON.parse(raw) as Partial<DriveBackupPolicy>;
    return { ...DEFAULT_BACKUP_POLICY, ...parsed };
  } catch {
    return { ...DEFAULT_BACKUP_POLICY };
  }
}

export function saveDriveBackupPolicy(policy: DriveBackupPolicy): void {
  try {
    window.localStorage.setItem(BACKUP_POLICY_KEY, JSON.stringify(policy));
  } catch {
    // ignore storage quota errors
  }
}

function handleApiStatus(res: Response, label: string): void {
  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!res.ok) {
    throw new Error(`${label} failed (HTTP ${res.status}).`);
  }
}

function toLocalDatetimeInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/**
 * Lists upcoming events from the user's primary Google Calendar (including extendedProperties).
 */
export async function listUpcomingCalendarEvents(
  accessToken: string,
  maxResults = 25
): Promise<CalendarEventItem[]> {
  const timeMin = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin,
    maxResults: String(maxResults),
  });
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleApiStatus(res, 'Calendar list');
  const data = (await res.json()) as { items?: CalendarEventItem[] };
  return (data.items || []).filter((item) => item.status !== 'cancelled');
}

/**
 * Schedules a live Quranic study circle or admission interview directly on Google Calendar.
 */
export async function createGoogleCalendarEvent(
  accessToken: string,
  input: CreateCalendarEventInput
): Promise<CalendarEventItem> {
  const startDate = new Date(input.startIso);
  if (Number.isNaN(startDate.getTime())) {
    throw new Error('Please provide a valid start date and time.');
  }
  const endDate = new Date(startDate.getTime() + Math.max(15, input.durationMinutes) * 60_000);

  const attendees = (input.attendeeEmails || [])
    .map((e) => e.trim())
    .filter((e) => e.includes('@'))
    .map((email) => ({ email }));

  const body: Record<string, unknown> = {
    summary: input.summary.trim(),
    description: input.description.trim(),
    location: input.location?.trim() || undefined,
    start: {
      dateTime: startDate.toISOString(),
      timeZone: input.timeZone,
    },
    end: {
      dateTime: endDate.toISOString(),
      timeZone: input.timeZone,
    },
    attendees: attendees.length > 0 ? attendees : undefined,
    extendedProperties: {
      private: {
        mqKind: input.eventKind || 'study_circle',
        ...(input.sourceId ? { mqSourceId: input.sourceId } : {}),
        ...(input.brandName ? { mqBrand: input.brandName.slice(0, 80) } : {}),
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 15 },
        { method: 'email', minutes: 60 },
      ],
    },
  };

  if (input.addGoogleMeet) {
    body.conferenceData = {
      createRequest: {
        requestId: `mq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    };
  }

  const query = input.addGoogleMeet ? '?conferenceDataVersion=1&sendUpdates=none' : '';
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events${query}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );
  handleApiStatus(res, 'Calendar create');
  return (await res.json()) as CalendarEventItem;
}

/**
 * Updates an existing Google Calendar event (PATCH).
 */
export async function updateGoogleCalendarEvent(
  accessToken: string,
  eventId: string,
  patch: UpdateCalendarEventInput
): Promise<CalendarEventItem> {
  const body: Record<string, unknown> = {};
  if (typeof patch.summary === 'string') body.summary = patch.summary.trim();
  if (typeof patch.description === 'string') body.description = patch.description.trim();
  if (typeof patch.location === 'string') body.location = patch.location.trim();

  if (patch.startIso) {
    const startDate = new Date(patch.startIso);
    if (Number.isNaN(startDate.getTime())) {
      throw new Error('Please provide a valid start date and time.');
    }
    const duration = Math.max(15, patch.durationMinutes || 45);
    const endDate = new Date(startDate.getTime() + duration * 60_000);
    const tz = patch.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa';
    body.start = { dateTime: startDate.toISOString(), timeZone: tz };
    body.end = { dateTime: endDate.toISOString(), timeZone: tz };
  }

  if (patch.attendeeEmails) {
    body.attendees = patch.attendeeEmails
      .map((e) => e.trim())
      .filter((e) => e.includes('@'))
      .map((email) => ({ email }));
  }

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(
      eventId
    )}?sendUpdates=none`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );
  handleApiStatus(res, 'Calendar update');
  return (await res.json()) as CalendarEventItem;
}

/**
 * Deletes an event from the user's primary Google Calendar.
 */
export async function deleteGoogleCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleApiStatus(res, 'Calendar delete');
}

/**
 * Performs two-way sync between CMS Live Sessions and Google Calendar primary events:
 * 1) Pushes unsynced CMS sessions (with valid scheduledAt) to Google Calendar with Google Meet links.
 * 2) For linked events, pulls newer edits from Google Calendar into CMS OR pushes local title/time updates.
 * 3) Imports Google Calendar events tagged with "[Quran Circle]" that don't yet exist in CMS.
 */
export async function syncLiveSessionsTwoWay(
  accessToken: string,
  sessions: LiveSessionItem[],
  options: {
    brandName: string;
    defaultTimeZone: string;
    onSaveSession: (session: LiveSessionItem) => Promise<void>;
    importTaggedEvents?: boolean;
  }
): Promise<TwoWaySyncSummary> {
  const summary: TwoWaySyncSummary = {
    pushed: 0,
    updatedRemote: 0,
    pulledLocal: 0,
    importedLocal: 0,
    unchanged: 0,
    errors: [],
  };

  const remoteEvents = await listUpcomingCalendarEvents(accessToken, 50);
  const remoteById = new Map(remoteEvents.map((ev) => [ev.id, ev]));
  const remoteBySourceId = new Map<string, CalendarEventItem>();
  remoteEvents.forEach((ev) => {
    const sid = ev.extendedProperties?.private?.mqSourceId;
    if (sid) remoteBySourceId.set(sid, ev);
  });

  const matchedRemoteIds = new Set<string>();

  for (const session of sessions) {
    try {
      const matched =
        (session.calendarEventId && remoteById.get(session.calendarEventId)) ||
        remoteBySourceId.get(session.id);

      if (!matched) {
        // Only push sessions that have a scheduled date/time and are not completed
        if (!session.scheduledAt || session.status === 'completed') {
          summary.unchanged += 1;
          continue;
        }
        const created = await createGoogleCalendarEvent(accessToken, {
          summary: `[Quran Circle] ${session.title}`,
          description:
            session.description ||
            `${session.courseTitle || 'Quran Study Circle'} — ${session.teacherName || options.brandName}`,
          startIso: session.scheduledAt,
          durationMinutes: 60,
          timeZone: session.timeZone || options.defaultTimeZone,
          addGoogleMeet: !session.meetingUrl,
          sourceId: session.id,
          eventKind: 'study_circle',
          brandName: options.brandName,
        });
        await options.onSaveSession({
          ...session,
          meetingUrl: session.meetingUrl || created.hangoutLink || '',
          calendarEventId: created.id,
          calendarHtmlLink: created.htmlLink || '',
          calendarSyncedAt: new Date().toISOString(),
          timeZone: session.timeZone || options.defaultTimeZone,
        });
        matchedRemoteIds.add(created.id);
        summary.pushed += 1;
        continue;
      }

      matchedRemoteIds.add(matched.id);

      const remoteUpdatedMs = matched.updated ? new Date(matched.updated).getTime() : 0;
      const lastSyncedMs = session.calendarSyncedAt
        ? new Date(session.calendarSyncedAt).getTime()
        : 0;
      const remoteCleanTitle = (matched.summary || '')
        .replace(/^\[Quran Circle\]\s*/i, '')
        .trim();
      const remoteStartLocal = toLocalDatetimeInput(matched.start?.dateTime);
      const remoteMeetUrl = matched.hangoutLink || '';

      const remoteDiffers =
        (remoteCleanTitle && remoteCleanTitle !== session.title.trim()) ||
        (remoteStartLocal && remoteStartLocal !== session.scheduledAt) ||
        (remoteMeetUrl && !session.meetingUrl);

      if (remoteDiffers && remoteUpdatedMs > lastSyncedMs) {
        // Pull remote Google Calendar edits back into CMS
        await options.onSaveSession({
          ...session,
          title: remoteCleanTitle || session.title,
          scheduledAt: remoteStartLocal || session.scheduledAt,
          meetingUrl: session.meetingUrl || remoteMeetUrl,
          description: matched.description ?? session.description,
          calendarEventId: matched.id,
          calendarHtmlLink: matched.htmlLink || session.calendarHtmlLink || '',
          calendarSyncedAt: new Date().toISOString(),
        });
        summary.pulledLocal += 1;
      } else if (remoteDiffers && session.scheduledAt) {
        // Push local CMS edits to Google Calendar
        const updated = await updateGoogleCalendarEvent(accessToken, matched.id, {
          summary: `[Quran Circle] ${session.title}`,
          description: session.description || `${session.courseTitle || 'Quran Study Circle'}`,
          startIso: session.scheduledAt,
          timeZone: session.timeZone || options.defaultTimeZone,
        });
        await options.onSaveSession({
          ...session,
          calendarEventId: updated.id,
          calendarHtmlLink: updated.htmlLink || session.calendarHtmlLink || '',
          calendarSyncedAt: new Date().toISOString(),
        });
        summary.updatedRemote += 1;
      } else {
        summary.unchanged += 1;
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') throw err;
      summary.errors.push(
        `${session.title}: ${err instanceof Error ? err.message : 'sync failed'}`
      );
    }
  }

  // Import tagged Quran Circle events created directly inside Google Calendar
  if (options.importTaggedEvents !== false) {
    for (const ev of remoteEvents) {
      if (matchedRemoteIds.has(ev.id)) continue;
      const isTaggedCircle =
        ev.extendedProperties?.private?.mqKind === 'study_circle' ||
        /^\[Quran Circle\]/i.test(ev.summary || '');
      if (!isTaggedCircle) continue;

      try {
        const cleanTitle = (ev.summary || 'Study Circle')
          .replace(/^\[Quran Circle\]\s*/i, '')
          .trim();
        await options.onSaveSession({
          id: '',
          title: cleanTitle,
          courseId: '',
          courseTitle: 'Google Calendar Import',
          teacherName: '',
          scheduledAt: toLocalDatetimeInput(ev.start?.dateTime),
          meetingUrl: ev.hangoutLink || '',
          status: 'scheduled',
          description: ev.description || 'Imported from Google Calendar.',
          timeZone: ev.start?.timeZone || options.defaultTimeZone,
          calendarEventId: ev.id,
          calendarHtmlLink: ev.htmlLink || '',
          calendarSyncedAt: new Date().toISOString(),
        });
        summary.importedLocal += 1;
      } catch (err) {
        summary.errors.push(
          `Import "${ev.summary}": ${err instanceof Error ? err.message : 'failed'}`
        );
      }
    }
  }

  return summary;
}

/**
 * Finds or creates a Google Drive folder by name (optionally nested inside parentId).
 */
export async function findOrCreateDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<string> {
  const safeName = folderName.replace(/'/g, "\\'");
  let q = `mimeType = 'application/vnd.google-apps.folder' and name = '${safeName}' and trashed = false`;
  if (parentId) {
    q += ` and '${parentId}' in parents`;
  }
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=5`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  handleApiStatus(searchRes, 'Drive folder lookup');
  const found = (await searchRes.json()) as { files?: { id: string; name: string }[] };
  if (found.files && found.files.length > 0) {
    return found.files[0].id;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: parentId ? [parentId] : undefined,
    }),
  });
  handleApiStatus(createRes, 'Drive folder creation');
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

/**
 * Uploads any Blob (PDF certificate, JSON/SQL/Markdown curriculum backup)
 * into a structured subfolder inside "Markaza Quraanaa Backups" on Google Drive.
 */
export async function uploadBackupToGoogleDrive(
  accessToken: string,
  options: {
    fileName: string;
    mimeType: string;
    blob: Blob;
    category: 'Diploma Certificates' | 'Curriculum Documents';
    description?: string;
  }
): Promise<DriveBackupResult> {
  const rootId = await findOrCreateDriveFolder(accessToken, 'Markaza Quraanaa Backups');
  const subFolderId = await findOrCreateDriveFolder(accessToken, options.category, rootId);

  const metadata = {
    name: options.fileName,
    parents: [subFolderId],
    description:
      options.description || `Automated backup from Al-Furqan / Markaza CMS (${options.category}).`,
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', options.blob, options.fileName);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  handleApiStatus(res, 'Drive backup upload');
  const uploaded = (await res.json()) as { id: string; name: string; webViewLink?: string };
  return {
    fileId: uploaded.id,
    name: uploaded.name,
    folderName: `Markaza Quraanaa Backups / ${options.category}`,
    webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
    backedUpAt: new Date().toISOString(),
  };
}

/**
 * Builds structured JSON and Markdown syllabus curriculum backup documents.
 */
export function buildCurriculumBackupBundle(input: {
  brandName: string;
  courses: ManagedCourseItem[];
  teachers: TeacherItem[];
  books?: AdminBookMeta[];
  liveSessions?: LiveSessionItem[];
  announcements?: AnnouncementItem[];
}): { jsonContent: string; markdownContent: string } {
  const stamp = new Date().toISOString();
  const books = input.books || [];
  const liveSessions = input.liveSessions || [];
  const announcements = input.announcements || [];

  const jsonContent = JSON.stringify(
    {
      exportedAt: stamp,
      institution: input.brandName,
      counts: {
        courses: input.courses.length,
        teachers: input.teachers.length,
        books: books.length,
        liveSessions: liveSessions.length,
        announcements: announcements.length,
      },
      courses: input.courses,
      teachers: input.teachers,
      books,
      liveSessions,
      announcements,
    },
    null,
    2
  );

  const lines: string[] = [
    `# ${input.brandName} — Curriculum Backup`,
    ``,
    `Exported: ${stamp}`,
    ``,
    `## Courses (${input.courses.length})`,
    ...input.courses.map(
      (c) =>
        `- **${c.titleEn || c.titleOm}** (${c.levelEn || c.levelOm || 'General'}) — ${c.lessonCount || 0} lessons · Teacher: ${c.teacherName || 'TBA'} · Status: ${c.status || 'published'}`
    ),
    ``,
    `## Faculty (${input.teachers.length})`,
    ...input.teachers.map(
      (t) => `- **${t.fullName}** — ${t.roleEn || t.roleOm || 'Instructor'} (${t.subjects || 'Quranic Studies'})`
    ),
    ``,
    `## Library Books (${books.length})`,
    ...books.map((b) => `- **${b.titleEn || b.titleOm}** by ${b.author || 'Unknown'} (${b.category})`),
    ``,
    `## Live Study Circles (${liveSessions.length})`,
    ...liveSessions.map(
      (s) =>
        `- **${s.title}** (${s.status}) — ${s.scheduledAt || 'TBA'} ${s.meetingUrl ? `· ${s.meetingUrl}` : ''}`
    ),
  ];

  return { jsonContent, markdownContent: lines.join('\n') };
}

/**
 * Lists recent files stored inside "Markaza Quraanaa Backups" subfolders.
 */
export async function listDriveBackups(accessToken: string): Promise<DriveBackupFile[]> {
  const q =
    "trashed = false and (name contains 'Diploma-' or name contains 'MQD-' or name contains 'Backup' or name contains 'Curriculum' or name contains 'Schema')";
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      q
    )}&fields=files(id,name,mimeType,modifiedTime,webViewLink,description)&orderBy=modifiedTime desc&pageSize=30`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  handleApiStatus(res, 'Drive backup list');
  const data = (await res.json()) as { files?: DriveBackupFile[] };
  return data.files || [];
}

/**
 * Permanently deletes a backup file from Google Drive.
 */
export async function deleteDriveBackupFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleApiStatus(res, 'Drive backup delete');
}
