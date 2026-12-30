import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Headphones,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Language } from '../types';
import {
  ALL_SURAHS_META,
  FAMOUS_RECITERS,
  getAyahAudioUrl,
  getSurahAudioUrl,
  getSurahMeta,
} from '../data/quranReciters';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export interface QuranAudioWidgetProps {
  lang: Language;
  /** Initial or controlled Surah number (1-114) */
  surahNumber?: number;
  /** Initial or controlled Ayah number (1..totalAyahs) */
  ayahNumber?: number;
  /** Increment this number to immediately trigger playback of the controlled Surah/Ayah */
  playSignal?: number;
  /** Playback granularity mode */
  defaultMode?: 'surah' | 'ayah';
  /** Allow switching between Surah and Verse playback */
  showModeToggle?: boolean;
  /** Visual variant */
  variant?: 'card' | 'docked';
  /** Optional callbacks to sync with MushafReader */
  onSurahChange?: (surah: number) => void;
  onAyahChange?: (ayah: number) => void;
  onPlayingStateChange?: (playing: boolean, mode: 'surah' | 'ayah', surah: number, ayah: number) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export const QuranAudioWidget: React.FC<QuranAudioWidgetProps> = ({
  lang,
  surahNumber: controlledSurah,
  ayahNumber: controlledAyah,
  playSignal = 0,
  defaultMode = 'surah',
  showModeToggle = true,
  variant = 'card',
  onSurahChange,
  onAyahChange,
  onPlayingStateChange,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [reciterId, setReciterId] = useState(FAMOUS_RECITERS[0].id);
  const [mode, setMode] = useState<'surah' | 'ayah'>(defaultMode);
  const [internalSurah, setInternalSurah] = useState(controlledSurah ?? 1);
  const [internalAyah, setInternalAyah] = useState(controlledAyah ?? 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [loop, setLoop] = useState(false);
  const [autoAdvanceAyah, setAutoAdvanceAyah] = useState(true);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [errorMsg, setErrorMsg] = useState('');
  const pendingPlayRef = useRef(false);

  const surahNum = controlledSurah ?? internalSurah;
  const ayahNum = controlledAyah ?? internalAyah;
  const surahMeta = getSurahMeta(surahNum);
  const safeAyah = Math.min(surahMeta.ayahs, Math.max(1, ayahNum));
  const reciter = FAMOUS_RECITERS.find((r) => r.id === reciterId) || FAMOUS_RECITERS[0];

  const streamUrl =
    mode === 'surah'
      ? getSurahAudioUrl(reciter, surahNum)
      : getAyahAudioUrl(reciter, surahNum, safeAyah);

  const setSurah = (next: number) => {
    const clamped = Math.min(114, Math.max(1, next));
    setInternalSurah(clamped);
    setInternalAyah(1);
    onSurahChange?.(clamped);
    onAyahChange?.(1);
  };

  const setAyah = (next: number) => {
    const clamped = Math.min(surahMeta.ayahs, Math.max(1, next));
    setInternalAyah(clamped);
    onAyahChange?.(clamped);
  };

  useEffect(() => {
    onPlayingStateChange?.(isPlaying, mode, surahNum, safeAyah);
  }, [isPlaying, mode, surahNum, safeAyah, onPlayingStateChange]);

  // Triggered when MushafReader clicks "Play this verse"
  useEffect(() => {
    if (playSignal === 0) return;
    setMode('ayah');
    pendingPlayRef.current = true;
    const el = audioRef.current;
    if (el && el.currentSrc === streamUrl) {
      pendingPlayRef.current = false;
      el.currentTime = 0;
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playSignal]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed, streamUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [muted, volume]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    setCurrentTime(0);
    setDuration(0);
    setErrorMsg('');
    el.load();
    if (pendingPlayRef.current || isPlaying) {
      pendingPlayRef.current = false;
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamUrl]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    setErrorMsg('');
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setErrorMsg(
            lang === 'om'
              ? 'Sagalee taphachiisuun hin danda’amne. Interneetii mirkaneessaa ykn Qari’aa biraa yaalaa.'
              : 'Could not play audio right now. Check your connection or try another reciter.'
          );
        });
    }
  };

  const handlePrev = () => {
    pendingPlayRef.current = isPlaying;
    if (mode === 'ayah') {
      if (safeAyah > 1) {
        setAyah(safeAyah - 1);
      } else if (surahNum > 1) {
        setSurah(surahNum - 1);
      }
    } else if (surahNum > 1) {
      setSurah(surahNum - 1);
    }
  };

  const handleNext = () => {
    pendingPlayRef.current = isPlaying;
    if (mode === 'ayah') {
      if (safeAyah < surahMeta.ayahs) {
        setAyah(safeAyah + 1);
      } else if (surahNum < 114) {
        setSurah(surahNum + 1);
      } else {
        setIsPlaying(false);
      }
    } else if (surahNum < 114) {
      setSurah(surahNum + 1);
    }
  };

  const handleEnded = () => {
    if (loop) {
      const el = audioRef.current;
      if (el) {
        el.currentTime = 0;
        el.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    if (mode === 'ayah' && autoAdvanceAyah && safeAyah < surahMeta.ayahs) {
      pendingPlayRef.current = true;
      setAyah(safeAyah + 1);
      return;
    }
    setIsPlaying(false);
  };

  const isDocked = variant === 'docked';

  return (
    <div
      className={
        isDocked
          ? 'bg-[#0B2545] text-white border border-[#C8A44D]/40 rounded-xl p-4 space-y-3'
          : 'bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs'
      }
    >
      <audio
        ref={audioRef}
        src={streamUrl}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={handleEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onError={() => {
          setIsPlaying(false);
          setErrorMsg(
            lang === 'om'
              ? 'Faayila sagalee argachuun hin danda’amne. Qari’aa biraa filadhaa.'
              : 'Recitation audio could not be loaded. Try another reciter.'
          );
        }}
      />

      {/* Top Row: Label, Surah/Ayah Title, Mode Toggle */}
      <div
        className={
          isDocked
            ? 'flex flex-wrap items-center justify-between gap-3'
            : 'p-5 bg-[#0B2545] text-white border-b border-[#C8A44D]/40 flex flex-wrap items-center justify-between gap-4'
        }
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#C8A44D]/20 border border-[#C8A44D]/40 text-[#E5C97B] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#E5C97B] uppercase tracking-wider">
              {lang === 'om' ? 'Taphachiisaa Sagalee Qur’aanaa' : 'Quran Recitation Audio Widget'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm sm:text-base font-bold text-white truncate">
                {surahMeta.number}. {surahMeta.nameEn}{' '}
                {mode === 'ayah' && (
                  <span className="text-[#E5C97B] font-mono tabular-nums">
                    · {lang === 'om' ? 'Aayata' : 'Ayah'} {safeAyah}/{surahMeta.ayahs}
                  </span>
                )}
              </p>
              <span dir="rtl" lang="ar" className="font-mushaf text-xl text-[#E5C97B]/90">
                {surahMeta.nameAr}
              </span>
            </div>
          </div>
        </div>

        {showModeToggle && (
          <div className="inline-flex p-1 bg-white/10 rounded-lg gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('surah');
                setIsPlaying(false);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'surah'
                  ? 'bg-[#C8A44D] text-[#071A33]'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              {lang === 'om' ? 'Suuraa Guutuu' : 'Full Surah'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('ayah');
                setIsPlaying(false);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'ayah'
                  ? 'bg-[#C8A44D] text-[#071A33]'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              {lang === 'om' ? 'Aayata Tokko' : 'By Verse'}
            </button>
          </div>
        )}
      </div>

      {/* Controls Container */}
      <div className={isDocked ? 'space-y-3' : 'p-5 space-y-4 bg-white'}>
        {/* Selectors: Famous Reciter + Surah + Ayah */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className={mode === 'ayah' ? 'sm:col-span-5' : 'sm:col-span-7'}>
            <label
              htmlFor={`qaw-reciter-${variant}`}
              className={`block text-[11px] font-semibold mb-1 ${
                isDocked ? 'text-blue-100/80' : 'text-slate-600'
              }`}
            >
              {lang === 'om' ? 'Qari’aa Beekamaa' : 'Famous Reciter'}
            </label>
            <select
              id={`qaw-reciter-${variant}`}
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg text-xs font-semibold border focus:outline-none ${
                isDocked
                  ? 'bg-white/10 border-white/25 text-white focus:border-[#E5C97B]'
                  : 'bg-[#F2F5F9] border-slate-300 text-[#0B2545] focus:border-[#0B2545]'
              }`}
            >
              {FAMOUS_RECITERS.map((r) => (
                <option key={r.id} value={r.id} className="text-slate-900">
                  {lang === 'om' ? `${r.nameOm} (${r.styleOm})` : `${r.nameEn} (${r.styleEn})`}
                </option>
              ))}
            </select>
          </div>

          <div className={mode === 'ayah' ? 'sm:col-span-4' : 'sm:col-span-5'}>
            <label
              htmlFor={`qaw-surah-${variant}`}
              className={`block text-[11px] font-semibold mb-1 ${
                isDocked ? 'text-blue-100/80' : 'text-slate-600'
              }`}
            >
              {lang === 'om' ? 'Suuraa (1–114)' : 'Surah (1–114)'}
            </label>
            <select
              id={`qaw-surah-${variant}`}
              value={surahNum}
              onChange={(e) => setSurah(Number(e.target.value))}
              className={`w-full px-3 py-2 rounded-lg text-xs font-semibold border focus:outline-none ${
                isDocked
                  ? 'bg-white/10 border-white/25 text-white focus:border-[#E5C97B]'
                  : 'bg-[#F2F5F9] border-slate-300 text-[#0B2545] focus:border-[#0B2545]'
              }`}
            >
              {ALL_SURAHS_META.map((s) => (
                <option key={s.number} value={s.number} className="text-slate-900">
                  {s.number}. {s.nameEn} — {s.nameAr} ({s.ayahs})
                </option>
              ))}
            </select>
          </div>

          {mode === 'ayah' && (
            <div className="sm:col-span-3">
              <label
                htmlFor={`qaw-ayah-${variant}`}
                className={`block text-[11px] font-semibold mb-1 ${
                  isDocked ? 'text-blue-100/80' : 'text-slate-600'
                }`}
              >
                {lang === 'om' ? `Aayata (1–${surahMeta.ayahs})` : `Verse (1–${surahMeta.ayahs})`}
              </label>
              <input
                id={`qaw-ayah-${variant}`}
                type="number"
                min={1}
                max={surahMeta.ayahs}
                value={safeAyah}
                onChange={(e) => setAyah(Number(e.target.value) || 1)}
                className={`w-full px-3 py-2 rounded-lg text-xs font-mono font-bold tabular-nums border focus:outline-none ${
                  isDocked
                    ? 'bg-white/10 border-white/25 text-white focus:border-[#E5C97B]'
                    : 'bg-[#F2F5F9] border-slate-300 text-[#0B2545] focus:border-[#0B2545]'
                }`}
              />
            </div>
          )}
        </div>

        {/* Transport Deck & Progress */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 pt-1">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={lang === 'om' ? 'Isa duraa' : 'Previous'}
              className={`p-2 rounded-lg border cursor-pointer ${
                isDocked
                  ? 'border-white/20 text-white hover:bg-white/10'
                  : 'border-slate-200 text-[#0B2545] hover:bg-slate-50'
              }`}
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`px-4 py-2 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDocked
                  ? 'bg-[#C8A44D] text-[#071A33] hover:bg-[#E5C97B]'
                  : 'bg-[#0B2545] text-white hover:bg-[#071A33]'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>
                {isPlaying
                  ? lang === 'om'
                    ? 'Dhaabi'
                    : 'Pause'
                  : lang === 'om'
                    ? 'Taphachiisi'
                    : 'Play'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={lang === 'om' ? 'Isa itti aanu' : 'Next'}
              className={`p-2 rounded-lg border cursor-pointer ${
                isDocked
                  ? 'border-white/20 text-white hover:bg-white/10'
                  : 'border-slate-200 text-[#0B2545] hover:bg-slate-50'
              }`}
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLoop((v) => !v)}
              title={lang === 'om' ? 'Irra deebi’i (Loop)' : 'Loop / Repeat'}
              aria-label={lang === 'om' ? 'Irra deebi’i' : 'Toggle loop'}
              className={`p-2 rounded-lg border cursor-pointer ${
                loop
                  ? 'border-[#C8A44D] bg-[#C8A44D]/25 text-[#E5C97B]'
                  : isDocked
                    ? 'border-white/20 text-blue-100 hover:bg-white/10'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Repeat className="w-4 h-4" />
            </button>
          </div>

          {/* Seek */}
          <div className="flex-1 flex items-center gap-2 min-w-0">
            <span
              className={`text-[11px] font-mono tabular-nums w-10 text-right shrink-0 ${
                isDocked ? 'text-blue-100/80' : 'text-slate-500'
              }`}
            >
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              aria-label="Seek audio"
              min={0}
              max={duration || 0}
              step={0.5}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setCurrentTime(v);
                if (audioRef.current) audioRef.current.currentTime = v;
              }}
              className="flex-1 accent-[#C8A44D] cursor-pointer"
            />
            <span
              className={`text-[11px] font-mono tabular-nums w-10 shrink-0 ${
                isDocked ? 'text-blue-100/80' : 'text-slate-500'
              }`}
            >
              {formatTime(duration)}
            </span>
          </div>

          {/* Speed, Auto-next, Volume, Download */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label={lang === 'om' ? 'Saffisa' : 'Playback speed'}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-mono font-bold border ${
                isDocked
                  ? 'bg-white/10 border-white/25 text-white'
                  : 'bg-[#F2F5F9] border-slate-200 text-[#0B2545]'
              }`}
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s} className="text-slate-900">
                  {s}x
                </option>
              ))}
            </select>

            {mode === 'ayah' && (
              <button
                type="button"
                onClick={() => setAutoAdvanceAyah((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  autoAdvanceAyah
                    ? isDocked
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : isDocked
                      ? 'border-white/20 text-blue-100/70'
                      : 'border-slate-200 text-slate-500'
                }`}
              >
                {lang === 'om'
                  ? autoAdvanceAyah
                    ? 'Itti Aani: On'
                    : 'Itti Aani: Off'
                  : autoAdvanceAyah
                    ? 'Auto-next: On'
                    : 'Auto-next: Off'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className={`p-1.5 rounded-lg cursor-pointer ${
                isDocked ? 'text-blue-100 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              className="w-16 accent-[#C8A44D] cursor-pointer hidden sm:block"
            />
            <a
              href={streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={lang === 'om' ? 'MP3 Buufadhu' : 'Download MP3'}
              className={`p-1.5 rounded-lg border inline-flex items-center gap-1 text-xs font-semibold ${
                isDocked
                  ? 'border-white/20 text-white hover:bg-white/10'
                  : 'border-slate-200 text-[#0B2545] hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {errorMsg && (
          <div
            className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
              isDocked
                ? 'bg-amber-500/20 border border-amber-300/40 text-amber-100'
                : 'bg-amber-50 border border-amber-200 text-amber-900'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
