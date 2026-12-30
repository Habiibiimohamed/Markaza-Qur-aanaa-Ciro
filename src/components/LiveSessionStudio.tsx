import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  Radio,
  Send,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { Language, LiveSessionItem } from '../types';
import { db } from '../lib/firebase';
import { sanitizeExternalUrl } from '../lib/crypto';
import {
  DEFAULT_LIVE_SESSIONS,
  loadStore,
  saveStore,
  STORE_KEYS,
} from '../data/orgStore';

interface SessionNote {
  id: string;
  author: string;
  text: string;
  time: string;
}

function getYouTubeEmbedId(url: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LiveSessionStudio: React.FC<{
  lang: Language;
  studentName?: string;
}> = ({ lang, studentName = 'Student' }) => {
  const isOm = lang === 'om';
  const [sessions, setSessions] = useState<LiveSessionItem[]>(() =>
    loadStore<LiveSessionItem[]>(STORE_KEYS.liveSessionsMirror, DEFAULT_LIVE_SESSIONS)
  );
  const [filter, setFilter] = useState<'all' | 'live' | 'scheduled' | 'completed'>('all');
  const [activeRoom, setActiveRoom] = useState<LiveSessionItem | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [checkedInIds, setCheckedInIds] = useState<string[]>(() =>
    loadStore<string[]>(STORE_KEYS.liveAttendance, [])
  );
  const [notes, setNotes] = useState<Record<string, SessionNote[]>>({});
  const [noteInput, setNoteInput] = useState('');

  const localTz = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa',
    []
  );

  // Try loading live sessions from Firestore; gracefully retain local mirror
  useEffect(() => {
    let active = true;
    getDocs(query(collection(db, 'live_sessions'), limit(50)))
      .then((snap) => {
        if (!active || snap.empty) return;
        const list: LiveSessionItem[] = snap.docs.map((d) => {
          const data = d.data() as Partial<LiveSessionItem>;
          return {
            id: d.id,
            title: data.title || 'Live Study Circle',
            courseId: data.courseId || '',
            courseTitle: data.courseTitle || 'General',
            teacherName: data.teacherName || 'Faculty',
            scheduledAt: data.scheduledAt || '',
            meetingUrl: data.meetingUrl || '',
            status: data.status || 'scheduled',
            description: data.description || '',
            timeZone: data.timeZone || localTz,
            calendarEventId: data.calendarEventId,
            calendarHtmlLink: data.calendarHtmlLink,
          };
        });
        setSessions(list);
        saveStore(STORE_KEYS.liveSessionsMirror, list);
      })
      .catch(() => {
        // Keep local mirrored / default sessions when offline or unauthenticated
      });
    return () => {
      active = false;
    };
  }, [localTz]);

  // Elapsed timer while classroom room is open
  useEffect(() => {
    if (!activeRoom) {
      setElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeRoom]);

  const liveCount = sessions.filter((s) => s.status === 'live').length;
  const scheduledCount = sessions.filter((s) => s.status === 'scheduled').length;
  const completedCount = sessions.filter((s) => s.status === 'completed').length;

  const filtered = useMemo(
    () => (filter === 'all' ? sessions : sessions.filter((s) => s.status === filter)),
    [sessions, filter]
  );

  const handleCheckIn = (sessionId: string) => {
    if (checkedInIds.includes(sessionId)) return;
    const next = [...checkedInIds, sessionId];
    setCheckedInIds(next);
    saveStore(STORE_KEYS.liveAttendance, next);
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !noteInput.trim()) return;
    const msg: SessionNote = {
      id: `n-${Date.now()}`,
      author: studentName,
      text: noteInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setNotes((prev) => ({
      ...prev,
      [activeRoom.id]: [...(prev[activeRoom.id] || []), msg],
    }));
    setNoteInput('');
  };

  const formatLocalTime = (raw: string) => {
    if (!raw) return isOm ? 'Yeroo dhiyootti' : 'Schedule TBA';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw.replace('T', ' ');
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0B2545] text-white rounded-2xl p-6 border border-[#C8A44D]/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#E5C97B]">
            <Radio className="w-4 h-4" />
            <span>{isOm ? 'Kutaalee Barnootaa Kallattii' : 'Live Quranic Study Circles'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-blue-100/80">{localTz}</span>
          </div>
          <h2 className="font-display text-2xl font-bold">
            {isOm ? 'Barnoota Live Seeni & Hirmaadhu' : 'Live Sessions & Classroom Studio'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/85">
            {isOm
              ? 'Yeroon kutaa gara sa’aatii naannoo keessaniitti ofumaan jijjiirama.'
              : 'Join active halaqah circles, open the built-in classroom studio, check in attendance, and ask questions.'}
          </p>
        </div>
        <div className="flex gap-3 text-center shrink-0">
          <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/15">
            <p className="text-xl font-bold font-mono tabular-nums text-[#E5C97B]">{liveCount}</p>
            <p className="text-[11px] text-blue-100">{isOm ? 'Live Amma' : 'Live Now'}</p>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/15">
            <p className="text-xl font-bold font-mono tabular-nums text-white">{scheduledCount}</p>
            <p className="text-[11px] text-blue-100">{isOm ? 'Itti Aanu' : 'Upcoming'}</p>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/15">
            <p className="text-xl font-bold font-mono tabular-nums text-emerald-300">
              {checkedInIds.length}
            </p>
            <p className="text-[11px] text-blue-100">{isOm ? 'Hirmaatte' : 'Attended'}</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap p-1 bg-[#F2F5F9] border border-slate-200 rounded-xl gap-1">
        {(
          [
            { id: 'all', label: `${isOm ? 'Hunda' : 'All'} (${sessions.length})` },
            { id: 'live', label: `${isOm ? 'Live Amma' : 'Live Now'} (${liveCount})` },
            { id: 'scheduled', label: `${isOm ? 'Itti Aanu' : 'Upcoming'} (${scheduledCount})` },
            { id: 'completed', label: `${isOm ? 'Xumurame' : 'Completed'} (${completedCount})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              filter === t.id
                ? 'bg-[#0B2545] text-[#E5C97B]'
                : 'text-slate-600 hover:bg-white hover:text-[#0B2545]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Session Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((s) => {
          const safeUrl = sanitizeExternalUrl(s.meetingUrl);
          const attended = checkedInIds.includes(s.id);
          return (
            <article
              key={s.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#C8A44D] transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      s.status === 'live'
                        ? 'text-rose-600'
                        : s.status === 'completed'
                          ? 'text-emerald-700'
                          : 'text-[#A68432]'
                    }`}
                  >
                    {s.status === 'live'
                      ? isOm
                        ? 'LIVE AMMA'
                        : 'LIVE NOW'
                      : s.status === 'completed'
                        ? isOm
                          ? 'XUMURAME'
                          : 'COMPLETED'
                        : isOm
                          ? 'ITTI AANU'
                          : 'UPCOMING'}
                  </span>
                  <span className="text-slate-500 font-mono tabular-nums">
                    {formatLocalTime(s.scheduledAt)}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#0B2545] leading-snug">
                  {s.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {s.courseTitle || 'General'} · {s.teacherName || 'TBA'}
                </p>
                <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {s.description || 'Structured live recitation and interactive Q&A circle.'}
                </p>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRoom(s);
                      handleCheckIn(s.id);
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      s.status === 'live'
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-[#0B2545] text-white hover:bg-[#071A33]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{isOm ? 'Kutaa Bani' : 'Open Classroom'}</span>
                  </button>
                  {safeUrl && safeUrl !== '#' && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg border border-slate-300 text-[#0B2545] text-xs font-semibold hover:border-[#0B2545] whitespace-nowrap"
                    >
                      <span>{isOm ? 'Meet/Zoom' : 'External Link'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5" />
                    {s.timeZone || localTz}
                  </span>
                  {attended && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isOm ? 'Galmaa’e' : 'Checked In'}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Built-in Interactive Classroom Studio Modal */}
      {activeRoom && (
        <div className="fixed inset-0 z-50 bg-[#071A33]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5">
          <div className="w-full max-w-5xl max-h-[94vh] flex flex-col bg-white rounded-2xl border border-[#C8A44D]/50 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0B2545] text-white flex items-center justify-between gap-4 border-b border-[#C8A44D]/40">
              <div className="min-w-0">
                <p className="text-[11px] text-[#E5C97B] font-mono tabular-nums flex items-center gap-2">
                  <span>{activeRoom.courseTitle}</span>
                  <span aria-hidden="true">·</span>
                  <Clock className="w-3 h-3 inline" />
                  <span>{formatDuration(elapsedSec)}</span>
                </p>
                <h3 className="text-base sm:text-lg font-bold truncate">{activeRoom.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Leave classroom"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
              {/* Main Video / Stage */}
              <div className="lg:col-span-8 bg-[#071A33] text-white p-5 flex flex-col justify-between gap-4 min-h-[340px]">
                {getYouTubeEmbedId(activeRoom.meetingUrl) ? (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                    <iframe
                      title={activeRoom.title}
                      src={`https://www.youtube.com/embed/${getYouTubeEmbedId(activeRoom.meetingUrl)}`}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="flex-1 rounded-xl border border-white/15 bg-gradient-to-br from-[#0B2545] to-[#071A33] flex flex-col items-center justify-center p-8 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-[#C8A44D]/20 border border-[#C8A44D] text-[#E5C97B] flex items-center justify-center">
                      <Users className="w-8 h-8" />
                    </div>
                    <div className="space-y-1 max-w-md">
                      <p className="text-lg font-display font-bold">{activeRoom.teacherName}</p>
                      <p className="text-xs text-blue-100/80">{activeRoom.description}</p>
                    </div>
                    {activeRoom.meetingUrl && sanitizeExternalUrl(activeRoom.meetingUrl) !== '#' && (
                      <a
                        href={sanitizeExternalUrl(activeRoom.meetingUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#d8b762]"
                      >
                        <span>{isOm ? 'Gara Google Meet / Zoom Deemi' : 'Launch Live Video Room'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMicOn((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        micOn ? 'bg-white/15 text-white' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                      <span>{micOn ? 'Mic Ready' : 'Mic Muted'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCamOn((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        camOn ? 'bg-white/15 text-white' : 'bg-white/10 text-blue-100'
                      }`}
                    >
                      {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                      <span>{camOn ? 'Camera On' : 'Camera Off'}</span>
                    </button>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    {isOm ? 'Hirmaannaan galmaa’eera' : 'Attendance Recorded'}
                  </span>
                </div>
              </div>

              {/* Right Sidebar: Session Notes & Questions */}
              <div className="lg:col-span-4 border-l border-slate-200 flex flex-col bg-[#F2F5F9]/60 max-h-[460px] lg:max-h-none">
                <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center gap-2 text-xs font-bold text-[#0B2545]">
                  <MessageSquare className="w-4 h-4 text-[#A68432]" />
                  <span>{isOm ? 'Yaadannoo & Gaaffii' : 'Study Notes & Questions'}</span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {(notes[activeRoom.id] || []).length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">
                      {isOm
                        ? 'Gaaffii ykn yaadannoo barnootaa asitti barreessi.'
                        : 'Write a recitation note or question during the session.'}
                    </p>
                  ) : (
                    (notes[activeRoom.id] || []).map((n) => (
                      <div key={n.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-[#0B2545]">{n.author}</span>
                          <span className="font-mono tabular-nums">{n.time}</span>
                        </div>
                        <p className="text-xs text-slate-700">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendNote} className="p-3 bg-white border-t border-slate-200 flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={isOm ? 'Yaadannoo barreessi...' : 'Post a note or question...'}
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-[#0B2545] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-[#0B2545] text-white hover:bg-[#071A33] cursor-pointer"
                    aria-label="Send note"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
