import React, { Suspense, lazy } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  AchievementItem,
  GalleryItem,
  Language,
  NewsArticle,
  PageRoute,
  ProgramItem,
  SiteSettings,
} from '../types';
import { t, UI_COPY } from '../data/translations';
import { sanitizeExternalUrl } from '../lib/crypto';
import { EditorialTileArt, HeroCalligraphyPanel } from './GeometricArt';
import { DailyVerseWidget } from './DailyVerseWidget';
import { HonorRollSection } from './HonorRollSection';

const CampusMap = lazy(() => import('./CampusMap'));
const DailyQuranQuiz = lazy(() =>
  import('./DailyQuranQuiz').then((m) => ({ default: m.DailyQuranQuiz }))
);
const PrayerAndQiblaWidget = lazy(() =>
  import('./PrayerAndQiblaWidget').then((m) => ({ default: m.PrayerAndQiblaWidget }))
);

interface HomePageProps {
  lang: Language;
  settings: SiteSettings;
  programs: ProgramItem[];
  news: NewsArticle[];
  achievements: AchievementItem[];
  gallery: GalleryItem[];
  navigate: (route: PageRoute, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  lang,
  settings,
  programs,
  news,
  achievements,
  gallery,
  navigate,
}) => {
  const featuredPrograms = programs.slice(0, 8);
  const latestNews = news.filter((n) => n.status === 'published').slice(0, 3);
  const previewGallery = gallery.slice(0, 4);

  return (
    <div>
      {/* 1. Hero Banner */}
      <section className="pattern-royal text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#E5C97B] mb-4">
              {settings.brandName} · {lang === 'om' ? 'Wiirtuu Barnoota Qur’aanaa' : 'Quranic Education Center'}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight leading-[1.15] text-white">
              {lang === 'om' ? settings.heroTitleOm : settings.heroTitleEn}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-blue-50/90 leading-relaxed max-w-xl">
              {lang === 'om' ? settings.heroSubtitleOm : settings.heroSubtitleEn}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('admission')}
                className="px-6 py-3 rounded-lg bg-[#C8A44D] text-[#071A33] font-semibold text-sm hover:bg-[#d6b560] transition-colors inline-flex items-center gap-2 min-h-[48px] cursor-pointer"
              >
                <span>{t(UI_COPY.nav.registerNow, lang)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('programs')}
                className="px-6 py-3 rounded-lg border border-white/40 text-white font-medium text-sm hover:bg-white/10 transition-colors min-h-[48px] cursor-pointer"
              >
                {t(UI_COPY.home.explorePrograms, lang)}
              </button>
            </div>

            <p className="mt-8 text-xs sm:text-sm text-blue-100/80 border-t border-white/15 pt-5 max-w-xl">
              {lang === 'om' ? settings.enrollmentNoticeOm : settings.enrollmentNoticeEn}
            </p>
          </div>

          <div className="lg:col-span-5">
            <HeroCalligraphyPanel />
          </div>
        </div>
      </section>

      {/* Daily Quran Verse */}
      <DailyVerseWidget lang={lang} />

      {/* Daily Quran & Tajweed Quiz */}
      <section className="py-12 bg-[#F2F5F9] border-b border-gray-200/70">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="h-[280px] rounded-2xl border border-slate-200 bg-white flex items-center justify-center text-sm text-slate-500">
                {lang === 'om' ? 'Qormaata guyyaa fe’aa jira...' : 'Loading daily Quran & Tajweed quiz...'}
              </div>
            }
          >
            <DailyQuranQuiz lang={lang} compact />
          </Suspense>
        </div>
      </section>

      {/* Prayer Times & Qibla Direction Finder */}
      <section className="py-12 bg-white border-b border-gray-200/70">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="h-[320px] rounded-2xl border border-slate-200 bg-[#F2F5F9] flex items-center justify-center text-sm text-slate-500">
                {lang === 'om' ? 'Yeroo salaataa fi kallattii Qiblaa fe’aa jira...' : 'Loading prayer times & Qibla finder...'}
              </div>
            }
          >
            <PrayerAndQiblaWidget lang={lang} />
          </Suspense>
        </div>
      </section>

      {/* 2. Welcome & About Preview */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
              {lang === 'om' ? settings.welcomeTitleOm : settings.welcomeTitleEn}
            </h2>
            <p className="text-[15px] text-[#4B5563] leading-relaxed">
              {lang === 'om' ? settings.welcomeBodyOm : settings.welcomeBodyEn}
            </p>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B2545] hover:text-[#A68432] transition-colors pt-2 cursor-pointer"
            >
              <span>{t(UI_COPY.home.aboutLink, lang)}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-[#F2F5F9] border border-gray-200/70">
              <Compass className="w-5 h-5 text-[#0B2545] mb-3" />
              <h3 className="font-semibold text-[#1F2937] text-sm mb-2">
                {t(UI_COPY.about.vision, lang)}
              </h3>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                {lang === 'om' ? settings.visionOm : settings.visionEn}
              </p>
            </div>
            <div className="p-6 rounded-xl bg-[#F2F5F9] border border-gray-200/70">
              <BookOpen className="w-5 h-5 text-[#0B2545] mb-3" />
              <h3 className="font-semibold text-[#1F2937] text-sm mb-2">
                {t(UI_COPY.about.mission, lang)}
              </h3>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                {lang === 'om' ? settings.missionOm : settings.missionEn}
              </p>
            </div>
            <div className="p-6 rounded-xl bg-[#F2F5F9] border border-gray-200/70">
              <HeartHandshake className="w-5 h-5 text-[#0B2545] mb-3" />
              <h3 className="font-semibold text-[#1F2937] text-sm mb-2">
                {t(UI_COPY.about.values, lang)}
              </h3>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                {lang === 'om'
                  ? 'Amanamummaa, obsa, kabaja maatii fi qulqullina barnootaa.'
                  : 'Integrity, patience, parent partnership, and academic care.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Educational Programs */}
      <section className="py-16 lg:py-20 bg-[#F2F5F9] border-y border-gray-200/70">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
                {t(UI_COPY.home.programsHeading, lang)}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#6B7280]">
                {t(UI_COPY.home.programsSubtitle, lang)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('programs')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#A68432] transition-colors shrink-0 cursor-pointer"
            >
              <span>{t(UI_COPY.home.viewAllPrograms, lang)}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredPrograms.map((prog) => (
              <article
                key={prog.id}
                onClick={() => navigate('program-detail', prog.slug)}
                className="group bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between hover:border-[#0B2545]/40 hover:shadow-md transition-all cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-[#6B7280]">
                      {prog.category === 'quran'
                        ? t(UI_COPY.programs.quran, lang)
                        : prog.category === 'sciences'
                          ? t(UI_COPY.programs.sciences, lang)
                          : t(UI_COPY.programs.language, lang)}
                    </span>
                    <span dir="rtl" lang="ar" className="font-arabic text-base text-[#A68432]">
                      {prog.arabicTitle}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#1F2937] group-hover:text-[#0B2545] transition-colors">
                    {lang === 'om' ? prog.titleOm : prog.titleEn}
                  </h3>
                  <p className="mt-2 text-sm text-[#6B7280] leading-relaxed line-clamp-3">
                    {lang === 'om' ? prog.summaryOm : prog.summaryEn}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#0B2545]">
                  <span>{t(UI_COPY.home.details, lang)}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Verified Statistics OR Mission Focus (strictly NO fake counters) */}
      <section className="py-14 bg-[#0B2545] text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          {settings.statsVerified ? (
            <>
              <p className="text-center text-sm text-[#E5C97B] font-medium mb-8">
                {t(UI_COPY.home.verifiedStatsHeading, lang)}
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
                <div>
                  <div className="text-3xl sm:text-4xl font-bold tabular-nums text-white">
                    {settings.studentsCount.toLocaleString()}
                  </div>
                  <div className="mt-1 text-sm text-blue-100/85">
                    {t(UI_COPY.home.studentsLabel, lang)}
                  </div>
                </div>
                <div>
                  <div className="text-3xl sm:text-4xl font-bold tabular-nums text-white">
                    {settings.teachersCount.toLocaleString()}
                  </div>
                  <div className="mt-1 text-sm text-blue-100/85">
                    {t(UI_COPY.home.teachersLabel, lang)}
                  </div>
                </div>
                <div>
                  <div className="text-3xl sm:text-4xl font-bold tabular-nums text-white">
                    {settings.graduatesCount.toLocaleString()}
                  </div>
                  <div className="mt-1 text-sm text-blue-100/85">
                    {t(UI_COPY.home.graduatesLabel, lang)}
                  </div>
                </div>
                <div>
                  <div className="text-3xl sm:text-4xl font-bold tabular-nums text-white">
                    {settings.programsCount.toLocaleString()}
                  </div>
                  <div className="mt-1 text-sm text-blue-100/85">
                    {t(UI_COPY.home.programsLabel, lang)}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
              <div>
                <h3 className="text-lg font-semibold text-[#E5C97B]">
                  {lang === 'om' ? 'Hordoffii Dhuunfaa' : 'Individual Supervision'}
                </h3>
                <p className="mt-2 text-sm text-blue-100/85 leading-relaxed">
                  {lang === 'om'
                    ? 'Barataan hundinuu tartiiba dubbisaa fi qophii dhuunfaa barsiisaa wajjin hordofa.'
                    : 'Every student receives structured recitation and memorization feedback from instructors.'}
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#E5C97B]">
                  {lang === 'om' ? 'Ragaalee Dhugaa Qofa' : 'Verified Records Only'}
                </h3>
                <p className="mt-2 text-sm text-blue-100/85 leading-relaxed">
                  {lang === 'om'
                    ? 'Lakkoofsi barattootaa fi eebbifamtootaa yeroo bulchiinsaan mirkanaa’u qofa asitti mul’ata.'
                    : 'Institutional counters appear automatically once verified numbers are entered by administration.'}
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#E5C97B]">
                  {lang === 'om' ? 'Nageenya Odeeffannoo' : 'Student Privacy First'}
                </h3>
                <p className="mt-2 text-sm text-blue-100/85 leading-relaxed">
                  {lang === 'om'
                    ? 'Odeeffannoon galmee barattootaa fi ragaaalee dhuunfaa bulchiinsa qofaaf banaa dha.'
                    : 'Admission records and student documents are stored privately and restricted to authorized staff.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Director's Message */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4">
            <EditorialTileArt
              arabic="إدارة المركز"
              label={settings.directorName}
              variant="gold-tint"
              className="aspect-[4/3]"
            />
          </div>
          <div className="md:col-span-8 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
              {t(UI_COPY.home.directorHeading, lang)}
            </h2>
            <p className="text-base text-[#374151] leading-[1.8] max-w-2xl">
              “{lang === 'om' ? settings.directorMessageOm : settings.directorMessageEn}”
            </p>
            <div className="pt-2">
              <p className="font-semibold text-[#0B2545]">{settings.directorName}</p>
              <p className="text-sm text-[#6B7280]">
                {lang === 'om' ? settings.directorTitleOm : settings.directorTitleEn}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Latest News & Announcements */}
      <section className="py-16 lg:py-20 bg-[#F2F5F9] border-y border-gray-200/70">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
              {t(UI_COPY.home.newsHeading, lang)}
            </h2>
            <button
              type="button"
              onClick={() => navigate('news')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#A68432] transition-colors cursor-pointer"
            >
              <span>{t(UI_COPY.home.viewAllNews, lang)}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {latestNews.map((article, idx) => (
              <article
                key={article.id}
                onClick={() => navigate('news-detail', article.id)}
                className="group bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col hover:border-[#0B2545]/40 hover:shadow-md transition-all cursor-pointer"
              >
                <EditorialTileArt
                  arabic={
                    article.category === 'admission'
                      ? 'إعلان القبول'
                      : article.category === 'education'
                        ? 'التعليم'
                        : 'أخبار المركز'
                  }
                  variant={idx === 0 ? 'emerald' : idx === 1 ? 'deep' : 'gold-tint'}
                  className="aspect-[16/9] rounded-none"
                />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#6B7280] flex items-center gap-2 mb-2 tabular-nums">
                      <span className="capitalize">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publicationDate}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1F2937] group-hover:text-[#0B2545] transition-colors leading-snug">
                      {lang === 'om' ? article.titleOm : article.titleEn}
                    </h3>
                    <p className="mt-2 text-sm text-[#6B7280] leading-relaxed line-clamp-3">
                      {lang === 'om' ? article.summaryOm : article.summaryEn}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5">
                    <span>{t(UI_COPY.home.readMore, lang)}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Achievements & Gallery Preview */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-16">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
                {t(UI_COPY.home.achievementsHeading, lang)}
              </h2>
              <button
                type="button"
                onClick={() => navigate('achievements')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#A68432] cursor-pointer"
              >
                <span>{t(UI_COPY.home.details, lang)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {achievements.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="p-6 rounded-xl border border-gray-200 bg-[#F2F5F9]/60 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0B2545]">
                      <Award className="w-4 h-4 text-[#C8A44D]" />
                      {item.yearLabel}
                    </span>
                    <span>{item.verifiedCountLabel}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#1F2937]">
                    {lang === 'om' ? item.titleOm : item.titleEn}
                  </h3>
                  <p className="text-sm text-[#6B7280] leading-relaxed">
                    {lang === 'om' ? item.summaryOm : item.summaryEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
                {t(UI_COPY.home.galleryHeading, lang)}
              </h2>
              <button
                type="button"
                onClick={() => navigate('gallery')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#A68432] cursor-pointer"
              >
                <span>{t(UI_COPY.home.fullGallery, lang)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {previewGallery.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('gallery')}
                  className="text-left group cursor-pointer"
                >
                  <EditorialTileArt
                    arabic={item.arabicAccent}
                    label={lang === 'om' ? item.titleOm : item.titleEn}
                    variant={idx % 2 === 0 ? 'emerald' : 'deep'}
                    className="aspect-[4/3] transition-transform duration-200 group-hover:scale-[1.015]"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7.5 Top Students Honor Roll & Hifz Milestones */}
      <section className="py-16 lg:py-20 bg-[#F2F5F9] border-t border-gray-200/70">
        <HonorRollSection lang={lang} />
      </section>

      {/* 8. Admission CTA Band */}
      <section className="pattern-royal text-white py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t(UI_COPY.home.admissionCtaTitle, lang)}
            </h2>
            <p className="text-base text-blue-50/90 leading-relaxed">
              {t(UI_COPY.home.admissionCtaBody, lang)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => navigate('admission')}
              className="px-6 py-3 rounded-lg bg-[#C8A44D] text-[#071A33] font-semibold text-sm hover:bg-[#d6b560] transition-colors inline-flex items-center gap-2 min-h-[48px] cursor-pointer"
            >
              <span>{t(UI_COPY.nav.registerNow, lang)}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('faq')}
              className="px-5 py-3 rounded-lg border border-white/35 text-white text-sm font-medium hover:bg-white/10 transition-colors inline-flex items-center gap-2 min-h-[48px] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t(UI_COPY.nav.faq, lang)}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 9. Contact & Location Preview */}
      <section className="py-16 bg-[#F2F5F9]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight">
              {t(UI_COPY.home.contactHeading, lang)}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-1.5">
                <MapPin className="w-4 h-4 text-[#0B2545]" />
                <p className="text-xs font-medium text-[#6B7280]">
                  {lang === 'om' ? 'Teessoo' : 'Address'}
                </p>
                <p className="text-sm text-[#1F2937]">{settings.address}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-1.5">
                <Phone className="w-4 h-4 text-[#0B2545]" />
                <p className="text-xs font-medium text-[#6B7280]">
                  {lang === 'om' ? 'Bilbila / WhatsApp' : 'Phone / WhatsApp'}
                </p>
                <p className="text-sm text-[#1F2937] tabular-nums">{settings.phone}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-1.5">
                <Mail className="w-4 h-4 text-[#0B2545]" />
                <p className="text-xs font-medium text-[#6B7280]">Email</p>
                <p className="text-sm text-[#1F2937] break-all">{settings.email}</p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-semibold text-[#1F2937]">
                {lang === 'om' ? 'Sa’aatii Hojii fi Kaartaa' : 'Office Hours & Location'}
              </h3>
              <p className="mt-1 text-sm text-[#6B7280] tabular-nums">{settings.officeHours}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#071A33] transition-colors min-h-[44px] cursor-pointer"
              >
                {t(UI_COPY.home.openContact, lang)}
              </button>
              <a
                href={sanitizeExternalUrl(settings.mapUrl)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-lg border border-gray-300 text-[#1F2937] text-sm font-medium hover:border-[#0B2545] transition-colors min-h-[44px] inline-flex items-center"
              >
                Google Maps
              </a>
            </div>
          </div>
          <div className="lg:col-span-12 pt-2">
            <Suspense
              fallback={
                <div className="h-[320px] rounded-xl border border-slate-200 bg-white flex items-center justify-center text-xs text-slate-600">
                  {lang === 'om' ? 'Kaartaa dameewwanii fe’aa jira...' : 'Loading branch map...'}
                </div>
              }
            >
              <CampusMap lang={lang} heightClass="h-[320px]" />
            </Suspense>
          </div>
        </div>
      </section>
    </div>
  );
};
