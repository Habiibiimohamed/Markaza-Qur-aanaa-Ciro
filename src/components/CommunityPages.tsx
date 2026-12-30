import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Search,
  X,
} from 'lucide-react';
import {
  AchievementCategory,
  AchievementItem,
  GalleryCategory,
  GalleryItem,
  Language,
  NewsArticle,
  PageRoute,
  TeacherItem,
} from '../types';
import { t, UI_COPY } from '../data/translations';
import { EditorialTileArt } from './GeometricArt';
import { PageBanner } from './Layout';
import { SocialShareButton } from './SocialShareButton';

export const TeachersPage: React.FC<{
  lang: Language;
  teachers: TeacherItem[];
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, teachers, navigate }) => (
  <div>
    <PageBanner
      lang={lang}
      title={t(UI_COPY.nav.teachers, lang)}
      subtitle={
        lang === 'om'
          ? 'Barsiisota fi ogummaa isaanii kan hayyama bulchiinsaatiin mirkanaa’an.'
          : 'Approved faculty profiles, qualifications, and teaching subjects.'
      }
      crumbLabel={t(UI_COPY.nav.teachers, lang)}
      arabicAccent="المدرسون"
      navigate={navigate}
    />

    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {teachers.map((teacher, idx) => (
        <article
          key={teacher.id}
          onClick={() => navigate('teacher-detail', teacher.id)}
          className="group bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0B2545]/40 hover:shadow-md transition-all cursor-pointer"
        >
          <div>
            <EditorialTileArt
              arabic="أستاذ"
              label={teacher.fullName}
              variant={idx % 2 === 0 ? 'emerald' : 'gold-tint'}
              className="aspect-[16/9] rounded-none"
            />
            <div className="p-6 space-y-2.5">
              <p className="text-xs text-[#6B7280]">
                {lang === 'om' ? teacher.roleOm : teacher.roleEn}
              </p>
              <h2 className="text-lg font-bold text-[#1F2937] group-hover:text-[#0B2545]">
                {teacher.fullName}
              </h2>
              <p className="text-sm text-[#4B5563]">{teacher.subjects}</p>
              <p className="text-xs text-[#6B7280]">
                {teacher.qualifications} · {lang === 'om' ? teacher.experienceOm : teacher.experienceEn}
              </p>
            </div>
          </div>
          <div className="px-6 pb-5 pt-3 border-t border-gray-100 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5">
            <span>{lang === 'om' ? 'Seenaa Barsiisaa' : 'View Profile'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </article>
      ))}
    </div>
  </div>
);

export const TeacherDetailPage: React.FC<{
  lang: Language;
  teacher: TeacherItem;
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, teacher, navigate }) => (
  <div>
    <PageBanner
      lang={lang}
      title={teacher.fullName}
      subtitle={lang === 'om' ? teacher.roleOm : teacher.roleEn}
      crumbLabel={teacher.fullName}
      arabicAccent="سيرة الأستاذ"
      navigate={navigate}
    />
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <button
        type="button"
        onClick={() => navigate('teachers')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545] hover:text-[#A68432] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'om' ? 'Gara Barsiisotaatti Deebi’i' : 'Back to Teachers'}</span>
      </button>

      <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-6">
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-gray-100 text-sm">
          <div>
            <dt className="text-xs text-[#6B7280]">{lang === 'om' ? 'Ragaa' : 'Qualifications'}</dt>
            <dd className="font-medium text-[#1F2937] mt-1">{teacher.qualifications}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B7280]">{lang === 'om' ? 'Muuxannoo' : 'Experience'}</dt>
            <dd className="font-medium text-[#1F2937] mt-1">
              {lang === 'om' ? teacher.experienceOm : teacher.experienceEn}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B7280]">{lang === 'om' ? 'Gosa Barnootaa' : 'Subjects'}</dt>
            <dd className="font-medium text-[#0B2545] mt-1">{teacher.subjects}</dd>
          </div>
        </dl>
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#0B2545]">
            {lang === 'om' ? 'Seenaa Gabaabaa' : 'Biography'}
          </h2>
          <p className="text-[15px] text-[#374151] leading-[1.85]">
            {lang === 'om' ? teacher.biographyOm : teacher.biographyEn}
          </p>
        </div>
      </div>
    </div>
  </div>
);

export const AchievementsPage: React.FC<{
  lang: Language;
  achievements: AchievementItem[];
  navigate: (r: PageRoute) => void;
}> = ({ lang, achievements, navigate }) => {
  const [cat, setCat] = useState<'all' | AchievementCategory>('all');
  const categories: { id: 'all' | AchievementCategory; om: string; en: string }[] = [
    { id: 'all', om: 'Hunda', en: 'All' },
    { id: 'quran_completion', om: "Qur'aan xumura", en: 'Quran Graduates' },
    { id: 'hafiz_graduates', om: 'Huffaaz eebbifaman', en: 'Hafiz Graduates' },
    { id: 'awards', om: 'Badhaasa', en: 'Awards' },
    { id: 'student_achievements', om: "Milkaa'ina barattootaa", en: 'Student Honors' },
    { id: 'graduations', om: 'Sirna Eebbaa', en: 'Graduations' },
  ];

  const list = cat === 'all' ? achievements : achievements.filter((a) => a.category === cat);

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.achievements, lang)}
        subtitle={
          lang === 'om'
            ? 'Milkaa’ina mirkanaa’an fi eebba barattootaa hayyama maatii wajjin.'
            : 'Verified student milestones, awards, and graduation ceremonies.'
        }
        crumbLabel={t(UI_COPY.nav.achievements, lang)}
        arabicAccent="إنجازاتنا"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <p className="text-sm text-[#4B5563] p-4 rounded-xl bg-[#F2F5F9] border border-gray-200">
          {lang === 'om'
            ? 'Maqaa, suuraa fi ragaa barattootaa kan hayyamame qofa maxxanfama.'
            : 'Student names, photos, and certificates are published only after authorization and privacy review.'}
        </p>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[42px] cursor-pointer ${
                cat === c.id ? 'bg-[#0B2545] text-white' : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
              }`}
            >
              {lang === 'om' ? c.om : c.en}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <p className="text-sm text-[#6B7280] py-8">{t(UI_COPY.common.empty, lang)}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((item) => (
              <div
                key={item.id}
                className="p-6 rounded-xl bg-white border border-gray-200 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="inline-flex items-center gap-1.5 text-[#0B2545] font-medium">
                    <Award className="w-4 h-4 text-[#C8A44D]" />
                    {item.yearLabel}
                  </span>
                  <span>{item.verifiedCountLabel}</span>
                </div>
                <h2 className="text-base font-bold text-[#1F2937]">
                  {lang === 'om' ? item.titleOm : item.titleEn}
                </h2>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {lang === 'om' ? item.summaryOm : item.summaryEn}
                </p>
                <div className="pt-2 border-t border-gray-100 flex justify-end">
                  <SocialShareButton
                    lang={lang}
                    variant="compact"
                    title={lang === 'om' ? item.titleOm : item.titleEn}
                    text={lang === 'om' ? item.summaryOm : item.summaryEn}
                    url={`${window.location.origin}${window.location.pathname}#/achievements`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const NewsPage: React.FC<{
  lang: Language;
  news: NewsArticle[];
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, news, navigate }) => {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'all' | NewsArticle['category']>('all');

  const published = news.filter((a) => a.status === 'published');
  const filtered = published.filter((a) => {
    const matchCat = cat === 'all' || a.category === cat;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      a.titleOm.toLowerCase().includes(q) ||
      a.titleEn.toLowerCase().includes(q) ||
      a.summaryOm.toLowerCase().includes(q) ||
      a.summaryEn.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.news, lang)}
        subtitle={
          lang === 'om'
            ? 'Beeksisa galmee, oduu barnootaa fi sagantaalee Markaza Qur’aanaa.'
            : 'Announcements, educational updates, and events from Markaza Qur’aanaa.'
        }
        crumbLabel={t(UI_COPY.nav.news, lang)}
        arabicAccent="الأخبار والإعلانات"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'admission', 'education', 'event', 'announcement'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium capitalize min-h-[40px] cursor-pointer ${
                  cat === c ? 'bg-[#0B2545] text-white' : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
                }`}
              >
                {c === 'all' ? t(UI_COPY.common.all, lang) : c}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(UI_COPY.common.search, lang)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-[42px]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-[#6B7280] py-8">{t(UI_COPY.common.empty, lang)}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((article, idx) => (
              <article
                key={article.id}
                onClick={() => navigate('news-detail', article.id)}
                className="group bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0B2545]/40 hover:shadow-md transition-all cursor-pointer"
              >
                <div>
                  <EditorialTileArt
                    arabic={article.category === 'admission' ? 'القبول' : 'إعلان'}
                    variant={idx % 3 === 0 ? 'emerald' : idx % 3 === 1 ? 'deep' : 'gold-tint'}
                    className="aspect-[16/9] rounded-none"
                  />
                  <div className="p-5 space-y-2">
                    <div className="text-xs text-[#6B7280] flex items-center gap-2 tabular-nums">
                      <span className="capitalize">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publicationDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.author}</span>
                    </div>
                    <h2 className="text-base font-bold text-[#1F2937] group-hover:text-[#0B2545]">
                      {lang === 'om' ? article.titleOm : article.titleEn}
                    </h2>
                    <p className="text-sm text-[#6B7280] leading-relaxed">
                      {lang === 'om' ? article.summaryOm : article.summaryEn}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5">
                    <span>{t(UI_COPY.home.readMore, lang)}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <SocialShareButton
                    lang={lang}
                    variant="compact"
                    title={lang === 'om' ? article.titleOm : article.titleEn}
                    text={lang === 'om' ? article.summaryOm : article.summaryEn}
                    url={`${window.location.origin}${window.location.pathname}#/news-detail/${article.id}`}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const NewsDetailPage: React.FC<{
  lang: Language;
  article: NewsArticle;
  related: NewsArticle[];
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, article, related, navigate }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div>
      <PageBanner
        lang={lang}
        title={lang === 'om' ? article.titleOm : article.titleEn}
        subtitle={`${article.publicationDate} · ${article.author}`}
        crumbLabel={lang === 'om' ? article.titleOm : article.titleEn}
        navigate={navigate}
      />

      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('news')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545] hover:text-[#A68432] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(UI_COPY.home.viewAllNews, lang)}</span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <SocialShareButton
              lang={lang}
              title={lang === 'om' ? article.titleOm : article.titleEn}
              text={lang === 'om' ? article.summaryOm : article.summaryEn}
              url={`${window.location.origin}${window.location.pathname}#/news-detail/${article.id}`}
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 text-xs font-medium text-[#374151] hover:bg-[#F2F5F9] min-h-[38px] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#16803C]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t(UI_COPY.common.copied, lang) : t(UI_COPY.common.copyLink, lang)}</span>
            </button>
          </div>
        </div>

        <article className="bg-white border border-gray-200 rounded-xl p-6 sm:p-10 space-y-5">
          <p className="text-base font-medium text-[#0B2545] leading-relaxed">
            {lang === 'om' ? article.summaryOm : article.summaryEn}
          </p>
          <div className="h-px bg-gray-100" />
          <p className="text-[15px] text-[#374151] leading-[1.9] whitespace-pre-line max-w-[70ch]">
            {lang === 'om' ? article.contentOm : article.contentEn}
          </p>
          <div className="pt-5 border-t border-gray-100">
            <SocialShareButton
              lang={lang}
              variant="inline"
              title={lang === 'om' ? article.titleOm : article.titleEn}
              text={lang === 'om' ? article.summaryOm : article.summaryEn}
              url={`${window.location.origin}${window.location.pathname}#/news-detail/${article.id}`}
            />
          </div>
        </article>

        {related.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#0B2545]">
              {lang === 'om' ? 'Oduu Biroo' : 'Related News'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.slice(0, 2).map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => navigate('news-detail', rel.id)}
                  className="text-left p-5 rounded-xl bg-[#F2F5F9] border border-gray-200 hover:border-[#0B2545]/40 cursor-pointer"
                >
                  <p className="text-xs text-[#6B7280] tabular-nums">{rel.publicationDate}</p>
                  <p className="font-semibold text-[#1F2937] mt-1">
                    {lang === 'om' ? rel.titleOm : rel.titleEn}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const GalleryPage: React.FC<{
  lang: Language;
  gallery: GalleryItem[];
  navigate: (r: PageRoute) => void;
}> = ({ lang, gallery, navigate }) => {
  const [cat, setCat] = useState<'all' | GalleryCategory>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const cats: { id: 'all' | GalleryCategory; om: string; en: string }[] = [
    { id: 'all', om: 'Hunda', en: 'All' },
    { id: 'education', om: 'Barnoota', en: 'Education' },
    { id: 'memorization', om: 'Hifzii', en: 'Memorization' },
    { id: 'exams', om: 'Qormaata', en: 'Exams' },
    { id: 'graduation', om: 'Eebbaa', en: 'Graduation' },
    { id: 'events', om: 'Sagantaa Addaa', en: 'Events' },
    { id: 'activities', om: 'Sochii Barattootaa', en: 'Student Activities' },
  ];

  const items = cat === 'all' ? gallery : gallery.filter((g) => g.category === cat);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') setActiveIndex((i) => (i === null ? null : (i + 1) % items.length));
      if (e.key === 'ArrowLeft')
        setActiveIndex((i) => (i === null ? null : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, items.length]);

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.gallery, lang)}
        subtitle={
          lang === 'om'
            ? 'Gaaleerii sagantaalee barnootaa, Hifzii, qormaataa fi sirna eebbaa.'
            : 'Categorized visual archive awaiting consent-approved institutional photography.'
        }
        crumbLabel={t(UI_COPY.nav.gallery, lang)}
        arabicAccent="المعرض"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCat(c.id);
                setActiveIndex(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer ${
                cat === c.id ? 'bg-[#0B2545] text-white' : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
              }`}
            >
              {lang === 'om' ? c.om : c.en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="text-left bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-[#0B2545]/40 hover:shadow-md transition-all cursor-pointer"
            >
              <EditorialTileArt
                arabic={item.arabicAccent}
                label={item.yearLabel}
                variant={idx % 3 === 0 ? 'emerald' : idx % 3 === 1 ? 'deep' : 'gold-tint'}
                className="aspect-[16/10] rounded-none"
              />
              <div className="p-4 space-y-1">
                <h2 className="font-semibold text-[#1F2937] text-sm">
                  {lang === 'om' ? item.titleOm : item.titleEn}
                </h2>
                <p className="text-xs text-[#6B7280] line-clamp-2">
                  {lang === 'om' ? item.captionOm : item.captionEn}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Accessible Lightbox */}
      {activeIndex !== null && items[activeIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="max-w-2xl w-full bg-white rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <EditorialTileArt
              arabic={items[activeIndex].arabicAccent}
              label={items[activeIndex].yearLabel}
              variant="emerald"
              className="aspect-[16/9] rounded-none"
            />
            <div className="p-6 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#0B2545]">
                  {lang === 'om' ? items[activeIndex].titleOm : items[activeIndex].titleEn}
                </h3>
                <p className="mt-1 text-sm text-[#6B7280]">
                  {lang === 'om' ? items[activeIndex].captionOm : items[activeIndex].captionEn}
                </p>
              </div>
              <button
                type="button"
                aria-label={t(UI_COPY.common.close, lang)}
                onClick={() => setActiveIndex(null)}
                className="p-2 rounded-lg border border-gray-200 hover:bg-[#F2F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 pb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex - 1 + items.length) % items.length)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F2F5F9] text-sm font-medium cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t(UI_COPY.common.previous, lang)}</span>
              </button>
              <span className="text-xs text-[#6B7280] tabular-nums">
                {activeIndex + 1} / {items.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F2F5F9] text-sm font-medium cursor-pointer"
              >
                <span>{t(UI_COPY.common.next, lang)}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
