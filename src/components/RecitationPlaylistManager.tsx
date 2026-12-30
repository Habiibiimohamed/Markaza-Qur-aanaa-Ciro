import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { Language } from '../types';
import {
  ALL_SURAHS_META,
  FAMOUS_RECITERS,
  getAyahAudioUrl,
  getSurahMeta,
} from '../data/quranReciters';

export interface PlaylistVerseItem {
  id: string;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  repeats: number; // 1..20 or 0 for infinite
  note?: string;
}

export interface RecitationPlaylist {
  id: string;
  name: string;
  items: PlaylistVerseItem[];
}

const STORAGE_KEY = 'markaza_recitation_playlists_v1';

const DEFAULT_PLAYLISTS: RecitationPlaylist[] = [
  {
    id: 'pl-quls',
    name: 'Daily Protection (3 Quls)',
    items: [
      { id: 'it-112', surahNumber: 112, startAyah: 1, endAyah: 4, repeats: 3, note: 'Morning & evening' },
      { id: 'it-113', surahNumber: 113, startAyah: 1, endAyah: 5, repeats: 3, note: 'Seeking refuge' },
      { id: 'it-114', surahNumber: 114, startAyah: 1, endAyah: 6, repeats: 3, note: 'Protection from whispers' },
    ],
  },
  {
    id: 'pl-ease',
    name: 'Heart & Ease Verses',
    items: [
      { id: 'it-94', surahNumber: 94, startAyah: 5, endAyah: 6, repeats: 5, note: 'With hardship comes ease' },
      { id: 'it-2-286', surahNumber: 2, startAyah: 286, endAyah: 286, repeats: 3, note: 'Du’a at end of Al-Baqarah' },
      { id: 'it-13-28', surahNumber: 13, startAyah: 28, endAyah: 28, repeats: 5, note: 'Remembrance brings peace' },
    ],
  },
  {
    id: 'pl-hifz',
    name: 'Al-Fatihah & Al-Mulk Practice',
    items: [
      { id: 'it-1', surahNumber: 1, startAyah: 1, endAyah: 7, repeats: 2, note: 'Tajweed tartil check' },
      { id: 'it-67', surahNumber: 67, startAyah: 1, endAyah: 5, repeats: 3, note: 'Nightly Hifz opener' },
    ],
  },
];

function loadPlaylists(): RecitationPlaylist[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RecitationPlaylist[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PLAYLISTS;
}

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export const RecitationPlaylistManager: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOm = lang === 'om';
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [playlists, setPlaylists] = useState<RecitationPlaylist[]>(loadPlaylists);
  const [activePlaylistId, setActivePlaylistId] = useState<string>(() => loadPlaylists()[0]?.id || 'pl-quls');
  const [reciterId, setReciterId] = useState<string>(FAMOUS_RECITERS[1].id); // Al-Husary teacher style default
  const [speed, setSpeed] = useState<number>(1);
  const [loopPlaylist, setLoopPlaylist] = useState<boolean>(true);

  // Playback cursor
  const [itemIdx, setItemIdx] = useState(0);
  const [currentAyah, setCurrentAyah] = useState<number>(1);
  const [currentRepeat, setCurrentRepeat] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [verseTextAr, setVerseTextAr] = useState('');
  const [notice, setNotice] = useState('');

  // Create playlist UI
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showNewPlaylist, setShowNewPlaylist] = useState(false);

  // Add verse UI
  const [addSurah, setAddSurah] = useState(1);
  const [addStart, setAddStart] = useState(1);
  const [addEnd, setAddEnd] = useState(3);
  const [addRepeats, setAddRepeats] = useState(3);
  const [addNote, setAddNote] = useState('');

  const persist = (next: RecitationPlaylist[]) => {
    setPlaylists(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) || playlists[0],
    [playlists, activePlaylistId]
  );
  const items = activePlaylist?.items || [];
  const activeItem = items[itemIdx] || items[0] || null;
  const reciter = FAMOUS_RECITERS.find((r) => r.id === reciterId) || FAMOUS_RECITERS[0];

  const effectiveSurah = activeItem?.surahNumber || 1;
  const effectiveAyah = activeItem
    ? Math.max(activeItem.startAyah, Math.min(activeItem.endAyah, currentAyah))
    : 1;
  const activeSurahMeta = getSurahMeta(effectiveSurah);
  const streamUrl = getAyahAudioUrl(reciter, effectiveSurah, effectiveAyah);

  // Sync ayah when active item changes
  useEffect(() => {
    if (activeItem) {
      setCurrentAyah(activeItem.startAyah);
      setCurrentRepeat(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlaylistId, itemIdx, activeItem?.id]);

  // Fetch Arabic Uthmani text of currently playing ayah for memorization follow-along
  useEffect(() => {
    if (!activeItem) {
      setVerseTextAr('');
      return;
    }
    let cancelled = false;
    fetch(`https://api.alquran.cloud/v1/ayah/${effectiveSurah}:${effectiveAyah}/quran-uthmani`)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && j?.data?.text) {
          setVerseTextAr(j.data.text);
        }
      })
      .catch(() => {
        if (!cancelled) setVerseTextAr('');
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSurah, effectiveAyah, activeItem]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed, streamUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !activeItem) return;
    el.load();
    if (isPlaying) {
      el.play().catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamUrl]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2800);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !activeItem) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleEnded = () => {
    if (!activeItem) return;
    // Infinite repeat on single verse
    if (activeItem.repeats === 0) {
      const el = audioRef.current;
      if (el) {
        el.currentTime = 0;
        el.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    // Still repeating current ayah
    if (currentRepeat < activeItem.repeats) {
      setCurrentRepeat((r) => r + 1);
      const el = audioRef.current;
      if (el) {
        el.currentTime = 0;
        el.play().catch(() => setIsPlaying(false));
      }
      return;
    }
    // Next ayah within range
    if (effectiveAyah < activeItem.endAyah) {
      setCurrentRepeat(1);
      setCurrentAyah(effectiveAyah + 1);
      return;
    }
    // Next item in playlist
    if (itemIdx + 1 < items.length) {
      setItemIdx(itemIdx + 1);
      setCurrentRepeat(1);
      return;
    }
    if (loopPlaylist && items.length > 0) {
      setItemIdx(0);
      setCurrentAyah(items[0].startAyah);
      setCurrentRepeat(1);
      return;
    }
    setIsPlaying(false);
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlaylistName.trim();
    if (!name) return;
    const pl: RecitationPlaylist = { id: `pl-${Date.now()}`, name, items: [] };
    persist([...playlists, pl]);
    setActivePlaylistId(pl.id);
    setItemIdx(0);
    setNewPlaylistName('');
    setShowNewPlaylist(false);
    flash(isOm ? `Tarreen “${name}” uumameera.` : `Playlist "${name}" created.`);
  };

  const handleDeletePlaylist = (id: string) => {
    if (playlists.length <= 1) return;
    const next = playlists.filter((p) => p.id !== id);
    persist(next);
    setActivePlaylistId(next[0].id);
    setItemIdx(0);
    setIsPlaying(false);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlaylist) return;
    const meta = getSurahMeta(addSurah);
    const start = Math.max(1, Math.min(meta.ayahs, Number(addStart) || 1));
    const end = Math.max(start, Math.min(meta.ayahs, Number(addEnd) || start));
    const newItem: PlaylistVerseItem = {
      id: `it-${Date.now()}`,
      surahNumber: meta.number,
      startAyah: start,
      endAyah: end,
      repeats: Number(addRepeats),
      note: addNote.trim() || undefined,
    };
    const next = playlists.map((p) =>
      p.id === activePlaylist.id ? { ...p, items: [...p.items, newItem] } : p
    );
    persist(next);
    setAddNote('');
    flash(isOm ? `${meta.nameEn} (${start}–${end}) dabalameera.` : `Added ${meta.nameEn} (${start}–${end}).`);
  };

  const handleMoveItem = (index: number, delta: -1 | 1) => {
    if (!activePlaylist) return;
    const target = index + delta;
    if (target < 0 || target >= activePlaylist.items.length) return;
    const copy = [...activePlaylist.items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    persist(playlists.map((p) => (p.id === activePlaylist.id ? { ...p, items: copy } : p)));
    if (itemIdx === index) setItemIdx(target);
  };

  const handleRemoveItem = (id: string) => {
    if (!activePlaylist) return;
    const copy = activePlaylist.items.filter((it) => it.id !== id);
    persist(playlists.map((p) => (p.id === activePlaylist.id ? { ...p, items: copy } : p)));
    setItemIdx(0);
    setIsPlaying(false);
  };

  const addSurahMeta = getSurahMeta(addSurah);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      <audio
        ref={audioRef}
        src={streamUrl}
        preload="metadata"
        onEnded={handleEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Header */}
      <div className="pattern-royal text-white p-5 sm:p-6 border-b border-[#C8A44D]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
            <ListMusic className="w-4 h-4" />
            <span>
              {isOm ? 'Bulchiinsa Tarree Sagalee Hifzii' : 'Quranic Recitation Playlist Manager'}
            </span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
            {activePlaylist?.name || 'My Hifz Playlist'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/85">
            {isOm
              ? 'Aayataawwan jaallattan walitti qabaa, irra deddeebiin (loop) shaakalaa.'
              : 'Curate favorite Surah verse ranges and loop each ayah with famous reciters for memorization.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewPlaylist((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] cursor-pointer self-start lg:self-center shrink-0"
        >
          <FolderPlus className="w-4 h-4" />
          <span>{isOm ? 'Tarree Haaraa Uumi' : 'New Playlist'}</span>
        </button>
      </div>

      {notice && (
        <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-800">
          ✓ {notice}
        </div>
      )}

      {/* New Playlist Form */}
      {showNewPlaylist && (
        <form
          onSubmit={handleCreatePlaylist}
          className="p-4 bg-[#FFFCF5] border-b border-[#C8A44D]/40 flex flex-wrap gap-2 items-center"
        >
          <input
            type="text"
            required
            maxLength={60}
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder={isOm ? 'Maqaa tarree haaraa...' : 'Playlist name (e.g. Juz Amma Drill)...'}
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer"
          >
            {isOm ? 'Uumi' : 'Create'}
          </button>
        </form>
      )}

      {/* Playlist Pills Bar */}
      <div className="px-5 py-3 bg-[#F2F5F9]/70 border-b border-slate-200 flex flex-wrap items-center gap-2">
        {playlists.map((pl) => {
          const active = pl.id === activePlaylist?.id;
          return (
            <div key={pl.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => {
                  setActivePlaylistId(pl.id);
                  setItemIdx(0);
                  setIsPlaying(false);
                }}
                className={`px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  playlists.length > 1 ? 'rounded-l-lg' : 'rounded-lg'
                } ${
                  active
                    ? 'bg-[#0B2545] text-[#E5C97B]'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pl.name} ({pl.items.length})
              </button>
              {playlists.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeletePlaylist(pl.id)}
                  aria-label={`Delete ${pl.name}`}
                  className={`px-1.5 py-1.5 rounded-r-lg border-l border-slate-300/40 text-xs cursor-pointer ${
                    active ? 'bg-[#071A33] text-blue-100 hover:text-rose-300' : 'bg-white border border-slate-200 text-slate-400 hover:text-rose-600'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Verse Player */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-5 rounded-2xl bg-[#FFFCF5] border-2 border-[#C8A44D]/60 space-y-4">
            {activeItem ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#A68432]">
                      {isOm ? 'Amma Taphachaa Jira' : 'Now Looping'}
                    </p>
                    <h3 className="text-lg font-bold text-[#0B2545]">
                      {activeSurahMeta.number}. {activeSurahMeta.nameEn} · {isOm ? 'Aayata' : 'Ayah'}{' '}
                      <span className="font-mono tabular-nums">{effectiveAyah}</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      {reciter.nameEn} ·{' '}
                      {activeItem.repeats === 0
                        ? isOm
                          ? 'Irra deebii daangaa malee (∞)'
                          : 'Infinite Loop (∞)'
                        : `${isOm ? 'Marsaa' : 'Repeat'} ${currentRepeat} / ${activeItem.repeats}`}
                    </p>
                  </div>
                  <p dir="rtl" lang="ar" className="font-mushaf text-3xl text-[#0B2545]">
                    {activeSurahMeta.nameAr}
                  </p>
                </div>

                {verseTextAr && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-mushaf text-2xl sm:text-3xl text-right text-[#071A33] leading-loose p-3 rounded-xl bg-white border border-[#C8A44D]/30"
                  >
                    {verseTextAr}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setItemIdx((i) => Math.max(0, i - 1));
                        setCurrentRepeat(1);
                      }}
                      className="p-2 rounded-lg border border-slate-300 bg-white text-[#0B2545] cursor-pointer"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#071A33] cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-[#E5C97B]" />}
                      <span>{isPlaying ? (isOm ? 'Dhaabi' : 'Pause') : isOm ? 'Taphachiisi' : 'Play Loop'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (effectiveAyah < activeItem.endAyah) {
                          setCurrentAyah(effectiveAyah + 1);
                        } else if (itemIdx + 1 < items.length) {
                          setItemIdx(itemIdx + 1);
                        }
                        setCurrentRepeat(1);
                      }}
                      className="p-2 rounded-lg border border-slate-300 bg-white text-[#0B2545] cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoopPlaylist((v) => !v)}
                      title="Loop entire playlist"
                      className={`p-2 rounded-lg border cursor-pointer ${
                        loopPlaylist
                          ? 'bg-[#C8A44D]/25 border-[#C8A44D] text-[#0B2545]'
                          : 'bg-white border-slate-300 text-slate-500'
                      }`}
                    >
                      <Repeat className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Reciter"
                      value={reciterId}
                      onChange={(e) => setReciterId(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                    >
                      {FAMOUS_RECITERS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.nameEn}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Speed"
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-mono font-bold"
                    >
                      {SPEEDS.map((s) => (
                        <option key={s} value={s}>
                          {s}x
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isOm
                  ? 'Tarreen kun duwwaa dha. Gadiitiin aayataalee dabalaa.'
                  : 'This playlist is empty. Add your favorite Surah verse ranges below.'}
              </p>
            )}
          </div>

          {/* Add Verse Form */}
          <form onSubmit={handleAddItem} className="p-4 rounded-xl bg-[#F2F5F9]/70 border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-[#0B2545] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#C8A44D]" />
              <span>{isOm ? 'Aayata ykn Suuraa Tarreetti Dabali' : 'Add Surah Verse Range'}</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
              <div className="col-span-2 sm:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isOm ? 'Suuraa' : 'Surah'}
                </label>
                <select
                  value={addSurah}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    const meta = getSurahMeta(num);
                    setAddSurah(num);
                    setAddStart(1);
                    setAddEnd(Math.min(5, meta.ayahs));
                  }}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                >
                  {ALL_SURAHS_META.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.nameEn} ({s.ayahs})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">From</label>
                <input
                  type="number"
                  min={1}
                  max={addSurahMeta.ayahs}
                  value={addStart}
                  onChange={(e) => setAddStart(Number(e.target.value) || 1)}
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">To</label>
                <input
                  type="number"
                  min={addStart}
                  max={addSurahMeta.ayahs}
                  value={addEnd}
                  onChange={(e) => setAddEnd(Number(e.target.value) || addStart)}
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                />
              </div>
              <div className="col-span-2 sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {isOm ? 'Irra deebii' : 'Repeat / Ayah'}
                </label>
                <select
                  value={addRepeats}
                  onChange={(e) => setAddRepeats(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                >
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={3}>3x</option>
                  <option value={5}>5x</option>
                  <option value={7}>7x</option>
                  <option value={10}>10x</option>
                  <option value={0}>∞ Loop</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={addNote}
                onChange={(e) => setAddNote(e.target.value)}
                placeholder={isOm ? 'Yaadannoo Hifzii...' : 'Optional memorization note...'}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer shrink-0"
              >
                {isOm ? 'Dabali' : 'Add'}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Playlist Queue */}
        <div className="lg:col-span-6 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-bold text-[#0B2545]">
              {isOm ? 'Tartiiba Aayataalee (Queue)' : 'Curated Verse Queue'}
            </h3>
            <span className="font-mono text-slate-500">
              {items.length} {isOm ? 'kutaalee' : 'items'}
            </span>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden max-h-[420px] overflow-y-auto">
            {items.map((it, idx) => {
              const meta = getSurahMeta(it.surahNumber);
              const isSelected = idx === itemIdx;
              return (
                <div
                  key={it.id}
                  className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isSelected ? 'bg-[#0B2545] text-white' : 'bg-white hover:bg-slate-50 text-[#0B2545]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setItemIdx(idx);
                      setCurrentAyah(it.startAyah);
                      setCurrentRepeat(1);
                      setIsPlaying(true);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-[#C8A44D] text-[#071A33]' : 'bg-[#F2F5F9] text-[#0B2545]'
                      }`}
                    >
                      {it.surahNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {meta.nameEn}{' '}
                        <span className={`font-mono text-xs ${isSelected ? 'text-[#E5C97B]' : 'text-[#A68432]'}`}>
                          {it.startAyah === it.endAyah ? `:${it.startAyah}` : `:${it.startAyah}–${it.endAyah}`}
                        </span>
                      </p>
                      <p className={`text-[11px] truncate ${isSelected ? 'text-blue-100/80' : 'text-slate-500'}`}>
                        {it.repeats === 0 ? '∞ Loop' : `${it.repeats}x repeat`}
                        {it.note ? ` · ${it.note}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveItem(idx, -1)}
                      aria-label="Move up"
                      className="p-1 rounded disabled:opacity-30 cursor-pointer hover:bg-white/10"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => handleMoveItem(idx, 1)}
                      aria-label="Move down"
                      className="p-1 rounded disabled:opacity-30 cursor-pointer hover:bg-white/10"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(it.id)}
                      aria-label="Remove item"
                      className={`p-1 rounded cursor-pointer ${
                        isSelected ? 'text-blue-100 hover:text-rose-300' : 'text-slate-400 hover:text-rose-600'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {items.length === 0 && (
              <p className="p-6 text-center text-xs text-slate-500">
                {isOm ? 'Aayataalee itti dabalaa.' : 'Add verses using the form on the left.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
