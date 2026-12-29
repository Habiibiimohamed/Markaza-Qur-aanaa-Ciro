import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Mic,
  Pause,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import { Language } from '../types';

interface SavedRecording {
  id: string;
  label: string;
  surahNote: string;
  url: string;
  durationSec: number;
  createdAt: string;
  mimeType: string;
}

function formatSec(total: number): string {
  const s = Math.max(0, Math.floor(total));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export const VoiceRecorder: React.FC<{ lang: Language }> = ({ lang }) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [label, setLabel] = useState('');
  const [surahNote, setSurahNote] = useState('');
  const [error, setError] = useState('');
  const [levels, setLevels] = useState<number[]>(Array(16).fill(12));
  const [recordings, setRecordings] = useState<SavedRecording[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const elapsedRef = useRef(0);

  const cleanupMedia = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    setLevels(Array(16).fill(12));
  };

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, []);

  const startVisualizer = (stream: MediaStream) => {
    try {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bars = Array.from({ length: 16 }, (_, i) => {
          const val = data[i % data.length] || 0;
          return Math.max(10, Math.round((val / 255) * 100));
        });
        setLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Visualizer optional if AudioContext unavailable
    }
  };

  const handleStart = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(
        lang === 'om'
          ? 'Browseriin keessan waraabbii sagalee hin deeggaru.'
          : 'Your browser does not support audio recording via MediaRecorder.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsed(0);

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        const url = URL.createObjectURL(blob);
        const entry: SavedRecording = {
          id: `rec-${Date.now()}`,
          label:
            label.trim() ||
            (lang === 'om'
              ? `Waraabbii Qiraa’aa #${recordings.length + 1}`
              : `Recitation Take #${recordings.length + 1}`),
          surahNote: surahNote.trim(),
          url,
          durationSec: elapsedRef.current,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mimeType: finalType,
        };
        setRecordings((prev) => [entry, ...prev]);
        setLabel('');
        setSurahNote('');
        cleanupMedia();
        setStatus('idle');
      };

      recorder.start(250);
      setStatus('recording');
      startVisualizer(stream);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
      }, 1000);
    } catch {
      setError(
        lang === 'om'
          ? 'Hayyama maayikroofoonii kennuu hin dandeenye. Settings browser keessaa eeyyamaa.'
          : 'Microphone access was denied or unavailable. Allow microphone permission to record.'
      );
      cleanupMedia();
      setStatus('idle');
    }
  };

  const handlePauseResume = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (status === 'recording') {
      rec.pause();
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setStatus('paused');
    } else if (status === 'paused') {
      rec.resume();
      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
      }, 1000);
      setStatus('recording');
    }
  };

  const handleStop = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleDelete = (id: string) => {
    setRecordings((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((r) => r.id !== id);
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      {/* Studio Deck */}
      <div className="lg:col-span-6 p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#A68432]">
            {lang === 'om' ? 'Istudiyoo Waraabbii Qiraa’aa' : 'Recitation Voice Recorder'}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#0B2545]">
            {lang === 'om'
              ? 'Sagalee Keessan Waraabaa fi Gammaduu'
              : 'Record & Review Your Recitation'}
          </h2>
          <p className="text-sm text-slate-600">
            {lang === 'om'
              ? 'Shaakala Hifzii fi Tajwiidaa keessan waraabaa, irra deebi’aa dhaggeeffadhaa fi barsiisaadhaaf buufadhaa.'
              : 'Practice Hifz and Tajweed recitation with live microphone capture, instant playback, and MP3/WebM download.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="rec-label" className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === 'om' ? 'Mata Duree Waraabbii' : 'Recording Title'}
            </label>
            <input
              id="rec-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={lang === 'om' ? 'Fkn: Suuraa Al-Mulk 1-10' : 'e.g. Surah Al-Mulk 1–10'}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0B2545] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="rec-note" className="block text-xs font-semibold text-slate-700 mb-1">
              {lang === 'om' ? 'Yaadannoo Tajwiidaa' : 'Tajweed / Lesson Note'}
            </label>
            <input
              id="rec-note"
              type="text"
              value={surahNote}
              onChange={(e) => setSurahNote(e.target.value)}
              placeholder={lang === 'om' ? 'Fkn: Madd & Ghunnah' : 'e.g. Check Madd & Ghunnah'}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0B2545] focus:outline-none"
            />
          </div>
        </div>

        {/* Visualizer & Timer */}
        <div className="p-6 rounded-xl bg-[#0B2545] text-white space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#E5C97B]">
              {status === 'recording'
                ? lang === 'om'
                  ? 'Waraabamaa Jira...'
                  : 'Recording Active'
                : status === 'paused'
                  ? lang === 'om'
                    ? 'Yeroo Gabaabaaf Dhaabame'
                    : 'Recording Paused'
                  : lang === 'om'
                    ? 'Qophii Jira'
                    : 'Ready to Record'}
            </span>
            <span className="font-mono tabular-nums text-2xl font-bold text-white">
              {formatSec(elapsed)}
            </span>
          </div>

          <div className="h-14 flex items-end justify-between gap-1.5" aria-hidden="true">
            {levels.map((lvl, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-sm bg-[#C8A44D] transition-all duration-75"
                style={{
                  height: `${status === 'recording' ? lvl : 12}%`,
                  opacity: status === 'recording' ? 0.95 : 0.35,
                }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {status === 'idle' ? (
              <button
                type="button"
                onClick={handleStart}
                className="px-5 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-sm font-bold inline-flex items-center gap-2 hover:bg-[#E5C97B] cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{lang === 'om' ? 'Waraabbii Jalqabi' : 'Start Recording'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handlePauseResume}
                  className="px-4 py-2.5 rounded-lg bg-white/15 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-white/25 cursor-pointer"
                >
                  {status === 'recording' ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>{lang === 'om' ? 'Dhaabi' : 'Pause'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>{lang === 'om' ? 'Itti Fufi' : 'Resume'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  className="px-5 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-rose-700 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  <span>{lang === 'om' ? 'Xumuri & Olkaa’i' : 'Stop & Save'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Saved Recordings */}
      <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-slate-200 bg-[#F2F5F9]/60 p-6 sm:p-8 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0B2545]">
            {lang === 'om' ? 'Waraabbiiwwan Kee' : 'Session Recordings'}
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {recordings.length} {lang === 'om' ? 'Faayila' : 'Saved'}
          </span>
        </div>

        {recordings.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-300 rounded-xl bg-white/60 text-slate-500 space-y-2">
            <Mic className="w-8 h-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {lang === 'om' ? 'Ammatti waraabbiin hin jiru.' : 'No recordings captured yet.'}
            </p>
            <p className="text-xs max-w-xs">
              {lang === 'om'
                ? '“Waraabbii Jalqabi” tuquun qiraa’aa keessan waraabaa; asitti ni dhaggeeffattu.'
                : 'Click Start Recording to capture audio directly from your microphone and review it here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {recordings.map((rec) => (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0B2545]">{rec.label}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatSec(rec.durationSec)} · {rec.createdAt}
                      {rec.surahNote ? ` · ${rec.surahNote}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={rec.url}
                      download={`${rec.label.replace(/[^a-zA-Z0-9_-]+/g, '_')}.webm`}
                      aria-label={`Download ${rec.label}`}
                      className="p-2 rounded-lg border border-slate-200 text-[#0B2545] hover:bg-[#F2F5F9]"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
                      aria-label={`Delete ${rec.label}`}
                      className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <audio controls src={rec.url} className="w-full h-9" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
