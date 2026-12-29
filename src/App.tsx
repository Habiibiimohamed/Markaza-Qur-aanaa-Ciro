import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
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
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPortal } from './components/AuthPortal';

function parseHash(): { route: PageRoute; param?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { route: 'home' };
  const [head, ...rest] = raw.split('/');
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
    'faq',
    'contact',
    'privacy',
    'auth',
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
    window.addEventListener('hashchange', onHash);
    return () => {
      unsub();
      window.removeEventListener('hashchange', onHash);
    };
  }, [loadPortal]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const navigate = useCallback((route: PageRoute, param?: string) => {
    const nextHash = param ? `#/${route}/${param}` : `#/${route === 'home' ? '' : route}`;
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
        );
      case 'admin':
        return (
          <AdminDashboard
            lang={lang}
            user={user}
            authReady={authReady}
            initialSection={param}
            onContentUpdated={loadPortal}
            navigate={navigate}
          />
        );
      default:
        return <NotFoundPage lang={lang} navigate={navigate} />;
    }
  };

  const isAdminView = navState.route === 'admin';

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-[#1F2937]">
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
