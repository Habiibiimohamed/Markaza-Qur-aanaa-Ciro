import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { Language, PageRoute, UserProfile } from './types';
import {
  DEFAULT_ACHIEVEMENTS,
  DEFAULT_COURSES,
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_LIBRARY,
  DEFAULT_NEWS,
  DEFAULT_PROGRAMS,
  DEFAULT_SETTINGS,
  DEFAULT_TEACHERS,
} from './data/defaults';
import { auth } from './lib/firebase';
import {
  fetchOrCreateUserProfile,
  fetchPublicPortalData,
  PublicPortalData,
} from './lib/portalService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer, Header } from './components/Layout';
import { HomePage } from './components/HomePage';
import { AboutPage, ProgramDetailPage, ProgramsPage } from './components/AboutAndPrograms';
import { AdmissionPage } from './components/AdmissionPage';
import {
  AchievementsPage,
  GalleryPage,
  NewsDetailPage,
  NewsPage,
  TeacherDetailPage,
  TeachersPage,
} from './components/CommunityPages';
import {
  ContactPage,
  ELearningPage,
  FaqPage,
  LibraryPage,
  NotFoundPage,
  PrivacyPage,
} from './components/LearningAndInfoPages';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AuthPortal = lazy(() =>
  import('./components/AuthPortal').then((m) => ({ default: m.AuthPortal }))
);
const MushafReader = lazy(() =>
  import('./components/MushafReader').then((m) => ({ default: m.MushafReader }))
);
const MultiTenantRegistrationShell = lazy(() =>
  import('./components/shared/MultiTenantRegistrationShell').then((m) => ({
    default: m.MultiTenantRegistrationShell,
  }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 bg-[#F2F5F9]">
    <Loader2 className="w-8 h-8 animate-spin text-[#0B2545]" />
    <p className="text-sm font-medium text-slate-600">Loading module...</p>
  </div>
);

function parseHash(): { route: PageRoute; param?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { route: 'home' };
  const [head, ...rest] = raw.split('/');
  if (head === 'register' && rest[0] === 'student') {
    return { route: 'register-student' };
  }
  if (head === 'register' && rest[0] === 'teacher') {
    return { route: 'register-teacher' };
  }
  const param = rest.join('/') || undefined;
  const known: PageRoute[] = [
    'home',
    'about',
    'programs',
    'program-detail',
    'admission',
    'teachers',
    'teacher-detail',
    'achievements',
    'news',
    'news-detail',
    'gallery',
    'elearning',
    'library',
    'mushaf',
    'faq',
    'contact',
    'privacy',
    'auth',
    'register-student',
    'register-teacher',
    'admin',
  ];
  if (known.includes(head as PageRoute)) {
    return { route: head as PageRoute, param };
  }
  return { route: 'not-found' };
}

export default function App() {
  const [lang, setLang] = useState<Language>('om');
  const [navState, setNavState] = useState<{ route: PageRoute; param?: string }>(() =>
    parseHash()
  );
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [portalData, setPortalData] = useState<PublicPortalData>({
    settings: DEFAULT_SETTINGS,
    programs: DEFAULT_PROGRAMS,
    teachers: DEFAULT_TEACHERS,
    achievements: DEFAULT_ACHIEVEMENTS,
    news: DEFAULT_NEWS,
    gallery: DEFAULT_GALLERY,
    courses: DEFAULT_COURSES,
    library: DEFAULT_LIBRARY,
    faqs: DEFAULT_FAQS,
    loadedFromDb: false,
  });

  const loadPortal = useCallback(async () => {
    const data = await fetchPublicPortalData();
    setPortalData(data);
  }, []);

  useEffect(() => {
    loadPortal();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        fetchOrCreateUserProfile(nextUser)
          .then(setUserProfile)
          .catch(() => setUserProfile(null));
      } else {
        setUserProfile(null);
      }
    });
    const onHash = () => setNavState(parseHash());
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      unsub();
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, [loadPortal]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const navigate = useCallback((route: PageRoute, param?: string) => {
    const nextHash =
      route === 'register-student'
        ? '#/register/student'
        : route === 'register-teacher'
          ? '#/register/teacher'
          : param
            ? `#/${route}/${param}`
            : `#/${route === 'home' ? '' : route}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setNavState({ route, param });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderPage = () => {
    const { route, param } = navState;
    switch (route) {
      case 'home':
        return (
          <HomePage
            lang={lang}
            settings={portalData.settings}
            programs={portalData.programs}
            news={portalData.news}
            achievements={portalData.achievements}
            gallery={portalData.gallery}
            navigate={navigate}
          />
        );
      case 'about':
        return (
          <AboutPage
            lang={lang}
            settings={portalData.settings}
            teachers={portalData.teachers}
            navigate={navigate}
          />
        );
      case 'programs':
        return (
          <ProgramsPage
            lang={lang}
            programs={portalData.programs}
            navigate={navigate}
          />
        );
      case 'program-detail': {
        const prog =
          portalData.programs.find((p) => p.slug === param || p.id === param) ||
          portalData.programs[0];
        return prog ? (
          <ProgramDetailPage lang={lang} program={prog} navigate={navigate} />
        ) : (
          <NotFoundPage lang={lang} navigate={navigate} />
        );
      }
      case 'admission':
        return (
          <AdmissionPage
            lang={lang}
            settings={portalData.settings}
            programs={portalData.programs}
            preselectedProgramId={param}
            navigate={navigate}
          />
        );
      case 'teachers':
        return (
          <TeachersPage
            lang={lang}
            teachers={portalData.teachers}
            navigate={navigate}
          />
        );
      case 'teacher-detail': {
        const teacher =
          portalData.teachers.find((t) => t.id === param) || portalData.teachers[0];
        return teacher ? (
          <TeacherDetailPage lang={lang} teacher={teacher} navigate={navigate} />
        ) : (
          <NotFoundPage lang={lang} navigate={navigate} />
        );
      }
      case 'achievements':
        return (
          <AchievementsPage
            lang={lang}
            achievements={portalData.achievements}
            navigate={navigate}
          />
        );
      case 'news':
        return (
          <NewsPage lang={lang} news={portalData.news} navigate={navigate} />
        );
      case 'news-detail': {
        const article = portalData.news.find((n) => n.id === param) || portalData.news[0];
        const related = portalData.news.filter((n) => n.id !== article?.id && n.status === 'published');
        return article ? (
          <NewsDetailPage
            lang={lang}
            article={article}
            related={related}
            navigate={navigate}
          />
        ) : (
          <NotFoundPage lang={lang} navigate={navigate} />
        );
      }
      case 'gallery':
        return (
          <GalleryPage lang={lang} gallery={portalData.gallery} navigate={navigate} />
        );
      case 'elearning':
        return (
          <ELearningPage
            lang={lang}
            courses={portalData.courses}
            user={user}
            navigate={navigate}
          />
        );
      case 'library':
        return (
          <LibraryPage lang={lang} library={portalData.library} navigate={navigate} />
        );
      case 'faq':
        return (
          <FaqPage lang={lang} faqs={portalData.faqs} navigate={navigate} />
        );
      case 'contact':
        return (
          <ContactPage lang={lang} settings={portalData.settings} navigate={navigate} />
        );
      case 'privacy':
        return <PrivacyPage lang={lang} navigate={navigate} />;
      case 'auth':
        return (
          <Suspense fallback={<RouteLoadingFallback />}>
            <AuthPortal
              lang={lang}
              user={user}
              authReady={authReady}
              userProfile={userProfile}
              onProfileChange={setUserProfile}
              programs={portalData.programs}
              courses={portalData.courses}
              navigate={navigate}
            />
          </Suspense>
        );
      case 'mushaf':
        return (
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
            <Suspense fallback={<RouteLoadingFallback />}>
              <MushafReader lang={lang} />
            </Suspense>
          </div>
        );
      case 'register-student':
        return (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-[#A68432]">Dedicated Student Registration</p>
              <h1 className="font-display text-3xl font-bold text-[#0B2545]">
                {lang === 'om' ? 'Galmee Barattootaa' : 'Student Registration Portal'}
              </h1>
              <p className="text-sm text-slate-600">
                {lang === 'om'
                  ? 'Liinkii qofaa barattoota haaraa galmeessuuf qophaa’e.'
                  : 'Standalone link for enrolling new students into our 12 programs and 6 branches.'}
              </p>
            </div>
            <Suspense fallback={<RouteLoadingFallback />}>
              <MultiTenantRegistrationShell
                open={true}
                onClose={() => navigate('home')}
                context="public"
                defaultPersonType="student"
              />
            </Suspense>
          </div>
        );
      case 'register-teacher':
        return (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-[#A68432]">Dedicated Teacher Registration</p>
              <h1 className="font-display text-3xl font-bold text-[#0B2545]">
                {lang === 'om' ? 'Galmee Barsiisotaa' : 'Teacher Registration Portal'}
              </h1>
              <p className="text-sm text-slate-600">
                {lang === 'om'
                  ? 'Liinkii qofaa barsiisotaa fi ustaazotaaf qophaa’e.'
                  : 'Standalone link for registering Quran & Islamic sciences instructors.'}
              </p>
            </div>
            <Suspense fallback={<RouteLoadingFallback />}>
              <MultiTenantRegistrationShell
                open={true}
                onClose={() => navigate('home')}
                context="public"
                defaultPersonType="teacher"
              />
            </Suspense>
          </div>
        );
      case 'admin':
        return (
          <Suspense fallback={<RouteLoadingFallback />}>
            <AdminDashboard
              lang={lang}
              user={user}
              authReady={authReady}
              initialSection={param}
              onContentUpdated={loadPortal}
              navigate={navigate}
            />
          </Suspense>
        );
      default:
        return <NotFoundPage lang={lang} navigate={navigate} />;
    }
  };

  const isAdminView = navState.route === 'admin';

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-[#1F2937]">
        {mapsQuotaExceeded && (
          <div className="sticky top-0 z-50 w-full bg-amber-100 border-b border-amber-300 px-4 py-2 text-xs text-amber-950 flex flex-wrap items-center justify-center gap-2 text-center">
            <span>
              Google Maps demo quota limit has been reached. To continue viewing live maps, configure your own Google Maps Platform API key.
            </span>
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noreferrer"
              className="font-bold underline hover:text-amber-900"
            >
              Learn how to fix this
            </a>
          </div>
        )}
        {!isAdminView && (
          <Header
            lang={lang}
            setLang={setLang}
            route={navState.route}
            navigate={navigate}
            brandName={portalData.settings.brandName}
            isSignedIn={Boolean(user)}
            userRole={userProfile?.role || null}
          />
        )}
        <main className="flex-1">{renderPage()}</main>
        {!isAdminView && (
          <Footer lang={lang} settings={portalData.settings} navigate={navigate} />
        )}
      </div>
    </ErrorBoundary>
  );
}
