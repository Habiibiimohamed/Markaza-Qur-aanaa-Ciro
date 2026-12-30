import React, { Suspense, lazy, useEffect, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileText,
  Headphones,
  LogOut,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CourseItem,
  FaqGroup,
  FaqItem,
  Language,
  LearnerProgress,
  LibraryCategory,
  LibraryResource,
  PageRoute,
  SiteSettings,
} from '../types';
import { COURSE_LESSONS, MINI_QUIZ_QUESTIONS } from '../data/defaults';
import { t, UI_COPY } from '../data/translations';
import { auth, googleProvider } from '../lib/firebase';
import { sanitizeExternalUrl } from '../lib/crypto';
import {
  fetchUserProgress,
  saveUserLessonProgress,
  submitContactMessage,
} from '../lib/portalService';
import { EditorialTileArt } from './GeometricArt';
import { PageBanner } from './Layout';

const CampusMap = lazy(() => import('./CampusMap'));
const QuranAudioPlayer = lazy(() =>
  import('./QuranAudioPlayer').then((m) => ({ default: m.QuranAudioPlayer }))
);
const ExamAndQuizSuite = lazy(() =>
  import('./ExamAndQuizSuite').then((m) => ({ default: m.ExamAndQuizSuite }))
);
const VoiceRecorder = lazy(() =>
  import('./VoiceRecorder').then((m) => ({ default: m.VoiceRecorder }))
);
const MushafReader = lazy(() =>
  import('./MushafReader').then((m) => ({ default: m.MushafReader }))
);
const LiveSessionStudio = lazy(() =>
  import('./LiveSessionStudio').then((m) => ({ default: m.LiveSessionStudio }))
);
const DailyQuranQuiz = lazy(() =>
  import('./DailyQuranQuiz').then((m) => ({ default: m.DailyQuranQuiz }))
);
const QuranAudioWidget = lazy(() =>
  import('./QuranAudioWidget').then((m) => ({ default: m.QuranAudioWidget }))
);
const StudentPerformanceAnalytics = lazy(() =>
  import('./analytics/StudentPerformanceAnalytics').then((m) => ({
    default: m.StudentPerformanceAnalytics,
  }))
);
const CertificateGenerator = lazy(() =>
  import('./CertificateGenerator').then((m) => ({ default: m.CertificateGenerator }))
);
const RecitationPlaylistManager = lazy(() =>
  import('./RecitationPlaylistManager').then((m) => ({ default: m.RecitationPlaylistManager }))
);

const ToolFallback: React.FC = () => (
  <div className="p-12 rounded-2xl border border-slate-200 bg-[#F2F5F9] text-center text-sm text-slate-600">
    Loading learning studio...
  </div>
);

export const ELearningPage: React.FC<{
  lang: Language;
  courses: CourseItem[];
  user: User | null;
  navigate: (r: PageRoute) => void;
}> = ({ lang, courses, user, navigate }) => {
  const [activeCourseId, setActiveCourseId] = useState<string>(courses[0]?.id || 'course-tajweed-101');
  const [activeLessonId, setActiveLessonId] = useState<string>('tj-1');
  const [studioTab, setStudioTab] = useState<'lessons' | 'daily-quiz' | 'playlists' | 'analytics' | 'certificates' | 'live' | 'audio' | 'exams' | 'recorder' | 'mushaf'>('lessons');
  const [progress, setProgress] = useState<Record<string, LearnerProgress>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const activeCourse = courses.find((c) => c.id === activeCourseId) || courses[0];
  const lessons = COURSE_LESSONS[activeCourse?.id || ''] || [];
  const activeLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];
  const quizQuestions = activeLesson ? MINI_QUIZ_QUESTIONS[activeLesson.id] || [] : [];

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setProgress({});
      return;
    }
    fetchUserProgress(user.uid)
      .then(setProgress)
      .catch((err) => console.warn('Could not load learner progress:', err));
  }, [user]);

  const handleSelectCourse = (courseId: string) => {
    setActiveCourseId(courseId);
    const nextLessons = COURSE_LESSONS[courseId] || [];
    setActiveLessonId(nextLessons[0]?.id || '');
    setQuizAnswers({});
    setQuizSubmitted(null);
  };

  const handleCompleteLesson = async (lessonId: string, score?: number) => {
    if (!user || !user.emailVerified || !activeCourse) return;
    setSaving(true);
    try {
      await saveUserLessonProgress(user.uid, lessonId, activeCourse.id, true, score);
      setProgress((prev) => ({
        ...prev,
        [lessonId]: { lessonId, courseId: activeCourse.id, completed: true, quizScore: score },
      }));
    } catch (err) {
      console.error('Failed saving progress:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleQuizSubmit = () => {
    if (quizQuestions.length === 0) return;
    let correct = 0;
    quizQuestions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) correct += 1;
    });
    const pct = Math.round((correct / quizQuestions.length) * 100);
    setQuizSubmitted(pct);
    if (user && activeLesson) {
      handleCompleteLesson(activeLesson.id, pct);
    }
  };

  const completedCount = lessons.filter((l) => progress[l.id]?.completed).length;

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.elearning, lang)}
        subtitle={
          lang === 'om'
            ? 'Viidiyoo, sagalee Qur’aanaa, PDF, qormaata online fi hordoffii guddina dhuunfaa.'
            : 'Structured foundation for video lessons, audio recitation, PDFs, quizzes, and private learning progress.'
        }
        crumbLabel={t(UI_COPY.nav.elearning, lang)}
        arabicAccent="التعليم الإلكتروني"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Optional Google Learner Sign-in for Private Progress */}
        <div className="p-5 rounded-xl bg-[#F2F5F9] border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-[#374151]">
            {user ? (
              <span>
                {lang === 'om' ? 'Akkaawuntii barataa:' : 'Signed in as:'}{' '}
                <strong className="text-[#0B2545]">{user.email}</strong> ·{' '}
                {lang === 'om'
                  ? `Guddina: ${completedCount}/${lessons.length} xumurame`
                  : `Progress: ${completedCount}/${lessons.length} completed`}
              </span>
            ) : (
              <span>
                {lang === 'om'
                  ? 'Guddina barnootaa fi qabxii qormaata keessanii dhuunfaatti olkaa’uuf Google’iin seenaa.'
                  : 'Sign in with Google to save your private lesson progress and quiz scores.'}
              </span>
            )}
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#374151] hover:bg-gray-50 min-h-[40px] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'om' ? 'Ba’i' : 'Sign Out'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signInWithPopup(auth, googleProvider).catch(() => {})}
              className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] min-h-[40px] cursor-pointer"
            >
              {lang === 'om' ? 'Google’iin Seeni' : 'Sign in with Google'}
            </button>
          )}
        </div>

        {/* Studio Tool Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F2F5F9] border border-slate-200 rounded-xl">
          {(
            [
              { id: 'lessons', om: 'Koorsiiwwan', en: 'Courses & Lessons' },
              { id: 'daily-quiz', om: 'Qormaata Guyyaa', en: 'Daily Quran Quiz' },
              { id: 'playlists', om: 'Tarree Hifzii', en: 'Memorization Playlists' },
              { id: 'analytics', om: 'Xiinxala Hifzii', en: 'Performance Analytics' },
              { id: 'certificates', om: 'Waraqaa Ragaa PDF', en: 'Certificates (PDF)' },
              { id: 'live', om: 'Barnoota Kallattii', en: 'Live Sessions' },
              { id: 'audio', om: 'Sagalee Qur’aanaa', en: 'Quran Audio Player' },
              { id: 'exams', om: 'Qormaata & Anti-Phish', en: 'Quiz & Exam Runner' },
              { id: 'recorder', om: 'Waraabbii Sagalee', en: 'Voice Recorder' },
              { id: 'mushaf', om: 'Mushafa & PDF', en: 'Mushaf Quran / PDF' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStudioTab(item.id)}
              className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                studioTab === item.id
                  ? 'bg-[#0B2545] text-[#E5C97B]'
                  : 'text-slate-700 hover:bg-white hover:text-[#0B2545]'
              }`}
            >
              {lang === 'om' ? item.om : item.en}
            </button>
          ))}
        </div>

        {studioTab === 'daily-quiz' && (
          <Suspense fallback={<ToolFallback />}>
            <DailyQuranQuiz
              lang={lang}
              user={user}
              onScoreSaved={(percent, lessonId) => {
                setProgress((prev) => ({
                  ...prev,
                  [lessonId]: {
                    lessonId,
                    courseId: 'daily-tajweed-quiz',
                    completed: true,
                    quizScore: percent,
                  },
                }));
              }}
            />
          </Suspense>
        )}

        {studioTab === 'playlists' && (
          <Suspense fallback={<ToolFallback />}>
            <RecitationPlaylistManager lang={lang} />
          </Suspense>
        )}

        {studioTab === 'analytics' && (
          <Suspense fallback={<ToolFallback />}>
            <StudentPerformanceAnalytics
              lang={lang}
              mode="student"
              studentId={user?.uid || 'guest'}
              studentName={user?.displayName || undefined}
              progress={progress}
            />
          </Suspense>
        )}

        {studioTab === 'certificates' && (
          <Suspense fallback={<ToolFallback />}>
            <CertificateGenerator
              lang={lang}
              studentUid={user?.uid || 'student-portal'}
              defaultStudentName={user?.displayName || 'Student'}
              courses={courses}
              progress={progress}
              navigate={navigate}
              defaultKind="hifz"
            />
          </Suspense>
        )}

        {studioTab === 'live' && (
          <Suspense fallback={<ToolFallback />}>
            <LiveSessionStudio lang={lang} studentName={user?.displayName || 'Student'} />
          </Suspense>
        )}

        {studioTab === 'audio' && (
          <Suspense fallback={<ToolFallback />}>
            <QuranAudioPlayer lang={lang} />
          </Suspense>
        )}

        {studioTab === 'exams' && (
          <Suspense fallback={<ToolFallback />}>
            <ExamAndQuizSuite lang={lang} />
          </Suspense>
        )}

        {studioTab === 'recorder' && (
          <Suspense fallback={<ToolFallback />}>
            <VoiceRecorder lang={lang} />
          </Suspense>
        )}

        {studioTab === 'mushaf' && (
          <Suspense fallback={<ToolFallback />}>
            <MushafReader lang={lang} />
          </Suspense>
        )}

        {studioTab === 'lessons' && (
        <>
        {/* Course Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {courses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => handleSelectCourse(course.id)}
              className={`text-left p-5 rounded-xl border transition-all cursor-pointer ${
                activeCourse?.id === course.id
                  ? 'border-[#0B2545] bg-[#F2F5F9]/80 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-[#0B2545]/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#6B7280] mb-2">
                <span>{lang === 'om' ? course.levelOm : course.levelEn}</span>
                <span dir="rtl" lang="ar" className="font-arabic text-base text-[#A68432]">
                  {course.arabicAccent}
                </span>
              </div>
              <h2 className="font-bold text-[#1F2937] text-base">
                {lang === 'om' ? course.titleOm : course.titleEn}
              </h2>
              <p className="mt-1.5 text-xs text-[#6B7280] leading-relaxed">
                {lang === 'om' ? course.summaryOm : course.summaryEn}
              </p>
              <p className="mt-3 text-xs font-medium text-[#0B2545] tabular-nums">
                {course.lessonCount} {lang === 'om' ? 'barnoota' : 'lessons'} ·{' '}
                {lang === 'om' ? course.accessLabelOm : course.accessLabelEn}
              </p>
            </button>
          ))}
        </div>

        {/* Active Course Lesson Workspace */}
        {activeCourse && activeLesson && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-gray-200 rounded-xl p-6">
            <div className="lg:col-span-4 space-y-2 border-b lg:border-b-0 lg:border-r border-gray-100 pb-4 lg:pb-0 lg:pr-5">
              <h3 className="font-bold text-[#0B2545] text-sm mb-3">
                {lang === 'om' ? activeCourse.titleOm : activeCourse.titleEn}
              </h3>
              {lessons.map((l) => {
                const done = progress[l.id]?.completed;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setActiveLessonId(l.id);
                      setQuizAnswers({});
                      setQuizSubmitted(null);
                    }}
                    className={`w-full text-left px-3 py-3 rounded-lg text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      activeLesson.id === l.id
                        ? 'bg-[#0B2545] text-white font-medium'
                        : 'bg-[#F2F5F9]/70 text-[#1F2937] hover:bg-[#F2F5F9]'
                    }`}
                  >
                    <span className="truncate">{lang === 'om' ? l.titleOm : l.titleEn}</span>
                    {done && (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          activeLesson.id === l.id ? 'text-[#E5C97B]' : 'text-[#16803C]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#6B7280] uppercase">
                  {activeLesson.format === 'video' && <PlayCircle className="w-4 h-4 text-[#0B2545]" />}
                  {activeLesson.format === 'audio' && <Headphones className="w-4 h-4 text-[#0B2545]" />}
                  {activeLesson.format === 'pdf' && <FileText className="w-4 h-4 text-[#0B2545]" />}
                  <span>{activeLesson.format}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeLesson.duration}</span>
                </div>
                {user && activeLesson.format !== 'quiz' && (
                  <button
                    type="button"
                    disabled={saving || progress[activeLesson.id]?.completed}
                    onClick={() => handleCompleteLesson(activeLesson.id)}
                    className="px-3.5 py-2 rounded-lg bg-[#F2F5F9] text-[#0B2545] text-xs font-semibold hover:bg-gray-200 disabled:opacity-60 cursor-pointer"
                  >
                    {progress[activeLesson.id]?.completed
                      ? lang === 'om'
                        ? 'Xumurameera'
                        : 'Completed'
                      : lang === 'om'
                        ? 'Akka Xumurameetti Galmeessi'
                        : 'Mark Complete'}
                  </button>
                )}
              </div>

              <h3 className="text-xl font-bold text-[#1F2937]">
                {lang === 'om' ? activeLesson.titleOm : activeLesson.titleEn}
              </h3>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                {lang === 'om' ? activeLesson.summaryOm : activeLesson.summaryEn}
              </p>

              {activeLesson.arabicSample && (
                <div className="p-6 rounded-xl pattern-royal text-center">
                  <p dir="rtl" lang="ar" className="font-arabic text-3xl text-white leading-relaxed">
                    {activeLesson.arabicSample}
                  </p>
                </div>
              )}

              {activeLesson.format === 'quiz' && quizQuestions.length > 0 && (
                <div className="space-y-5 pt-2">
                  {quizQuestions.map((q, qi) => (
                    <div key={q.id} className="p-4 rounded-xl bg-[#F2F5F9] space-y-2.5">
                      <p className="text-sm font-semibold text-[#1F2937]">
                        {qi + 1}. {lang === 'om' ? q.questionOm : q.questionEn}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt, oi) => (
                          <label
                            key={oi}
                            className="flex items-center gap-2.5 text-sm text-[#374151] cursor-pointer"
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={quizAnswers[q.id] === oi}
                              onChange={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))
                              }
                              className="accent-[#0B2545]"
                            />
                            <span>{lang === 'om' ? opt.om : opt.en}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={handleQuizSubmit}
                      className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] min-h-[44px] cursor-pointer"
                    >
                      {lang === 'om' ? 'Deebii Madaali' : 'Check Answers'}
                    </button>
                    {quizSubmitted !== null && (
                      <p className="text-sm font-semibold text-[#0B2545] tabular-nums">
                        {lang === 'om' ? 'Qabxii keessan:' : 'Score:'} {quizSubmitted}%
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeLesson.format !== 'quiz' && !activeLesson.arabicSample && (
                <div className="p-6 rounded-xl bg-[#F2F5F9] border border-gray-200 text-sm text-[#6B7280]">
                  {lang === 'om'
                    ? 'Qabiyyeen viidiyoo, sagalee yookaan PDF hayyamame yeroo bulchiinsaan galchamu asitti bana.'
                    : 'Authorized course media or PDF link will appear here once uploaded by administration.'}
                </div>
              )}
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
};

export const LibraryPage: React.FC<{
  lang: Language;
  library: LibraryResource[];
  navigate: (r: PageRoute) => void;
}> = ({ lang, library, navigate }) => {
  const [cat, setCat] = useState<'all' | LibraryCategory>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<LibraryResource | null>(null);

  const cats: { id: 'all' | LibraryCategory; om: string; en: string }[] = [
    { id: 'all', om: 'Hunda', en: 'All' },
    { id: 'quran', om: "Qur'aana", en: 'Quran' },
    { id: 'tafsir', om: 'Tafsiira', en: 'Tafsir' },
    { id: 'hadith', om: 'Hadiisa', en: 'Hadith' },
    { id: 'fiqh', om: 'Fiqhii', en: 'Fiqh' },
    { id: 'arabic', om: 'Afaan Arabaa', en: 'Arabic' },
    { id: 'educational_pdfs', om: 'PDF Barnootaa', en: 'Educational PDFs' },
  ];

  const filtered = library.filter((r) => {
    const matchCat = cat === 'all' || r.category === cat;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      r.titleOm.toLowerCase().includes(q) ||
      r.titleEn.toLowerCase().includes(q) ||
      r.author.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.library, lang)}
        subtitle={
          lang === 'om'
            ? 'Kitaabota fi barreeffama barnootaa hayyama dhaabbataatiin dhiyaatan.'
            : 'Categorized Quranic, Tafsir, Hadith, Fiqh, Arabic, and educational PDF resources.'
        }
        crumbLabel={t(UI_COPY.nav.library, lang)}
        arabicAccent="المكتبة"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        {/* Built-in Famous Quran Reciters Audio Widget */}
        <Suspense fallback={<ToolFallback />}>
          <QuranAudioWidget lang={lang} variant="card" defaultMode="surah" />
        </Suspense>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer ${
                  cat === c.id ? 'bg-[#0B2545] text-white' : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
                }`}
              >
                {lang === 'om' ? c.om : c.en}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('mushaf')}
              className="px-4 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] min-h-[42px] whitespace-nowrap cursor-pointer"
            >
              {lang === 'om' ? 'Mushafa Qur’aanaa Bani' : 'Open Mushaf Reader / PDF'}
            </button>
            <div className="relative flex-1 sm:w-64">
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
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((res) => (
            <div
              key={res.id}
              className="p-6 rounded-xl bg-white border border-gray-200 flex flex-col justify-between gap-4 hover:border-[#0B2545]/40 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#0B2545]">
                    <BookOpen className="w-4 h-4 text-[#C8A44D]" />
                    {res.fileFormat}
                  </span>
                  <span>{res.fileSizeLabel}</span>
                </div>
                {res.arabicTitle && (
                  <p dir="rtl" lang="ar" className="font-arabic text-xl text-[#0B2545]">
                    {res.arabicTitle}
                  </p>
                )}
                <h2 className="font-bold text-[#1F2937] text-base">
                  {lang === 'om' ? res.titleOm : res.titleEn}
                </h2>
                <p className="text-xs text-[#6B7280]">{res.author}</p>
                <p className="text-sm text-[#4B5563] leading-relaxed">
                  {lang === 'om' ? res.descriptionOm : res.descriptionEn}
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelected(res)}
                  className="text-sm font-semibold text-[#0B2545] hover:text-[#A68432] cursor-pointer"
                >
                  {t(UI_COPY.home.details, lang)}
                </button>
                {sanitizeExternalUrl(res.downloadUrl) !== '#' && (
                  <a
                    href={sanitizeExternalUrl(res.downloadUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#0B2545] text-white"
                  >
                    {lang === 'om' ? 'Bani / Buufadhu' : 'Open PDF'}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-w-lg w-full bg-white rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#6B7280]">
                  {selected.fileFormat} · {selected.author}
                </p>
                <h3 className="text-lg font-bold text-[#0B2545] mt-1">
                  {lang === 'om' ? selected.titleOm : selected.titleEn}
                </h3>
              </div>
              <button
                type="button"
                aria-label={t(UI_COPY.common.close, lang)}
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg border border-gray-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#374151] leading-relaxed">
              {lang === 'om' ? selected.descriptionOm : selected.descriptionEn}
            </p>
            <div className="p-4 rounded-lg bg-[#F2F5F9] text-xs text-[#6B7280]">
              {sanitizeExternalUrl(selected.downloadUrl) === '#'
                ? lang === 'om'
                  ? 'Liinkiin PDF hayyamame yeroo adminiin dabalamu asitti mul’ata.'
                  : 'Authorized PDF download link will be activated once attached by administration.'
                : selected.downloadUrl}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const FaqPage: React.FC<{
  lang: Language;
  faqs: FaqItem[];
  navigate: (r: PageRoute) => void;
}> = ({ lang, faqs, navigate }) => {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);
  const [group, setGroup] = useState<'all' | FaqGroup>('all');

  const groups: { id: 'all' | FaqGroup; om: string; en: string }[] = [
    { id: 'all', om: 'Hunda', en: 'All' },
    { id: 'admission', om: 'Galmee', en: 'Admission' },
    { id: 'programs', om: 'Barnoota', en: 'Programs' },
    { id: 'fees', om: 'Kaffaltii', en: 'Fees' },
    { id: 'exams', om: 'Qormaata / Ragaa', en: 'Exams & Docs' },
    { id: 'contact', om: 'Quunnamtii', en: 'Contact' },
  ];

  const list = group === 'all' ? faqs : faqs.filter((f) => f.group === group);

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.faq, lang)}
        subtitle={
          lang === 'om'
            ? 'Gaaffilee irra deddeebiin ka’an fi deebii bulchiinsaan sirreeffamu.'
            : 'Expandable frequently asked questions maintained by administration.'
        }
        crumbLabel={t(UI_COPY.nav.faq, lang)}
        arabicAccent="الأسئلة الشائعة"
        navigate={navigate}
      />

      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer ${
                group === g.id ? 'bg-[#0B2545] text-white' : 'bg-[#F2F5F9] text-[#374151] hover:bg-gray-200'
              }`}
            >
              {lang === 'om' ? g.om : g.en}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {list.map((faq) => {
            const open = openId === faq.id;
            return (
              <div
                key={faq.id}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : faq.id)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#1F2937] hover:bg-[#F2F5F9]/60 min-h-[52px] cursor-pointer"
                >
                  <span>{lang === 'om' ? faq.questionOm : faq.questionEn}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#0B2545] shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-6 pb-5 pt-1 text-sm text-[#4B5563] leading-[1.8] border-t border-gray-100">
                    {lang === 'om' ? faq.answerOm : faq.answerEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC<{
  lang: Language;
  settings: SiteSettings;
  navigate: (r: PageRoute) => void;
}> = ({ lang, settings, navigate }) => {
  const [fullName, setFullName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) return; // basic bot trap
    if (fullName.trim().length < 2 || contactInfo.trim().length < 4 || message.trim().length < 5) {
      setStatus('error');
      return;
    }
    setStatus('sending');
    try {
      await submitContactMessage({ fullName, contactInfo, topic, message });
      setStatus('sent');
      setFullName('');
      setContactInfo('');
      setMessage('');
    } catch (error) {
      console.error('Contact message error:', error);
      setStatus('error');
    }
  };

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.nav.contact, lang)}
        subtitle={
          lang === 'om'
            ? 'Gaaffii barnootaa, galmee yookaan quunnamtii biroof ergaa nuuf ergaa.'
            : 'Reach out with questions regarding programs, admissions, or community events.'
        }
        crumbLabel={t(UI_COPY.nav.contact, lang)}
        arabicAccent="تواصل معنا"
        navigate={navigate}
      />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#F2F5F9] border border-gray-200 rounded-xl p-6 space-y-5 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0B2545] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#6B7280]">{lang === 'om' ? 'Teessoo' : 'Address'}</p>
                <p className="font-medium text-[#1F2937]">{settings.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#0B2545] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#6B7280]">
                  {lang === 'om' ? 'Bilbila / WhatsApp' : 'Phone / WhatsApp'}
                </p>
                <p className="font-medium text-[#1F2937] tabular-nums">{settings.phone}</p>
                <p className="text-xs text-[#6B7280] tabular-nums">WhatsApp: {settings.whatsapp}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#0B2545] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#6B7280]">Email</p>
                <p className="font-medium text-[#1F2937] break-all">{settings.email}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-gray-200">
              <p className="text-xs text-[#6B7280]">
                {lang === 'om' ? 'Sa’aatii Hojii' : 'Office Hours'}
              </p>
              <p className="font-medium text-[#1F2937] tabular-nums mt-0.5">{settings.officeHours}</p>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="h-[320px] rounded-xl border border-slate-200 bg-[#F2F5F9] flex items-center justify-center text-xs text-slate-600">
                {lang === 'om' ? 'Kaartaa fe’aa jira...' : 'Loading map...'}
              </div>
            }
          >
            <CampusMap lang={lang} heightClass="h-[320px]" />
          </Suspense>
        </div>

        <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#0B2545] mb-5">
            {lang === 'om' ? 'Ergaa Nuuf Ergaa' : 'Send a Message'}
          </h2>

          {status === 'sent' && (
            <div className="mb-5 p-4 rounded-lg bg-green-50 border border-[#16803C]/30 text-sm text-[#16803C] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'om'
                  ? 'Ergaan keessan milkaa’inaan ergameera. Galatoomaa!'
                  : 'Your message has been delivered to administration. Thank you!'}
              </span>
            </div>
          )}

          {status === 'error' && (
            <div className="mb-5 p-4 rounded-lg bg-red-50 border border-[#B42318]/30 text-sm text-[#B42318]">
              {lang === 'om'
                ? 'Maaloo dirree barbaachisan hunda sirriitti guutaa.'
                : 'Please complete all required fields properly and try again.'}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  {lang === 'om' ? 'Maqaa Guutuu' : 'Full Name'} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  {lang === 'om' ? 'Bilbila ykn Email' : 'Phone or Email'} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                {lang === 'om' ? 'Mata Duree' : 'Topic'} *
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-[44px]"
              >
                <option value="General Inquiry">{lang === 'om' ? 'Gaaffii Waliigalaa' : 'General Inquiry'}</option>
                <option value="Admission">{lang === 'om' ? 'Galmee Barattootaa' : 'Student Admission'}</option>
                <option value="Programs">{lang === 'om' ? 'Sagantaalee Barnootaa' : 'Programs'}</option>
                <option value="Partnership">{lang === 'om' ? 'Tumsa fi Deeggarsa' : 'Partnership & Support'}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                {lang === 'om' ? 'Ergaa Keessan' : 'Message'} *
              </label>
              <textarea
                rows={5}
                required
                minLength={5}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            <p className="text-xs text-[#6B7280] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0B2545] shrink-0" />
              <span>
                {lang === 'om'
                  ? 'Ergaan keessan nageenyaan gara bulchiinsaa qofa ergama.'
                  : 'Your inquiry is stored privately and visible only to authorized administrators.'}
              </span>
            </p>
            <button
              type="submit"
              disabled={status === 'sending'}
              className="px-6 py-3 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] disabled:opacity-60 inline-flex items-center gap-2 min-h-[46px] cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {status === 'sending'
                  ? lang === 'om'
                    ? 'Ergamaa jira...'
                    : 'Sending...'
                  : lang === 'om'
                    ? 'Ergaa Ergi'
                    : 'Send Message'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC<{
  lang: Language;
  navigate: (r: PageRoute) => void;
}> = ({ lang, navigate }) => (
  <div>
    <PageBanner
      lang={lang}
      title={t(UI_COPY.nav.privacy, lang)}
      subtitle={
        lang === 'om'
          ? 'Imaammata eegumsa odeeffannoo barattootaa, maatii fi daawwattootaa.'
          : 'How Markaza Qur’aanaa protects student admission data and visitor inquiries.'
      }
      crumbLabel={t(UI_COPY.nav.privacy, lang)}
      navigate={navigate}
    />
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-6 text-[15px] text-[#374151] leading-[1.85]">
      <p>
        {lang === 'om'
          ? 'Markaza Qur’aanaa odeeffannoo barattootaa, maatii fi iyyattoota galmee kabaja fi nageenya olaanaadhaan qaba.'
          : 'Markaza Qur’aanaa treats all student, parent, and applicant records with strict confidentiality.'}
      </p>
      <h2 className="text-xl font-bold text-[#0B2545]">
        {lang === 'om' ? 'Odeeffannoo Walitti Qabnu' : 'Information Collected'}
      </h2>
      <p>
        {lang === 'om'
          ? 'Foormii galmee irratti maqaa, guyyaa dhalootaa, bilbila, teessoo, odeeffannoo maatii fi filannoo sagantaa qofa barbaanna.'
          : 'Admission forms collect only essential student and guardian details required to review program enrollment.'}
      </p>
      <h2 className="text-xl font-bold text-[#0B2545]">
        {lang === 'om' ? 'Nageenya fi Hordoffii Haala Galmee' : 'Access Control & Status Tracking'}
      </h2>
      <p>
        {lang === 'om'
          ? 'Ragaan dhuunfaa galmee bulchiinsa hayyamame qofaaf banaa dha. Fuulli hordoffii haala galmee odeeffannoo dhuunfaa kamiyyuu hin mul’isu; lakkoofsa galmee fi bilbila maatii qofa fayyadama.'
          : 'Private admission records are strictly restricted to authorized administrators. Public status tracking exposes no personal details and requires both the application number and guardian phone number.'}
      </p>
    </div>
  </div>
);

export const NotFoundPage: React.FC<{
  lang: Language;
  navigate: (r: PageRoute) => void;
}> = ({ lang, navigate }) => (
  <div className="max-w-[700px] mx-auto px-4 py-24 text-center space-y-5">
    <p className="text-5xl font-bold text-[#0B2545] tabular-nums">404</p>
    <h1 className="text-2xl font-bold text-[#1F2937]">
      {lang === 'om' ? 'Fuulli barbaaddan hin argamne' : 'Page not found'}
    </h1>
    <button
      type="button"
      onClick={() => navigate('home')}
      className="px-6 py-3 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] min-h-[46px] cursor-pointer"
    >
      {t(UI_COPY.common.backHome, lang)}
    </button>
  </div>
);
