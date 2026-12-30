import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  Minus,
  Play,
  Plus,
  Printer,
  Upload,
  Volume2,
} from 'lucide-react';
import { Language } from '../types';
import { sanitizeExternalUrl } from '../lib/crypto';
import { QuranAudioWidget } from './QuranAudioWidget';

interface AyahEntry {
  numberInSurah: number;
  textAr: string;
  textEn?: string;
}

interface SurahData {
  number: number;
  nameAr: string;
  nameEn: string;
  revelationType: string;
  ayahs: AyahEntry[];
}

const OFFLINE_SURAH_FALLBACKS: Record<number, SurahData> = {
  1: {
    number: 1,
    nameAr: 'سُورَةُ ٱلْفَاتِحَةِ',
    nameEn: 'Al-Fatihah',
    revelationType: 'Meccan',
    ayahs: [
      { numberInSurah: 1, textAr: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', textEn: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.' },
      { numberInSurah: 2, textAr: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', textEn: '[All] praise is [due] to Allah, Lord of the worlds.' },
      { numberInSurah: 3, textAr: 'الرَّحْمَٰنِ الرَّحِيمِ', textEn: 'The Entirely Merciful, the Especially Merciful.' },
      { numberInSurah: 4, textAr: 'مَالِكِ يَوْمِ الدِّينِ', textEn: 'Sovereign of the Day of Recompense.' },
      { numberInSurah: 5, textAr: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', textEn: 'It is You we worship and You we ask for help.' },
      { numberInSurah: 6, textAr: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', textEn: 'Guide us to the straight path.' },
      { numberInSurah: 7, textAr: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', textEn: 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.' },
    ],
  },
  112: {
    number: 112,
    nameAr: 'سُورَةُ الإِخْلَاصِ',
    nameEn: 'Al-Ikhlas',
    revelationType: 'Meccan',
    ayahs: [
      { numberInSurah: 1, textAr: 'قُلْ هُوَ اللَّهُ أَحَدٌ', textEn: 'Say, "He is Allah, [who is] One,"' },
      { numberInSurah: 2, textAr: 'اللَّهُ الصَّمَدُ', textEn: 'Allah, the Eternal Refuge.' },
      { numberInSurah: 3, textAr: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', textEn: 'He neither begets nor is born,' },
      { numberInSurah: 4, textAr: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ', textEn: 'Nor is there to Him any equivalent.' },
    ],
  },
  113: {
    number: 113,
    nameAr: 'سُورَةُ الفَلَقِ',
    nameEn: 'Al-Falaq',
    revelationType: 'Meccan',
    ayahs: [
      { numberInSurah: 1, textAr: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', textEn: 'Say, "I seek refuge in the Lord of daybreak"' },
      { numberInSurah: 2, textAr: 'مِنْ شَرِّ مَا خَلَقَ', textEn: 'From the evil of that which He created' },
      { numberInSurah: 3, textAr: 'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ', textEn: 'And from the evil of darkness when it settles' },
      { numberInSurah: 4, textAr: 'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', textEn: 'And from the evil of the blowers in knots' },
      { numberInSurah: 5, textAr: 'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ', textEn: 'And from the evil of an envier when he envies.' },
    ],
  },
  114: {
    number: 114,
    nameAr: 'سُورَةُ النَّاسِ',
    nameEn: 'An-Nas',
    revelationType: 'Meccan',
    ayahs: [
      { numberInSurah: 1, textAr: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ', textEn: 'Say, "I seek refuge in the Lord of mankind,"' },
      { numberInSurah: 2, textAr: 'مَلِكِ النَّاسِ', textEn: 'The Sovereign of mankind,' },
      { numberInSurah: 3, textAr: 'إِلَٰهِ النَّاسِ', textEn: 'The God of mankind,' },
      { numberInSurah: 4, textAr: 'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', textEn: 'From the evil of the retreating whisperer,' },
      { numberInSurah: 5, textAr: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ', textEn: 'Who whispers [evil] into the breasts of mankind,' },
      { numberInSurah: 6, textAr: 'مِنَ الْجِنَّةِ وَالنَّاسِ', textEn: 'From among the jinn and mankind.' },
    ],
  },
};

const QUICK_SURAHS = [
  { n: 1, label: 'Al-Fatihah' },
  { n: 2, label: 'Al-Baqarah' },
  { n: 18, label: 'Al-Kahf' },
  { n: 36, label: 'Ya-Sin' },
  { n: 55, label: 'Ar-Rahman' },
  { n: 67, label: 'Al-Mulk' },
  { n: 78, label: 'An-Naba' },
  { n: 112, label: 'Al-Ikhlas' },
  { n: 113, label: 'Al-Falaq' },
  { n: 114, label: 'An-Nas' },
];

const BOOKMARK_KEY = 'markaza_mushaf_bookmark_v1';

export const MushafReader: React.FC<{ lang: Language }> = ({ lang }) => {
  const [tab, setTab] = useState<'text' | 'pdf'>('text');
  const [surahNum, setSurahNum] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BOOKMARK_KEY));
      return saved >= 1 && saved <= 114 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [bookmarked, setBookmarked] = useState<number | null>(() => {
    try {
      const saved = Number(localStorage.getItem(BOOKMARK_KEY));
      return saved >= 1 && saved <= 114 ? saved : null;
    } catch {
      return null;
    }
  });
  const [surah, setSurah] = useState<SurahData | null>(OFFLINE_SURAH_FALLBACKS[1]);
  const [loading, setLoading] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [fontSize, setFontSize] = useState(30);
  const [pdfUrlInput, setPdfUrlInput] = useState(
    'https://qurancomplex.gov.sa/wp-content/uploads/2020/06/QURAN-MADINAH.pdf'
  );
  const [activePdfSrc, setActivePdfSrc] = useState('');
  const [localPdfName, setLocalPdfName] = useState('');
  const [activeAyah, setActiveAyah] = useState(1);
  const [playSignal, setPlaySignal] = useState(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioMode, setAudioMode] = useState<'surah' | 'ayah'>('ayah');

  const handlePlayingStateChange = useCallback(
    (playing: boolean, mode: 'surah' | 'ayah', _surah: number, ayah: number) => {
      setIsAudioPlaying(playing);
      setAudioMode(mode);
      if (mode === 'ayah') setActiveAyah(ayah);
    },
    []
  );

  const handlePlayVerse = (ayahNum: number) => {
    setActiveAyah(ayahNum);
    setPlaySignal((s) => s + 1);
  };

  useEffect(() => {
    if (tab !== 'text') return;
    let cancelled = false;
    setLoading(true);

    fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/editions/quran-uthmani,en.sahih`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        const ar = json?.data?.[0];
        const en = json?.data?.[1];
        if (ar?.ayahs?.length) {
          setSurah({
            number: ar.number,
            nameAr: ar.name,
            nameEn: ar.englishName,
            revelationType: ar.revelationType,
            ayahs: ar.ayahs.map((a: { numberInSurah: number; text: string }, idx: number) => ({
              numberInSurah: a.numberInSurah,
              textAr: a.text,
              textEn: en?.ayahs?.[idx]?.text || '',
            })),
          });
        } else if (OFFLINE_SURAH_FALLBACKS[surahNum]) {
          setSurah(OFFLINE_SURAH_FALLBACKS[surahNum]);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setSurah(OFFLINE_SURAH_FALLBACKS[surahNum] || null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [surahNum, tab]);

  const handleBookmark = () => {
    try {
      localStorage.setItem(BOOKMARK_KEY, String(surahNum));
      setBookmarked(surahNum);
    } catch {
      // ignore storage errors
    }
  };

  const handleLocalPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    setLocalPdfName(file.name);
    setActivePdfSrc(blobUrl);
  };

  const handleLoadPdfUrl = () => {
    const safe = sanitizeExternalUrl(pdfUrlInput.trim());
    if (safe !== '#') {
      setLocalPdfName('');
      setActivePdfSrc(safe);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Header & Mode Switch */}
      <div className="p-5 sm:p-6 bg-[#0B2545] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C8A44D]/40">
        <div>
          <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            <span>{lang === 'om' ? 'Mushafa Qur’aanaa fi PDF' : 'Mushaf Quran Book & PDF Reader'}</span>
          </p>
          <h2 className="font-display text-2xl font-bold text-white mt-0.5">
            {lang === 'om' ? 'Al-Qur’aan Al-Kariim (Uthmani)' : 'The Noble Quran — Uthmani Script'}
          </h2>
        </div>

        <div className="inline-flex p-1 bg-white/10 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setTab('text')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'text' ? 'bg-[#C8A44D] text-[#071A33]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            {lang === 'om' ? 'Dubbisa Mushafaa' : 'Mushaf Reader'}
          </button>
          <button
            type="button"
            onClick={() => setTab('pdf')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'pdf' ? 'bg-[#C8A44D] text-[#071A33]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            {lang === 'om' ? 'Kitaaba PDF Bani' : 'Mushaf PDF Viewer'}
          </button>
        </div>
      </div>

      {/* Built-in Famous Reciters Audio Player (Surah & Verse) */}
      <div className="p-4 sm:px-6 bg-[#F2F5F9] border-b border-slate-200">
        <QuranAudioWidget
          lang={lang}
          variant="docked"
          defaultMode="ayah"
          surahNumber={surahNum}
          ayahNumber={activeAyah}
          playSignal={playSignal}
          onSurahChange={(nextSurah) => {
            setSurahNum(nextSurah);
            setActiveAyah(1);
          }}
          onAyahChange={(nextAyah) => setActiveAyah(nextAyah)}
          onPlayingStateChange={handlePlayingStateChange}
        />
      </div>

      {tab === 'text' && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={surahNum <= 1}
                onClick={() => setSurahNum((n) => Math.max(1, n - 1))}
                aria-label="Previous Surah"
                className="p-2 rounded-lg border border-slate-200 text-[#0B2545] disabled:opacity-40 hover:bg-[#F2F5F9] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <label htmlFor="mushaf-surah-num" className="text-xs font-semibold text-slate-600">
                Surah
              </label>
              <input
                id="mushaf-surah-num"
                type="number"
                min={1}
                max={114}
                value={surahNum}
                onChange={(e) => {
                  const val = Math.min(114, Math.max(1, Number(e.target.value) || 1));
                  setSurahNum(val);
                }}
                className="w-16 px-2 py-1.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-center"
              />
              <button
                type="button"
                disabled={surahNum >= 114}
                onClick={() => setSurahNum((n) => Math.min(114, n + 1))}
                aria-label="Next Surah"
                className="p-2 rounded-lg border border-slate-200 text-[#0B2545] disabled:opacity-40 hover:bg-[#F2F5F9] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(20, s - 4))}
                  aria-label="Decrease Arabic font size"
                  className="p-2 hover:bg-slate-100 text-[#0B2545] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-slate-600">
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(48, s + 4))}
                  aria-label="Increase Arabic font size"
                  className="p-2 hover:bg-slate-100 text-[#0B2545] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  showTranslation
                    ? 'bg-[#F8F2E2] border-[#C8A44D] text-[#0B2545]'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                {showTranslation ? 'EN Translation: On' : 'EN Translation: Off'}
              </button>
              <button
                type="button"
                onClick={handleBookmark}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B2545] hover:bg-[#F2F5F9] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {bookmarked === surahNum ? (
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#A68432]" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                <span>{bookmarked === surahNum ? 'Saved' : 'Bookmark'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Quick Jump Row */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SURAHS.map((qs) => (
              <button
                key={qs.n}
                type="button"
                onClick={() => setSurahNum(qs.n)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  surahNum === qs.n
                    ? 'bg-[#0B2545] text-[#E5C97B]'
                    : 'bg-[#F2F5F9] text-slate-700 hover:bg-slate-200'
                }`}
              >
                {qs.n}. {qs.label}
              </button>
            ))}
          </div>

          {/* Mushaf Page Frame */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#0B2545]" />
              <p className="text-xs font-medium">Loading Surah {surahNum}...</p>
            </div>
          ) : surah ? (
            <div className="max-w-4xl mx-auto rounded-2xl border-2 border-[#C8A44D]/60 bg-[#FFFCF5] p-6 sm:p-10 space-y-6">
              <div className="text-center border-b border-[#C8A44D]/40 pb-5 space-y-1">
                <p dir="rtl" lang="ar" className="font-mushaf text-4xl sm:text-5xl text-[#0B2545]">
                  {surah.nameAr}
                </p>
                <p className="text-xs text-slate-600 font-medium">
                  Surah {surah.number} · {surah.nameEn} · {surah.revelationType} ·{' '}
                  {surah.ayahs.length} Ayahs
                </p>
              </div>

              {surah.number !== 1 && surah.number !== 9 && (
                <p
                  dir="rtl"
                  lang="ar"
                  className="text-center font-mushaf text-3xl text-[#A68432]"
                >
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
              )}

              <div className="space-y-4 divide-y divide-[#C8A44D]/20">
                {surah.ayahs.map((ayah) => {
                  const isActiveVerse =
                    isAudioPlaying && audioMode === 'ayah' && activeAyah === ayah.numberInSurah;
                  return (
                    <div
                      key={ayah.numberInSurah}
                      className={`pt-4 first:pt-2 px-3 py-3 rounded-xl transition-colors space-y-2.5 border ${
                        isActiveVerse
                          ? 'bg-[#F8F2E2]/80 border-[#C8A44D]'
                          : 'bg-transparent border-transparent hover:bg-[#F8F2E2]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handlePlayVerse(ayah.numberInSurah)}
                          aria-label={
                            lang === 'om'
                              ? `Aayata ${ayah.numberInSurah} taphachiisi`
                              : `Play verse ${ayah.numberInSurah}`
                          }
                          title={
                            lang === 'om'
                              ? `Aayata ${ayah.numberInSurah} dhaggeeffadhu`
                              : `Listen to ${surah.number}:${ayah.numberInSurah}`
                          }
                          className={`mt-1.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                            isActiveVerse
                              ? 'bg-[#0B2545] text-[#E5C97B]'
                              : 'bg-white border border-[#C8A44D]/60 text-[#0B2545] hover:bg-[#0B2545] hover:text-[#E5C97B]'
                          }`}
                        >
                          {isActiveVerse ? (
                            <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                          <span className="font-mono tabular-nums">{ayah.numberInSurah}</span>
                        </button>

                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-mushaf text-right text-[#071A33] flex-1"
                          style={{ fontSize: `${fontSize}px` }}
                        >
                          {ayah.textAr}{' '}
                          <span className="inline-flex items-center justify-center w-8 h-8 mx-1 rounded-full border border-[#C8A44D] bg-[#F8F2E2] text-sm font-mono tabular-nums text-[#0B2545] align-middle">
                            {ayah.numberInSurah}
                          </span>
                        </p>
                      </div>
                      {showTranslation && ayah.textEn && (
                        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl pl-12">
                          <span className="font-mono text-xs text-[#A68432] mr-2 tabular-nums">
                            {surah.number}:{ayah.numberInSurah}
                          </span>
                          {ayah.textEn}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-xl bg-[#F2F5F9] text-sm text-slate-600">
              {lang === 'om'
                ? 'Suuraan kun amma interneetii malee hin argamne. Suuraa 1, 112, 113, 114 ykn tab PDF fayyadamaa.'
                : 'Could not load this Surah offline. Try Surah 1, 112, 113, 114 or switch to the Mushaf PDF Viewer tab.'}
            </div>
          )}
        </div>
      )}

      {tab === 'pdf' && (
        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-7 space-y-1">
              <label htmlFor="mushaf-pdf-url" className="block text-xs font-semibold text-slate-700">
                {lang === 'om' ? 'Liinkii Mushaf PDF (Official PDF URL)' : 'Mushaf PDF URL'}
              </label>
              <input
                id="mushaf-pdf-url"
                type="url"
                value={pdfUrlInput}
                onChange={(e) => setPdfUrlInput(e.target.value)}
                placeholder="https://example.org/mushaf.pdf"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0B2545] focus:outline-none"
              />
            </div>
            <div className="md:col-span-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadPdfUrl}
                className="px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{lang === 'om' ? 'PDF Bani' : 'Open URL'}</span>
              </button>
              <label className="px-4 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{lang === 'om' ? 'Faayila PDF Olkaa’i' : 'Open Local PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleLocalPdf}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {activePdfSrc ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-medium truncate">
                  {localPdfName || activePdfSrc}
                </span>
                <a
                  href={activePdfSrc}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0B2545] hover:text-[#A68432] shrink-0"
                >
                  Open in new tab <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <iframe
                src={activePdfSrc}
                title="Mushaf Quran PDF Viewer"
                className="w-full h-[640px] rounded-xl border border-slate-200 bg-slate-100"
              />
            </div>
          ) : (
            <div className="p-10 rounded-xl border border-dashed border-slate-300 bg-[#F2F5F9]/60 text-center space-y-3">
              <FileText className="w-10 h-10 text-[#0B2545]/40 mx-auto" />
              <p className="text-sm font-semibold text-[#0B2545]">
                {lang === 'om'
                  ? 'Mushafa PDF keessan kompiitara ykn liinkii irraa banaa.'
                  : 'Load your Mushaf PDF from your device or an authorized URL.'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {lang === 'om'
                  ? 'Ykn tab “Dubbisa Mushafaa” deemuun Suuraawwan 114 hunda afaan Arabaa Uthmaniin dubbisaa.'
                  : 'You can also switch to the Mushaf Reader tab to read all 114 Surahs directly in crisp Uthmani script.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
