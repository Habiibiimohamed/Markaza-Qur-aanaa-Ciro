import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Headphones,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Language } from '../types';

export interface QuranTrack {
  surahNumber: number;
  nameEn: string;
  nameOm: string;
  nameAr: string;
  ayahs: number;
  revelation: 'Makkah' | 'Madinah';
}

const RECITERS = [
  { id: 'ar.alafasy', label: 'Mishary Rashid Alafasy', style: 'Murattal' },
  { id: 'ar.abdulbasitmurattal', label: 'Abdul Basit Abdus Samad', style: 'Murattal' },
  { id: 'ar.husary', label: 'Mahmoud Khalil Al-Husary', style: 'Teacher Style' },
] as const;

const PLAYLIST: QuranTrack[] = [
  { surahNumber: 1, nameEn: 'Al-Fatihah', nameOm: 'Suuraa Al-Faatihaa', nameAr: 'الفاتحة', ayahs: 7, revelation: 'Makkah' },
  { surahNumber: 18, nameEn: 'Al-Kahf', nameOm: 'Suuraa Al-Kahf', nameAr: 'الكهف', ayahs: 110, revelation: 'Makkah' },
  { surahNumber: 36, nameEn: 'Ya-Sin', nameOm: 'Suuraa Yaasiin', nameAr: 'يس', ayahs: 83, revelation: 'Makkah' },
  { surahNumber: 55, nameEn: 'Ar-Rahman', nameOm: 'Suuraa Ar-Rahmaan', nameAr: 'الرحمن', ayahs: 78, revelation: 'Madinah' },
  { surahNumber: 56, nameEn: "Al-Waqi'ah", nameOm: "Suuraa Al-Waaqi'aa", nameAr: 'الواقعة', ayahs: 96, revelation: 'Makkah' },
  { surahNumber: 67, nameEn: 'Al-Mulk', nameOm: 'Suuraa Al-Mulk', nameAr: 'الملك', ayahs: 30, revelation: 'Makkah' },
  { surahNumber: 78, nameEn: 'An-Naba', nameOm: 'Suuraa An-Naba’', nameAr: 'النبأ', ayahs: 40, revelation: 'Makkah' },
  { surahNumber: 87, nameEn: "Al-A'la", nameOm: "Suuraa Al-A'laa", nameAr: 'الأعلى', ayahs: 19, revelation: 'Makkah' },
  { surahNumber: 93, nameEn: 'Ad-Duhaa', nameOm: 'Suuraa Ad-Duhaa', nameAr: 'الضحى', ayahs: 11, revelation: 'Makkah' },
  { surahNumber: 94, nameEn: 'Ash-Sharh', nameOm: 'Suuraa Ash-Sharh', nameAr: 'الشرح', ayahs: 8, revelation: 'Makkah' },
  { surahNumber: 97, nameEn: 'Al-Qadr', nameOm: 'Suuraa Al-Qadr', nameAr: 'القدر', ayahs: 5, revelation: 'Makkah' },
  { surahNumber: 103, nameEn: 'Al-Asr', nameOm: 'Suuraa Al-Asr', nameAr: 'العصر', ayahs: 3, revelation: 'Makkah' },
  { surahNumber: 108, nameEn: 'Al-Kawthar', nameOm: 'Suuraa Al-Kawsar', nameAr: 'الكوثر', ayahs: 3, revelation: 'Makkah' },
  { surahNumber: 112, nameEn: 'Al-Ikhlas', nameOm: 'Suuraa Al-Ikhlaas', nameAr: 'الإخلاص', ayahs: 4, revelation: 'Makkah' },
  { surahNumber: 113, nameEn: 'Al-Falaq', nameOm: 'Suuraa Al-Falaq', nameAr: 'الفلق', ayahs: 5, revelation: 'Makkah' },
  { surahNumber: 114, nameEn: 'An-Nas', nameOm: 'Suuraa An-Naas', nameAr: 'الناس', ayahs: 6, revelation: 'Makkah' },
];

const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const QuranAudioPlayer: React.FC<{ lang: Language }> = ({ lang }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [reciterId, setReciterId] = useState<string>(RECITERS[0].id);
  const [trackIdx, setTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'one' | 'all'>('all');
  const [search, setSearch] = useState('');
  const [audioError, setAudioError] = useState('');

  const currentTrack = PLAYLIST[trackIdx];
  const currentReciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const streamUrl = `https://cdn.islamic.network/quran/audio-surah/128/${reciterId}/${currentTrack.surahNumber}.mp3`;

  const filteredPlaylist = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PLAYLIST.map((item, idx) => ({ item, idx }));
    return PLAYLIST.map((item, idx) => ({ item, idx })).filter(
      ({ item }) =>
        item.nameEn.toLowerCase().includes(q) ||
        item.nameOm.toLowerCase().includes(q) ||
        item.nameAr.includes(q) ||
        String(item.surahNumber).includes(q)
    );
  }, [search]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed, trackIdx, reciterId]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    setCurrentTime(0);
    setDuration(0);
    setAudioError('');
    el.load();
    if (isPlaying) {
      el.play().catch(() => {
        setIsPlaying(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamUrl]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError('');
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setAudioError(
            lang === 'om'
              ? 'Sagalee banuun hin danda’amne. Interneetii keessan mirkaneessaa ykn irra deebi’aa yaalaa.'
              : 'Unable to start audio playback. Verify your connection and try again.'
          );
        });
    }
  };

  const handleSelectTrack = (index: number) => {
    setTrackIdx(index);
    setIsPlaying(true);
    window.setTimeout(() => {
      audioRef.current?.play().catch(() => setIsPlaying(false));
    }, 60);
  };

  const handlePrev = () => {
    const nextIdx = (trackIdx - 1 + PLAYLIST.length) % PLAYLIST.length;
    handleSelectTrack(nextIdx);
  };

  const handleNext = () => {
    const nextIdx = (trackIdx + 1) % PLAYLIST.length;
    handleSelectTrack(nextIdx);
  };

  const handleEnded = () => {
    if (repeatMode === 'one') {
      const el = audioRef.current;
      if (el) {
        el.currentTime = 0;
        el.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    if (repeatMode === 'all') {
      handleNext();
      return;
    }
    setIsPlaying(false);
  };

  const cycleRepeat = () => {
    setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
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
          setAudioError(
            lang === 'om'
              ? 'Faayila sagalee fe’uun hin danda’amne. Qari’aa biraa filadhaa ykn interneetii mirkaneessaa.'
              : 'Could not stream this recitation right now. Try another reciter or check your connection.'
          );
        }}
      />

      {/* Left Stage: Now Playing & Controls */}
      <div className="lg:col-span-7 flex flex-col justify-between">
        <div className="pattern-royal text-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#E5C97B] flex items-center gap-1.5">
                <Headphones className="w-4 h-4" />
                <span>
                  {lang === 'om' ? 'Taphachiisaa Sagalee Qur’aanaa' : 'Quran Audio Recitation Player'}
                </span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {currentTrack.surahNumber}. {lang === 'om' ? currentTrack.nameOm : currentTrack.nameEn}
              </h2>
              <p className="text-sm text-blue-100/85">
                {currentReciter.label} · {currentTrack.ayahs}{' '}
                {lang === 'om' ? 'Aayata' : 'Ayahs'} · {currentTrack.revelation}
              </p>
            </div>
            <p
              dir="rtl"
              lang="ar"
              className="font-mushaf text-4xl sm:text-5xl text-[#E5C97B] leading-none"
            >
              {currentTrack.nameAr}
            </p>
          </div>

          {/* Reciter selector */}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="quran-reciter" className="text-xs text-blue-100/80 font-medium">
              {lang === 'om' ? 'Qari’aa:' : 'Reciter:'}
            </label>
            <select
              id="quran-reciter"
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-white/10 text-white border border-white/25 focus:outline-none focus:border-[#E5C97B]"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id} className="text-slate-900">
                  {r.label} ({r.style})
                </option>
              ))}
            </select>
            <a
              href={streamUrl}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'om' ? 'MP3 Buufadhu' : 'Download MP3'}</span>
            </a>
          </div>

          {audioError && (
            <div className="p-3 rounded-lg bg-amber-500/20 border border-amber-300/40 text-xs text-amber-100 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{audioError}</span>
            </div>
          )}
        </div>

        {/* Transport Deck */}
        <div className="p-6 sm:p-8 bg-white space-y-6">
          {/* Seek Bar */}
          <div className="space-y-1.5">
            <label htmlFor="quran-seek" className="sr-only">
              Seek playback position
            </label>
            <input
              id="quran-seek"
              type="range"
              min={0}
              max={duration || 0}
              step={0.5}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCurrentTime(val);
                if (audioRef.current) audioRef.current.currentTime = val;
              }}
              className="w-full accent-[#0B2545] cursor-pointer"
            />
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Primary buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeatMode}`}
                title={`Repeat: ${repeatMode}`}
                className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  repeatMode === 'off'
                    ? 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    : 'border-[#C8A44D] bg-[#F8F2E2] text-[#0B2545]'
                }`}
              >
                {repeatMode === 'one' ? (
                  <Repeat1 className="w-4 h-4" />
                ) : (
                  <Repeat className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous Surah"
                className="p-2.5 rounded-lg border border-slate-200 text-[#0B2545] hover:bg-slate-50 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
                className="px-6 py-3 rounded-xl bg-[#0B2545] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#071A33] transition-colors cursor-pointer"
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
                aria-label="Next Surah"
                className="p-2.5 rounded-lg border border-slate-200 text-[#0B2545] hover:bg-slate-50 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <label htmlFor="quran-vol" className="sr-only">
                Volume
              </label>
              <input
                id="quran-vol"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                className="w-20 accent-[#C8A44D] cursor-pointer"
              />
            </div>
          </div>

          {/* Playback Speed Selector */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-600">
              {lang === 'om' ? 'Saffisa Sagalee (Speed)' : 'Playback Speed'}
            </span>
            <div className="inline-flex p-1 bg-[#F2F5F9] rounded-lg gap-1">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums font-semibold rounded-md transition-colors cursor-pointer ${
                    speed === s
                      ? 'bg-[#0B2545] text-[#E5C97B]'
                      : 'text-slate-600 hover:bg-white hover:text-[#0B2545]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Zone: Searchable Playlist */}
      <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 bg-[#F2F5F9]/60 flex flex-col">
        <div className="p-4 border-b border-slate-200 bg-white space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B2545]">
              {lang === 'om' ? 'Tarree Suuraawwanii (Playlist)' : 'Surah Playlist'}
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {PLAYLIST.length} {lang === 'om' ? 'Suuraa' : 'Tracks'}
            </span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'om' ? 'Suuraa barbaadi...' : 'Search surah name or number...'}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-[#F2F5F9] text-sm focus:bg-white focus:border-[#0B2545] focus:outline-none"
            />
          </div>
        </div>
        <div className="flex-1 max-h-[390px] overflow-y-auto divide-y divide-slate-200/70">
          {filteredPlaylist.map(({ item, idx }) => {
            const active = idx === trackIdx;
            return (
              <button
                key={item.surahNumber}
                type="button"
                onClick={() => handleSelectTrack(idx)}
                className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  active ? 'bg-[#0B2545] text-white' : 'hover:bg-white text-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-md font-mono text-xs tabular-nums font-semibold flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#C8A44D] text-[#071A33]' : 'bg-white border border-slate-200 text-[#0B2545]'
                    }`}
                  >
                    {item.surahNumber}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {lang === 'om' ? item.nameOm : item.nameEn}
                    </p>
                    <p className={`text-xs ${active ? 'text-blue-100/80' : 'text-slate-500'}`}>
                      {item.ayahs} {lang === 'om' ? 'Aayata' : 'Ayahs'} · {item.revelation}
                    </p>
                  </div>
                </div>
                <span
                  dir="rtl"
                  lang="ar"
                  className={`font-arabic text-xl shrink-0 ${
                    active ? 'text-[#E5C97B]' : 'text-[#0B2545]'
                  }`}
                >
                  {item.nameAr}
                </span>
              </button>
            );
          })}
          {filteredPlaylist.length === 0 && (
            <p className="p-6 text-center text-xs text-slate-500">
              {lang === 'om' ? 'Suuraan barbaadame hin argamne.' : 'No matching surah found.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
