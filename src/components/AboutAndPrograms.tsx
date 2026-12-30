import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Language, PageRoute, ProgramItem, SiteSettings, TeacherItem } from '../types';
import { t, UI_COPY } from '../data/translations';
import { EditorialTileArt } from './GeometricArt';
import { PageBanner } from './Layout';
import { SocialShareButton } from './SocialShareButton';

export const AboutPage: React.FC<{
  lang: Language;
  settings: SiteSettings;
  teachers: TeacherItem[];
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, settings, teachers, navigate }) => {
  const coreValues = [
    {
      titleOm: 'Amanamummaa fi Qulqullina',
      titleEn: 'Integrity & Precision',
      descOm: 'Dubbisa fi barnoota Qur’aanaa seera sirriitti eeguu fi madda amanamaatti fayyadamuu.',
      descEn: 'Upholding accuracy in recitation and relying on verified scholarly sources.',
    },
    {
      titleOm: 'Obsa fi Hordoffii',
      titleEn: 'Patience & Mentorship',
      descOm: 'Barataa hunda sadarkaa isaatiin deeggaruu fi guddina isaa guyyaa guyyaan hordofuu.',
      descEn: 'Supporting every student at their own pace with steady encouragement.',
    },
    {
      titleOm: 'Hirmaannaa Maatii',
      titleEn: 'Parent Partnership',
      descOm: 'Wal-quunnamtii ifaa maatii fi barsiisaa gidduutti ijaaruun milkaa’ina cimsuu.',
      descEn: 'Collaborating openly with families to nurture lasting study habits.',
    },
    {
      titleOm: 'Nageenya fi Kabaja',
      titleEn: 'Privacy & Respect',
      descOm: 'Odeeffannoo dhuunfaa barattootaa fi maatii kabajaa fi nageenyaan qabuu.',
      descEn: 'Safeguarding student information and maintaining a respectful environment.',
    },
  ];

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.about.title, lang)}
        subtitle={t(UI_COPY.about.subtitle, lang)}
        crumbLabel={t(UI_COPY.about.title, lang)}
        arabicAccent="من نحن"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-16">
        <div className="p-4 rounded-xl bg-[#F8F2E2]/70 border border-[#C8A44D]/35 text-sm text-[#4B5563]">
          {t(UI_COPY.about.placeholderNotice, lang)}
        </div>

        {/* History & Institutional Overview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B2545]">{t(UI_COPY.about.history, lang)}</h2>
            <p className="text-[15px] text-[#374151] leading-[1.85] max-w-2xl">
              {lang === 'om' ? settings.historyOm : settings.historyEn}
            </p>
            <h3 className="text-xl font-semibold text-[#0B2545] pt-4">
              {t(UI_COPY.about.overview, lang)}
            </h3>
            <p className="text-[15px] text-[#374151] leading-[1.85] max-w-2xl">
              {lang === 'om' ? settings.welcomeBodyOm : settings.welcomeBodyEn}
            </p>
          </div>
          <div className="lg:col-span-5">
            <EditorialTileArt
              arabic="مركز القرآن"
              label={settings.brandName}
              variant="emerald"
              className="aspect-[4/3]"
            />
          </div>
        </section>

        {/* Vision & Mission */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-8 rounded-xl bg-[#F2F5F9] border border-gray-200 space-y-3">
            <Compass className="w-6 h-6 text-[#0B2545]" />
            <h2 className="text-xl font-bold text-[#0B2545]">{t(UI_COPY.about.vision, lang)}</h2>
            <p className="text-[15px] text-[#374151] leading-relaxed">
              {lang === 'om' ? settings.visionOm : settings.visionEn}
            </p>
          </div>
          <div className="p-8 rounded-xl bg-[#F2F5F9] border border-gray-200 space-y-3">
            <BookOpen className="w-6 h-6 text-[#0B2545]" />
            <h2 className="text-xl font-bold text-[#0B2545]">{t(UI_COPY.about.mission, lang)}</h2>
            <p className="text-[15px] text-[#374151] leading-relaxed">
              {lang === 'om' ? settings.missionOm : settings.missionEn}
            </p>
          </div>
        </section>

        {/* Core Values */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-[#0B2545]">{t(UI_COPY.about.values, lang)}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {coreValues.map((val, idx) => (
              <div key={idx} className="p-6 rounded-xl bg-white border border-gray-200 space-y-2">
                {idx % 2 === 0 ? (
                  <ShieldCheck className="w-5 h-5 text-[#C8A44D]" />
                ) : (
                  <HeartHandshake className="w-5 h-5 text-[#C8A44D]" />
                )}
                <h3 className="font-semibold text-[#1F2937] text-sm">
                  {lang === 'om' ? val.titleOm : val.titleEn}
                </h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {lang === 'om' ? val.descOm : val.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Educational Philosophy */}
        <section className="p-8 rounded-xl border border-gray-200 bg-white space-y-3">
          <h2 className="text-2xl font-bold text-[#0B2545]">
            {t(UI_COPY.about.philosophy, lang)}
          </h2>
          <p className="text-[15px] text-[#374151] leading-[1.85] max-w-3xl">
            {lang === 'om' ? settings.philosophyOm : settings.philosophyEn}
          </p>
        </section>

        {/* Administration */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-[#0B2545]">
            {t(UI_COPY.about.administration, lang)}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl border border-gray-200 bg-[#F2F5F9]/60 space-y-1.5">
              <p className="text-xs text-[#6B7280]">
                {lang === 'om' ? settings.directorTitleOm : settings.directorTitleEn}
              </p>
              <h3 className="font-semibold text-[#1F2937]">{settings.directorName}</h3>
              <p className="text-sm text-[#6B7280] pt-1">
                {lang === 'om' ? settings.directorMessageOm : settings.directorMessageEn}
              </p>
            </div>
            {teachers.slice(0, 2).map((teacher) => (
              <div
                key={teacher.id}
                className="p-6 rounded-xl border border-gray-200 bg-white space-y-1.5"
              >
                <p className="text-xs text-[#6B7280]">
                  {lang === 'om' ? teacher.roleOm : teacher.roleEn}
                </p>
                <h3 className="font-semibold text-[#1F2937]">{teacher.fullName}</h3>
                <p className="text-sm text-[#6B7280] pt-1">{teacher.subjects}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-4 pt-4">
          <button
            type="button"
            onClick={() => navigate('programs')}
            className="px-6 py-3 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] min-h-[46px] cursor-pointer"
          >
            {t(UI_COPY.home.explorePrograms, lang)}
          </button>
          <button
            type="button"
            onClick={() => navigate('admission')}
            className="px-6 py-3 rounded-lg border border-[#0B2545] text-[#0B2545] text-sm font-semibold hover:bg-[#F2F5F9] min-h-[46px] cursor-pointer"
          >
            {t(UI_COPY.nav.registerNow, lang)}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ProgramsPage: React.FC<{
  lang: Language;
  programs: ProgramItem[];
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, programs, navigate }) => {
  const [filter, setFilter] = useState<'all' | 'quran' | 'sciences' | 'language'>('all');

  const filtered =
    filter === 'all' ? programs : programs.filter((p) => p.category === filter);

  const tabs: { id: 'all' | 'quran' | 'sciences' | 'language'; label: string }[] = [
    { id: 'all', label: t(UI_COPY.programs.all, lang) },
    { id: 'quran', label: t(UI_COPY.programs.quran, lang) },
    { id: 'sciences', label: t(UI_COPY.programs.sciences, lang) },
    { id: 'language', label: t(UI_COPY.programs.language, lang) },
  ];

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.programs.title, lang)}
        subtitle={t(UI_COPY.programs.subtitle, lang)}
        crumbLabel={t(UI_COPY.programs.title, lang)}
        arabicAccent="البرامج التعليمية"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors min-h-[42px] cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((prog) => (
            <article
              key={prog.id}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0B2545]/40 hover:shadow-md transition-all"
            >
              <div>
                <EditorialTileArt
                  arabic={prog.arabicTitle}
                  variant={
                    prog.category === 'quran'
                      ? 'emerald'
                      : prog.category === 'sciences'
                        ? 'deep'
                        : 'gold-tint'
                  }
                  className="aspect-[16/9] rounded-none"
                />
                <div className="p-6 space-y-3">
                  <div className="text-xs text-[#6B7280] flex items-center gap-2">
                    <span>
                      {prog.category === 'quran'
                        ? t(UI_COPY.programs.quran, lang)
                        : prog.category === 'sciences'
                          ? t(UI_COPY.programs.sciences, lang)
                          : t(UI_COPY.programs.language, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lang === 'om' ? prog.levelOm : prog.levelEn}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#1F2937]">
                    {lang === 'om' ? prog.titleOm : prog.titleEn}
                  </h2>
                  <p className="text-sm text-[#6B7280] leading-relaxed">
                    {lang === 'om' ? prog.summaryOm : prog.summaryEn}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate('program-detail', prog.slug)}
                  className="text-sm font-semibold text-[#0B2545] hover:text-[#A68432] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{t(UI_COPY.home.details, lang)}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('admission', prog.id)}
                  className="text-xs font-semibold px-3 py-2 rounded-lg bg-[#F2F5F9] text-[#0B2545] hover:bg-[#0B2545] hover:text-white transition-colors cursor-pointer"
                >
                  {t(UI_COPY.nav.registerNow, lang)}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ProgramDetailPage: React.FC<{
  lang: Language;
  program: ProgramItem;
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, program, navigate }) => {
  const objectives = (lang === 'om' ? program.objectivesOm : program.objectivesEn)
    .split('•')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div>
      <PageBanner
        lang={lang}
        title={lang === 'om' ? program.titleOm : program.titleEn}
        subtitle={lang === 'om' ? program.summaryOm : program.summaryEn}
        crumbLabel={lang === 'om' ? program.titleOm : program.titleEn}
        arabicAccent={program.arabicTitle}
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('programs')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545] hover:text-[#A68432] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t(UI_COPY.programs.backToPrograms, lang)}</span>
            </button>
            <SocialShareButton
              lang={lang}
              title={lang === 'om' ? program.titleOm : program.titleEn}
              text={lang === 'om' ? program.summaryOm : program.summaryEn}
              url={`${window.location.origin}${window.location.pathname}#/program-detail/${program.slug}`}
            />
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#0B2545]">
              {lang === 'om' ? 'Ibsa Sagantaa' : 'Program Overview'}
            </h2>
            <p className="text-[15px] text-[#374151] leading-[1.85]">
              {lang === 'om' ? program.descriptionOm : program.descriptionEn}
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0B2545]">
              {t(UI_COPY.programs.objectives, lang)}
            </h2>
            <ul className="space-y-3">
              {objectives.map((obj, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 p-4 rounded-xl bg-[#F2F5F9] text-sm text-[#1F2937]"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#0B2545] shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-xl border border-gray-200 bg-white space-y-2">
            <h3 className="font-semibold text-[#0B2545]">
              {t(UI_COPY.programs.eligibility, lang)}
            </h3>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              {lang === 'om' ? program.eligibilityOm : program.eligibilityEn}
            </p>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-xl border border-gray-200 bg-[#F2F5F9] space-y-5">
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-[#0B2545] shrink-0" />
                <div>
                  <p className="text-xs text-[#6B7280]">{t(UI_COPY.programs.level, lang)}</p>
                  <p className="font-medium text-[#1F2937]">
                    {lang === 'om' ? program.levelOm : program.levelEn}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#0B2545] shrink-0" />
                <div>
                  <p className="text-xs text-[#6B7280]">{t(UI_COPY.programs.duration, lang)}</p>
                  <p className="font-medium text-[#1F2937]">
                    {lang === 'om' ? program.durationOm : program.durationEn}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-[#0B2545] shrink-0" />
                <div>
                  <p className="text-xs text-[#6B7280]">{t(UI_COPY.programs.teacher, lang)}</p>
                  <p className="font-medium text-[#1F2937]">{program.teacherName}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('admission', program.id)}
              className="w-full py-3 px-4 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] transition-colors min-h-[48px] cursor-pointer"
            >
              {t(UI_COPY.programs.registerForProgram, lang)}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
