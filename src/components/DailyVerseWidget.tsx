import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Volume2,
} from 'lucide-react';
import {
  DAILY_QURAN_VERSES,
  getHafsAudioUrl,
  HAFS_RECITERS,
} from '../data/dailyVerses';
import { formatTriCalendarDate } from '../data/multiTenantData';
import { Language } from '../types';
import { SocialShareButton } from './SocialShareButton';

function getTodayVerseIndex(): number {
  const now = new Date();
  const startOfYear = Date.UTC(now.getFullYear(), 0, 0);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfYear = Math.floor((todayUtc - startOfYear) / 86_400_000);
  return dayOfYear % DAILY_QURAN_VERSES.length;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

export const DailyVerseWidget: React.FC<{ lang: Language }> = ({ lang }) => {
  const todayIndex = getTodayVerseIndex();
  const [index, setIndex] = useState<number>(todayIndex);
  const [copied, setCopied] = useState(false);
  const todayDates = formatTriCalendarDate(new Date().toISOString().slice(0, 10));
  const isToday = index === todayIndex;

  // Audio player state (Qira'at Hafs 'an 'Asim)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [reciterId, setReciterId] = useState<string>(HAFS_RECITERS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [loop, setLoop] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const verse = DAILY_QURAN_VERSES[index] || DAILY_QURAN_VERSES[0];
  const audioUrl = getHafsAudioUrl(reciterId, verse.surah, verse.ayah);
  const activeReciter = HAFS_RECITERS.find((r) => r.id === reciterId) || HAFS_RECITERS[0];

  // Reset audio state whenever the verse or reciter changes
  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
      el.load();
    }
    setIsPlaying(false);
    setIsLoading(false);
    setAudioError(false);
    setCurrentTime(0);
    setDuration(0);
  }, [audioUrl]);

  // Apply playback rate changes smoothly
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;

    if (isPlaying) {
      el.pause();
      return;
    }

    setAudioError(false);
    setIsLoading(true);
    try {
      el.playbackRate = playbackRate;
      await el.play();
    } catch {
      setIsLoading(false);
      setIsPlaying(false);
      setAudioError(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    const targetTime = Number(e.target.value);
    if (!el || !Number.isFinite(targetTime)) return;
    el.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(playbackRate as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
  };

  const handlePrev = () => {
    setIndex((i) => (i - 1 + DAILY_QURAN_VERSES.length) % DAILY_QURAN_VERSES.length);
    setCopied(false);
  };

  const handleNext = () => {
    setIndex((i) => (i + 1) % DAILY_QURAN_VERSES.length);
    setCopied(false);
  };

  const handleNextRandom = () => {
    if (DAILY_QURAN_VERSES.length <= 1) return;
    let next = index;
    while (next === index) {
      next = Math.floor(Math.random() * DAILY_QURAN_VERSES.length);
    }
    setIndex(next);
    setCopied(false);
  };

  const handleToday = () => {
    setIndex(todayIndex);
    setCopied(false);
  };

  const handleCopy = async () => {
    const text = `${verse.arabic}\n\n${verse.translationOm}\n${verse.translationEn}\n— ${verse.surahEn} (${verse.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section className="py-12 lg:py-16 bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-[#C8A44D]/40 bg-gradient-to-b from-[#F8F2E2]/50 via-white to-[#F2F5F9]/60 p-6 sm:p-10 shadow-sm">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#C8A44D]/25">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] tabular-nums">
                <BookOpen className="w-4 h-4 text-[#A68432]" />
                <span className="font-semibold text-[#A68432]">
                  {isToday
                    ? lang === 'om'
                      ? "Aayaa Guyyaa Har'aa"
                      : 'Ayah of the Day'
                    : lang === 'om'
                      ? 'Aayaa Filatame'
                      : 'Featured Ayah'}
                </span>
                <span aria-hidden="true" className="text-[#C8A44D]">·</span>
                <span>{todayDates.hijri}</span>
                <span aria-hidden="true" className="text-[#C8A44D]">·</span>
                <span>
                  {lang === 'om' ? verse.surahOm : verse.surahEn} ({verse.reference})
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2545]">
                {lang === 'om'
                  ? "Aayaa Qur'aanaa Guyyaa Har'aa"
                  : 'Daily Quran Ayah of the Day'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-gray-300 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={lang === 'om' ? 'Aayaa duraanii' : 'Previous ayah'}
                  className="p-2 text-[#374151] hover:bg-[#F2F5F9] hover:text-[#0B2545] transition-colors min-h-[38px] min-w-[36px] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 text-xs font-mono tabular-nums text-[#6B7280] border-x border-gray-200 select-none">
                  {index + 1}/{DAILY_QURAN_VERSES.length}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={lang === 'om' ? 'Aayaa itti aanu' : 'Next ayah'}
                  className="p-2 text-[#374151] hover:bg-[#F2F5F9] hover:text-[#0B2545] transition-colors min-h-[38px] min-w-[36px] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {!isToday && (
                <button
                  type="button"
                  onClick={handleToday}
                  className="px-3 py-2 rounded-lg border border-[#C8A44D]/60 bg-[#F8F2E2] text-xs font-semibold text-[#0B2545] hover:bg-[#f0e5c8] transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
                >
                  {lang === 'om' ? "Kan Har'aa" : "Today's Ayah"}
                </button>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-medium text-[#374151] hover:border-[#0B2545] hover:text-[#0B2545] transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#16803C]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copied
                    ? lang === 'om'
                      ? 'Waraabame'
                      : 'Copied'
                    : lang === 'om'
                      ? 'Waraabi'
                      : 'Copy'}
                </span>
              </button>
              <SocialShareButton
                lang={lang}
                title={`${lang === 'om' ? verse.surahOm : verse.surahEn} (${verse.reference})`}
                text={`${verse.arabic}\n\n${verse.translationOm}\n${verse.translationEn}`}
                url={`${window.location.origin}${window.location.pathname}#/`}
              />
              <button
                type="button"
                onClick={handleNextRandom}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{lang === 'om' ? 'Aayaa Biroo' : 'Another Ayah'}</span>
              </button>
            </div>
          </div>

          {/* Verse Display */}
          <div className="pt-8 space-y-6">
            <p
              dir="rtl"
              lang="ar"
              className="font-mushaf text-2xl sm:text-3xl lg:text-4xl text-[#0B2545] leading-[2.25] text-center"
            >
              {verse.arabic}
            </p>

            <div className="h-px w-24 mx-auto bg-[#C8A44D]/65" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
              <div className="space-y-1.5 rounded-xl bg-[#F8F2E2]/55 border border-[#C8A44D]/25 p-4">
                <p className="text-xs font-semibold text-[#A68432]">
                  {lang === 'om' ? 'Hiika Afaan Oromoo' : 'Afaan Oromoo Translation'}
                </p>
                <p className="text-[16px] font-medium text-[#0B2545] leading-relaxed">
                  “{verse.translationOm}”
                </p>
              </div>
              <div className="space-y-1.5 rounded-xl bg-[#F2F5F9]/75 border border-slate-200/80 p-4">
                <p className="text-xs font-semibold text-[#6B7280]">English Translation</p>
                <p className="text-[15px] text-[#374151] leading-relaxed">
                  “{verse.translationEn}”
                </p>
              </div>
            </div>

            {/* Qira'at Hafs Audio Recitation Player */}
            <div className="mt-4 rounded-xl bg-[#0B2545] text-white border border-[#C8A44D]/35 p-4 sm:p-5">
              <audio
                ref={audioRef}
                src={audioUrl}
                preload="none"
                loop={loop}
                onPlaying={() => {
                  setIsPlaying(true);
                  setIsLoading(false);
                  setAudioError(false);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                  if (!loop) {
                    setIsPlaying(false);
                    setCurrentTime(0);
                  }
                }}
                onWaiting={() => setIsLoading(true)}
                onCanPlay={() => setIsLoading(false)}
                onLoadedMetadata={(e) => {
                  setDuration(e.currentTarget.duration || 0);
                }}
                onTimeUpdate={(e) => {
                  setCurrentTime(e.currentTarget.currentTime || 0);
                }}
                onError={() => {
                  setIsLoading(false);
                  setIsPlaying(false);
                  setAudioError(true);
                }}
              />

              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Play / Pause & Label */}
                <div className="flex items-center gap-3.5 shrink-0">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={
                      isPlaying
                        ? lang === 'om'
                          ? 'Sagalee dhaabi'
                          : 'Pause recitation'
                        : lang === 'om'
                          ? 'Qiraa’a Hafs dhaggeeffadhu'
                          : "Play Qira'at Hafs recitation"
                    }
                    className="w-11 h-11 rounded-full bg-[#C8A44D] text-[#071A33] hover:bg-[#d8b762] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  >
                    {isLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E5C97B]">
                      <Headphones className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'om'
                          ? "Qiraa'a Hafs 'an 'Aasim"
                          : "Qira'at Hafs 'an 'Asim"}
                      </span>
                    </div>
                    <p className="text-xs text-blue-100/80 mt-0.5">
                      {activeReciter.nameEn}
                    </p>
                  </div>
                </div>

                {/* Progress Bar & Time */}
                <div className="flex-1 flex items-center gap-3 min-w-0">
                  <span className="text-xs text-blue-100/85 tabular-nums w-9 text-right shrink-0">
                    {formatTime(currentTime)}
                  </span>
                  <div className="relative flex-1 flex items-center">
                    <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full bg-[#C8A44D] transition-all duration-100"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.1}
                      value={duration ? currentTime : 0}
                      onChange={handleSeek}
                      disabled={!duration}
                      aria-label={lang === 'om' ? 'Bakka sagalee jijjiiri' : 'Seek recitation audio'}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>
                  <span className="text-xs text-blue-100/85 tabular-nums w-9 shrink-0">
                    {formatTime(duration)}
                  </span>
                </div>

                {/* Controls: Speed, Loop, Reciter Selector */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    title={lang === 'om' ? 'Saffisa sagalee' : 'Playback speed'}
                    className="px-2.5 py-2 rounded-lg border border-white/20 text-xs font-semibold text-blue-50 hover:border-[#C8A44D] hover:text-[#E5C97B] transition-colors tabular-nums min-h-[38px] cursor-pointer"
                  >
                    {playbackRate}x
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoop((v) => !v)}
                    aria-pressed={loop}
                    title={lang === 'om' ? 'Irra deebi’ii taphachiisi' : 'Repeat verse'}
                    className={`p-2 rounded-lg border transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer ${
                      loop
                        ? 'border-[#C8A44D] bg-[#C8A44D]/20 text-[#E5C97B]'
                        : 'border-white/20 text-blue-100/80 hover:border-[#C8A44D] hover:text-[#E5C97B]'
                    }`}
                  >
                    <Repeat className="w-4 h-4" />
                  </button>

                  <div className="relative flex items-center">
                    <Volume2 className="w-3.5 h-3.5 text-[#E5C97B] absolute left-2.5 pointer-events-none" />
                    <select
                      value={reciterId}
                      onChange={(e) => setReciterId(e.target.value)}
                      aria-label={lang === 'om' ? 'Qaarii filadhu' : 'Select Hafs reciter'}
                      className="pl-8 pr-3 py-2 rounded-lg border border-white/20 bg-[#071A33] text-xs font-medium text-white focus:border-[#C8A44D] focus:outline-none min-h-[38px] cursor-pointer"
                    >
                      {HAFS_RECITERS.map((reciter) => (
                        <option key={reciter.id} value={reciter.id}>
                          {reciter.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {audioError && (
                <div className="mt-3 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {lang === 'om'
                      ? 'Sagalee fe’uu hin dandeenye. Interneetii keessan mirkaneessaa irra deebi’aa yaalaa.'
                      : 'Unable to load recitation audio right now. Check your connection and try again.'}
                  </span>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="underline font-semibold hover:text-white cursor-pointer"
                  >
                    {lang === 'om' ? 'Irra Deebi’i' : 'Retry'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
