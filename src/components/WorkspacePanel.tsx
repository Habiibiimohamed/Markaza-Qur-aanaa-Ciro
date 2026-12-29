import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Loader2,
  Mail,
  Presentation,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { AdmissionApplication } from '../types';
import {
  clearWorkspaceToken,
  connectGoogleWorkspace,
  getWorkspaceAccessToken,
} from '../lib/firebase';
import { sanitizeExternalUrl } from '../lib/crypto';
import { exportAdmissionsToGoogleSheet } from '../lib/googleSheetsExport';

type WorkspaceTab = 'drive' | 'sheets' | 'gmail' | 'slides' | 'classroom';

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface GmailSummary {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  courseState?: string;
  alternateLink?: string;
}

interface CourseWorkItem {
  id: string;
  title: string;
  state?: string;
  dueDate?: { year: number; month: number; day: number };
}

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

interface WorkspacePanelProps {
  admissions?: AdmissionApplication[];
  onNotify?: (msg: string) => void;
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const WorkspacePanel: React.FC<WorkspacePanelProps> = ({
  admissions = [],
  onNotify,
}) => {
  const [token, setToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<WorkspaceTab>('drive');

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  // Live API states (no fake or seeded data)
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveQuery, setDriveQuery] = useState('');
  const [sheetsFiles, setSheetsFiles] = useState<DriveFile[]>([]);
  const [selectedSheetPreview, setSelectedSheetPreview] = useState<{
    name: string;
    rows: string[][];
  } | null>(null);
  const [gmailMessages, setGmailMessages] = useState<GmailSummary[]>([]);
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');

  const [slidesFiles, setSlidesFiles] = useState<DriveFile[]>([]);
  const [selectedSlideInfo, setSelectedSlideInfo] = useState<{
    title: string;
    slideCount: number;
  } | null>(null);

  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<ClassroomCourse | null>(null);
  const [courseWork, setCourseWork] = useState<CourseWorkItem[]>([]);

  // Explicit confirmation dialog before any destructive/mutating API action
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const notify = (msg: string) => {
    setStatusNotice(msg);
    if (onNotify) onNotify(msg);
    setTimeout(() => setStatusNotice(''), 4000);
  };

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const current = token || getWorkspaceAccessToken();
      if (!current) {
        throw new Error('AUTH_REQUIRED');
      }
      const res = await fetch(url, {
        ...init,
        headers: {
          Authorization: `Bearer ${current}`,
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...(init.headers || {}),
        },
      });
      if (res.status === 401) {
        clearWorkspaceToken();
        setToken(null);
        throw new Error('AUTH_EXPIRED');
      }
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`API_${res.status}: ${text.slice(0, 140)}`);
      }
      return res;
    },
    [token]
  );

  const handleConnect = async () => {
    setConnecting(true);
    setAuthError('');
    try {
      const { accessToken } = await connectGoogleWorkspace();
      setToken(accessToken);
      setApiError('');
    } catch {
      setAuthError('Google Workspace sign-in was cancelled or blocked. Allow pop-ups and try again.');
    } finally {
      setConnecting(false);
    }
  };

  const loadDrive = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const qParts = ['trashed = false'];
      if (driveQuery.trim()) {
        const safe = driveQuery.trim().replace(/'/g, "\\'");
        qParts.push(`name contains '${safe}'`);
      }
      const url = `https://www.googleapis.com/drive/v3/files?pageSize=20&fields=files(id,name,mimeType,modifiedTime,webViewLink)&q=${encodeURIComponent(
        qParts.join(' and ')
      )}`;
      const res = await apiFetch(url);
      const data = await res.json();
      setDriveFiles(Array.isArray(data.files) ? data.files : []);
    } catch (err) {
      setApiError(
        err instanceof Error && err.message.startsWith('AUTH_')
          ? 'Session expired. Please reconnect Google Workspace.'
          : 'Could not load Google Drive files. Check API permissions and try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetch, driveQuery]);

  const loadSheets = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const q = "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false";
      const url = `https://www.googleapis.com/drive/v3/files?pageSize=15&fields=files(id,name,mimeType,modifiedTime,webViewLink)&q=${encodeURIComponent(
        q
      )}`;
      const res = await apiFetch(url);
      const data = await res.json();
      setSheetsFiles(Array.isArray(data.files) ? data.files : []);
    } catch (err) {
      setApiError(
        err instanceof Error && err.message.startsWith('AUTH_')
          ? 'Session expired. Please reconnect Google Workspace.'
          : 'Could not load Google Sheets files.'
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadGmail = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const listRes = await apiFetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8'
      );
      const listData = await listRes.json();
      const ids: string[] = (listData.messages || []).map((m: { id: string }) => m.id);
      const details = await Promise.all(
        ids.map(async (id) => {
          const r = await apiFetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
          );
          const d = await r.json();
          const headers: { name: string; value: string }[] = d.payload?.headers || [];
          const pick = (name: string) =>
            headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
          return {
            id,
            subject: pick('Subject') || '(No subject)',
            from: pick('From') || 'Unknown sender',
            date: pick('Date') || '',
            snippet: d.snippet || '',
          } as GmailSummary;
        })
      );
      setGmailMessages(details);
    } catch (err) {
      setApiError(
        err instanceof Error && err.message.startsWith('AUTH_')
          ? 'Session expired. Please reconnect Google Workspace.'
          : 'Could not load Gmail messages.'
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadSlides = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const q = "mimeType = 'application/vnd.google-apps.presentation' and trashed = false";
      const url = `https://www.googleapis.com/drive/v3/files?pageSize=15&fields=files(id,name,mimeType,modifiedTime,webViewLink)&q=${encodeURIComponent(
        q
      )}`;
      const res = await apiFetch(url);
      const data = await res.json();
      setSlidesFiles(Array.isArray(data.files) ? data.files : []);
    } catch (err) {
      setApiError(
        err instanceof Error && err.message.startsWith('AUTH_')
          ? 'Session expired. Please reconnect Google Workspace.'
          : 'Could not load Google Slides presentations.'
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadClassroom = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const res = await apiFetch('https://classroom.googleapis.com/v1/courses?pageSize=20');
      const data = await res.json();
      setCourses(Array.isArray(data.courses) ? data.courses : []);
    } catch (err) {
      setApiError(
        err instanceof Error && err.message.startsWith('AUTH_')
          ? 'Session expired. Please reconnect Google Workspace.'
          : 'Could not load Google Classroom courses.'
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!token) return;
    if (tab === 'drive') loadDrive();
    if (tab === 'sheets') loadSheets();
    if (tab === 'gmail') loadGmail();
    if (tab === 'slides') loadSlides();
    if (tab === 'classroom') loadClassroom();
  }, [token, tab, loadDrive, loadSheets, loadGmail, loadSlides, loadClassroom]);

  const previewSheet = async (file: DriveFile) => {
    setApiError('');
    try {
      const res = await apiFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${file.id}/values/A1:F10`
      );
      const data = await res.json();
      setSelectedSheetPreview({
        name: file.name,
        rows: Array.isArray(data.values) ? data.values : [],
      });
    } catch {
      setApiError(`Could not read values from "${file.name}".`);
    }
  };

  const inspectSlide = async (file: DriveFile) => {
    setApiError('');
    try {
      const res = await apiFetch(
        `https://slides.googleapis.com/v1/presentations/${file.id}?fields=title,slides(objectId)`
      );
      const data = await res.json();
      setSelectedSlideInfo({
        title: data.title || file.name,
        slideCount: Array.isArray(data.slides) ? data.slides.length : 0,
      });
    } catch {
      setApiError(`Could not inspect presentation "${file.name}".`);
    }
  };

  const openCourseWork = async (course: ClassroomCourse) => {
    setSelectedCourse(course);
    setCourseWork([]);
    setApiError('');
    try {
      const res = await apiFetch(
        `https://classroom.googleapis.com/v1/courses/${course.id}/courseWork?pageSize=20`
      );
      const data = await res.json();
      setCourseWork(Array.isArray(data.courseWork) ? data.courseWork : []);
    } catch {
      setApiError(`Could not load coursework for "${course.name}".`);
    }
  };

  const requestDeleteDriveFile = (file: DriveFile) => {
    setConfirmState({
      title: 'Delete Google Drive File?',
      description: `This will permanently remove "${file.name}" from Google Drive. This action cannot be undone.`,
      confirmLabel: 'Delete File',
      destructive: true,
      onConfirm: async () => {
        await apiFetch(`https://www.googleapis.com/drive/v3/files/${file.id}`, {
          method: 'DELETE',
        });
        await loadDrive();
        notify(`Deleted "${file.name}" from Google Drive.`);
      },
    });
  };

  const requestExportAdmissionsToSheet = () => {
    const title = `Markaza Admissions Export (${new Date().toISOString().slice(0, 10)})`;
    setConfirmState({
      title: 'Create Admissions Google Sheet?',
      description: `This will create a new formatted Google Sheet ("${title}") containing ${admissions.length} admission record(s) in your connected Google Drive.`,
      confirmLabel: 'Create Spreadsheet',
      onConfirm: async () => {
        const current = token || getWorkspaceAccessToken();
        if (!current) {
          throw new Error('AUTH_REQUIRED');
        }
        try {
          await exportAdmissionsToGoogleSheet(current, admissions, title);
        } catch (err) {
          if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
            clearWorkspaceToken();
            setToken(null);
          }
          throw err;
        }
        await loadSheets();
        notify('Admissions exported to a formatted Google Sheet.');
      },
    });
  };

  const requestSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailTo.trim() || !mailSubject.trim() || !mailBody.trim()) return;
    setConfirmState({
      title: 'Send Email via Gmail?',
      description: `Send email to "${mailTo.trim()}" with subject "${mailSubject.trim()}" from your connected Gmail account?`,
      confirmLabel: 'Send Email',
      onConfirm: async () => {
        const rawMime = [
          `To: ${mailTo.trim()}`,
          `Subject: ${mailSubject.trim()}`,
          'Content-Type: text/plain; charset=utf-8',
          '',
          mailBody.trim(),
        ].join('\r\n');
        await apiFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          body: JSON.stringify({ raw: encodeBase64Url(rawMime) }),
        });
        setMailTo('');
        setMailSubject('');
        setMailBody('');
        await loadGmail();
        notify('Email sent successfully via Gmail.');
      },
    });
  };

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch {
      setApiError('The requested Google Workspace action failed. Please verify permissions and retry.');
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  // Signed-out connect screen (no fake data)
  if (!token) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 sm:p-10 text-center max-w-2xl mx-auto space-y-6">
        <div className="w-12 h-12 rounded-xl bg-[#F2F5F9] border border-[#C8A44D]/40 flex items-center justify-center mx-auto">
          <FolderOpen className="w-6 h-6 text-[#0B2545]" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#0B2545]">
            Connect Google Workspace
          </h2>
          <p className="text-sm text-[#6B7280] leading-relaxed">
            Sign in with Google to access live files, spreadsheets, emails, presentations, and courses from{' '}
            <strong className="text-[#1F2937]">
              Google Drive, Google Sheets, Gmail, Google Slides, and Google Classroom
            </strong>
            . Access tokens stay strictly in memory for this session.
          </p>
        </div>

        {authError && (
          <div className="p-3 rounded-lg bg-red-50 border border-[#B42318]/25 text-xs text-[#B42318]">
            {authError}
          </div>
        )}

        {/* Official-style Sign in with Google button */}
        <button
          type="button"
          disabled={connecting}
          onClick={handleConnect}
          className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-[#1F2937] text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 min-h-[46px] cursor-pointer"
        >
          <svg
            viewBox="0 0 48 48"
            className="w-5 h-5 shrink-0"
            aria-hidden="true"
          >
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
          <span>{connecting ? 'Connecting...' : 'Sign in with Google'}</span>
        </button>
      </div>
    );
  }

  const tabs: { id: WorkspaceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'drive', label: 'Google Drive', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'sheets', label: 'Google Sheets', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'gmail', label: 'Gmail', icon: <Mail className="w-4 h-4" /> },
    { id: 'slides', label: 'Google Slides', icon: <Presentation className="w-4 h-4" /> },
    { id: 'classroom', label: 'Classroom', icon: <GraduationCap className="w-4 h-4" /> },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0B2545]">Google Workspace Hub</h2>
          <p className="text-xs text-[#6B7280]">
            Connected live for Drive, Sheets, Gmail, Slides, and Classroom.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            clearWorkspaceToken();
            setToken(null);
          }}
          className="px-3.5 py-2 rounded-lg border border-gray-300 text-xs font-medium text-[#374151] hover:border-[#0B2545] cursor-pointer"
        >
          Disconnect Workspace
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setApiError('');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id
                ? 'bg-[#0B2545] text-white'
                : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {statusNotice && (
        <div className="p-3 rounded-lg bg-[#16803C]/10 border border-[#16803C]/30 text-xs text-[#16803C] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {apiError && (
        <div className="p-3 rounded-lg bg-red-50 border border-[#B42318]/25 text-xs text-[#B42318] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{apiError}</span>
          </span>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-sm text-[#6B7280] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#0B2545]" />
          <span>Loading live Google Workspace data...</span>
        </div>
      ) : (
        <>
          {/* GOOGLE DRIVE */}
          {tab === 'drive' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={driveQuery}
                  onChange={(e) => setDriveQuery(e.target.value)}
                  placeholder="Search Drive files..."
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
                <button
                  type="button"
                  onClick={loadDrive}
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>
              </div>
              {driveFiles.length === 0 ? (
                <p className="text-sm text-[#6B7280]">No Drive files found.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {driveFiles.map((f) => (
                    <div key={f.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1F2937] truncate">{f.name}</p>
                        <p className="text-xs text-[#6B7280] truncate">
                          {f.modifiedTime ? f.modifiedTime.slice(0, 10) : '—'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {f.webViewLink && sanitizeExternalUrl(f.webViewLink) !== '#' && (
                          <a
                            href={sanitizeExternalUrl(f.webViewLink)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg border border-gray-200 text-[#0B2545] hover:bg-[#F2F5F9]"
                            aria-label="Open file"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => requestDeleteDriveFile(f)}
                          className="p-2 rounded-lg text-[#B42318] hover:bg-red-50 cursor-pointer"
                          aria-label="Delete file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* GOOGLE SHEETS */}
          {tab === 'sheets' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#6B7280]">
                  Browse spreadsheets or export current admissions records to a new sheet.
                </p>
                {admissions.length > 0 && (
                  <button
                    type="button"
                    onClick={requestExportAdmissionsToSheet}
                    className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Export Admissions ({admissions.length})</span>
                  </button>
                )}
              </div>

              {sheetsFiles.length === 0 ? (
                <p className="text-sm text-[#6B7280]">No spreadsheets found in your Drive.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {sheetsFiles.map((f) => (
                    <div key={f.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-[#1F2937] truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => previewSheet(f)}
                        className="px-3 py-1.5 rounded-lg bg-[#F2F5F9] text-[#0B2545] text-xs font-semibold hover:bg-gray-200 cursor-pointer"
                      >
                        Preview A1:F10
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {selectedSheetPreview && (
                <div className="rounded-xl border border-gray-200 bg-[#F2F5F9] p-4 space-y-2 overflow-x-auto">
                  <p className="text-xs font-bold text-[#0B2545]">{selectedSheetPreview.name}</p>
                  {selectedSheetPreview.rows.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">Sheet range A1:F10 is empty.</p>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <tbody>
                        {selectedSheetPreview.rows.map((row, ri) => (
                          <tr key={ri} className="border-b border-gray-200/70">
                            {row.map((cell, ci) => (
                              <td key={ci} className="py-1.5 pr-3 whitespace-nowrap">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )}

          {/* GMAIL */}
          {tab === 'gmail' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#0B2545]">Recent Inbox Messages</h3>
                {gmailMessages.length === 0 ? (
                  <p className="text-sm text-[#6B7280]">No Gmail messages found.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {gmailMessages.map((m) => (
                      <div key={m.id} className="py-3 space-y-1">
                        <p className="text-sm font-semibold text-[#1F2937]">{m.subject}</p>
                        <p className="text-xs text-[#6B7280]">{m.from}</p>
                        <p className="text-xs text-[#4B5563] line-clamp-2">{m.snippet}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={requestSendEmail}
                className="p-5 rounded-xl bg-[#F2F5F9] border border-gray-200 space-y-3"
              >
                <h3 className="text-sm font-bold text-[#0B2545]">Compose & Send Email</h3>
                <input
                  type="email"
                  required
                  value={mailTo}
                  onChange={(e) => setMailTo(e.target.value)}
                  placeholder="Recipient email"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm"
                />
                <input
                  type="text"
                  required
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm"
                />
                <textarea
                  rows={4}
                  required
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  placeholder="Write your notice..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review & Send</span>
                </button>
              </form>
            </div>
          )}

          {/* GOOGLE SLIDES */}
          {tab === 'slides' && (
            <div className="space-y-4">
              {slidesFiles.length === 0 ? (
                <p className="text-sm text-[#6B7280]">No Google Slides presentations found.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {slidesFiles.map((f) => (
                    <div key={f.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-[#1F2937] truncate">{f.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => inspectSlide(f)}
                          className="px-3 py-1.5 rounded-lg bg-[#F2F5F9] text-[#0B2545] text-xs font-semibold hover:bg-gray-200 cursor-pointer"
                        >
                          Inspect
                        </button>
                        {f.webViewLink && sanitizeExternalUrl(f.webViewLink) !== '#' && (
                          <a
                            href={sanitizeExternalUrl(f.webViewLink)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg border border-gray-200 text-[#0B2545] hover:bg-[#F2F5F9]"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {selectedSlideInfo && (
                <div className="p-4 rounded-xl bg-[#F2F5F9] border border-gray-200 text-sm">
                  <strong className="text-[#0B2545]">{selectedSlideInfo.title}</strong> ·{' '}
                  <span className="tabular-nums">{selectedSlideInfo.slideCount}</span> slides
                </div>
              )}
            </div>
          )}

          {/* GOOGLE CLASSROOM */}
          {tab === 'classroom' && (
            <div className="space-y-4">
              {courses.length === 0 ? (
                <p className="text-sm text-[#6B7280]">No Google Classroom courses found for this account.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {courses.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-xl border border-gray-200 bg-[#F2F5F9]/70 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-[#0B2545]">{c.name}</p>
                        <p className="text-xs text-[#6B7280]">
                          {c.section || 'No section'} · {c.courseState || 'ACTIVE'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCourseWork(c)}
                        className="self-start px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Load Coursework</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {selectedCourse && (
                <div className="p-4 rounded-xl border border-[#C8A44D]/35 bg-[#F8F2E2]/45 space-y-2">
                  <p className="text-sm font-bold text-[#0B2545]">
                    Coursework: {selectedCourse.name}
                  </p>
                  {courseWork.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">No assignments published yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#374151]">
                      {courseWork.map((w) => (
                        <li key={w.id} className="flex items-center justify-between gap-2">
                          <span className="font-medium">{w.title}</span>
                          <span className="text-[#6B7280] tabular-nums">
                            {w.dueDate
                              ? `${w.dueDate.year}-${String(w.dueDate.month).padStart(2, '0')}-${String(
                                  w.dueDate.day
                                ).padStart(2, '0')}`
                              : w.state || 'PUBLISHED'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Explicit Confirmation Modal */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-gray-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#0B2545]">{confirmState.title}</h3>
            <p className="text-sm text-[#4B5563] leading-relaxed">{confirmState.description}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-[#374151] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={runConfirmed}
                className={`px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer ${
                  confirmState.destructive
                    ? 'bg-[#B42318] hover:bg-red-800'
                    : 'bg-[#0B2545] hover:bg-[#071A33]'
                }`}
              >
                {confirmBusy ? 'Processing...' : confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
