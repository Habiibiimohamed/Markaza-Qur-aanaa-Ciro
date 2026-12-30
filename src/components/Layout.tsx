import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Globe,
  Mail,
  MapPin,
  Menu,
  Phone,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { Language, PageRoute, SiteSettings, UserRole } from '../types';
import { isStaffRole } from '../data/rbac';
import { t, UI_COPY } from '../data/translations';
import { sanitizeExternalUrl } from '../lib/crypto';
import { BrandMark } from './GeometricArt';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  lang: Language;
  setLang: (l: Language) => void;
  route: PageRoute;
  navigate: (r: PageRoute, param?: string) => void;
  brandName: string;
  isSignedIn?: boolean;
  userRole?: UserRole | null;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  setLang,
  route,
  navigate,
  brandName,
  isSignedIn = false,
  userRole = null,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const primaryLinks: { id: PageRoute; label: string }[] = [
    { id: 'home', label: t(UI_COPY.nav.home, lang) },
    { id: 'about', label: t(UI_COPY.nav.about, lang) },
    { id: 'programs', label: t(UI_COPY.nav.programs, lang) },
    { id: 'news', label: t(UI_COPY.nav.news, lang) },
    { id: 'contact', label: t(UI_COPY.nav.contact, lang) },
  ];

  const moreLinks: { id: PageRoute; label: string }[] = [
    { id: 'admission', label: t(UI_COPY.nav.admission, lang) },
    { id: 'teachers', label: t(UI_COPY.nav.teachers, lang) },
    { id: 'achievements', label: t(UI_COPY.nav.achievements, lang) },
    { id: 'gallery', label: t(UI_COPY.nav.gallery, lang) },
    { id: 'elearning', label: t(UI_COPY.nav.elearning, lang) },
    { id: 'library', label: t(UI_COPY.nav.library, lang) },
    { id: 'faq', label: t(UI_COPY.nav.faq, lang) },
  ];

  const allMobileLinks: { id: PageRoute; label: string }[] = [
    { id: 'home', label: t(UI_COPY.nav.home, lang) },
    { id: 'about', label: t(UI_COPY.nav.about, lang) },
    { id: 'programs', label: t(UI_COPY.nav.programs, lang) },
    { id: 'admission', label: t(UI_COPY.nav.admission, lang) },
    { id: 'teachers', label: t(UI_COPY.nav.teachers, lang) },
    { id: 'achievements', label: t(UI_COPY.nav.achievements, lang) },
    { id: 'news', label: t(UI_COPY.nav.news, lang) },
    { id: 'gallery', label: t(UI_COPY.nav.gallery, lang) },
    { id: 'elearning', label: t(UI_COPY.nav.elearning, lang) },
    { id: 'library', label: t(UI_COPY.nav.library, lang) },
    { id: 'faq', label: t(UI_COPY.nav.faq, lang) },
    { id: 'contact', label: t(UI_COPY.nav.contact, lang) },
  ];

  const isActive = (id: PageRoute) => {
    if (route === 'program-detail' && id === 'programs') return true;
    if (route === 'news-detail' && id === 'news') return true;
    if (route === 'teacher-detail' && id === 'teachers') return true;
    return route === id;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200/90">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand mark & single-line wordmark */}
        <button
          type="button"
          onClick={() => {
            navigate('home');
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="font-display font-bold text-[17px] tracking-tight text-[#0B2545] whitespace-nowrap">
            {brandName}
          </span>
        </button>

        {/* Zone 2: Desktop single-line nav links + More dropdown */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#1F2937]"
        >
          {primaryLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => navigate(link.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                isActive(link.id)
                  ? 'border-[#C8A44D] text-[#0B2545]'
                  : 'border-transparent text-[#374151] hover:text-[#0B2545]'
              }`}
            >
              {link.label}
            </button>
          ))}

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                moreLinks.some((m) => isActive(m.id))
                  ? 'border-[#C8A44D] text-[#0B2545]'
                  : 'border-transparent text-[#374151] hover:text-[#0B2545]'
              }`}
            >
              <span>{t(UI_COPY.nav.more, lang)}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-3 w-56 bg-white border border-gray-200 rounded-xl shadow-lg py-2 z-50">
                {moreLinks.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setMoreOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                      isActive(item.id)
                        ? 'bg-[#F2F5F9] text-[#0B2545] font-semibold'
                        : 'text-[#1F2937] hover:bg-[#F2F5F9] hover:text-[#0B2545]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Language selector + Primary Admission CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton lang={lang} variant="header" />
          <button
            type="button"
            onClick={() => setLang(lang === 'om' ? 'en' : 'om')}
            aria-label="Switch language between Afaan Oromoo and English"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-[#1F2937] hover:border-[#0B2545] hover:text-[#0B2545] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            title={lang === 'om' ? 'Switch to English' : 'Gara Afaan Oromootti Jijjiiri'}
          >
            <Globe className="w-3.5 h-3.5 text-[#0B2545]" />
            <span>{lang === 'om' ? 'OM · EN' : 'EN · OM'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate(isSignedIn && isStaffRole(userRole) ? 'admin' : 'auth');
              setMobileOpen(false);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C8A44D]/70 bg-[#F8F2E2]/55 text-xs font-semibold text-[#0B2545] hover:bg-[#F8F2E2] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#A68432]" />
            <span>
              {isSignedIn
                ? isStaffRole(userRole)
                  ? 'Admin'
                  : t(UI_COPY.nav.account, lang)
                : t(UI_COPY.nav.signIn, lang)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('admission');
              setMobileOpen(false);
            }}
            className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-semibold hover:bg-[#071A33] transition-colors whitespace-nowrap shrink-0 min-h-[40px] sm:min-h-[44px] cursor-pointer"
          >
            {t(UI_COPY.nav.registerNow, lang)}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-gray-200 text-[#0B2545] hover:bg-[#F2F5F9] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-gray-200 bg-white max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="px-4 py-4 space-y-1">
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-gray-100">
              <span className="text-xs font-medium text-[#6B7280]">
                {lang === 'om' ? 'Afaan / Language' : 'Language / Afaan'}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-[#F2F5F9]">
                <button
                  type="button"
                  onClick={() => setLang('om')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors min-h-[36px] ${
                    lang === 'om' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#6B7280]'
                  }`}
                >
                  Afaan Oromoo
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors min-h-[36px] ${
                    lang === 'en' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#6B7280]'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="pb-2 mb-2 border-b border-gray-100">
              <PWAInstallButton lang={lang} variant="banner" />
            </div>

            {allMobileLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  navigate(link.id);
                  setMobileOpen(false);
                }}
                className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                  isActive(link.id)
                    ? 'bg-[#F2F5F9] text-[#0B2545] font-semibold'
                    : 'text-[#1F2937] hover:bg-[#F2F5F9]'
                }`}
              >
                {link.label}
              </button>
            ))}

            <div className="pt-2 mt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  navigate(isSignedIn && isStaffRole(userRole) ? 'admin' : 'auth');
                  setMobileOpen(false);
                }}
                className="w-full text-left px-3 py-3 rounded-lg bg-[#F8F2E2] text-[#0B2545] text-sm font-semibold flex items-center gap-2 min-h-[44px]"
              >
                <UserCheck className="w-4 h-4 text-[#A68432]" />
                <span>
                  {isSignedIn
                    ? isStaffRole(userRole)
                      ? t(UI_COPY.nav.adminPortal, lang)
                      : t(UI_COPY.nav.account, lang)
                    : t(UI_COPY.nav.signIn, lang)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export const PageBanner: React.FC<{
  lang: Language;
  title: string;
  subtitle: string;
  crumbLabel: string;
  arabicAccent?: string;
  navigate: (r: PageRoute) => void;
}> = ({ lang, title, subtitle, crumbLabel, arabicAccent, navigate }) => (
  <section className="pattern-royal text-white border-b border-[#C8A44D]/30">
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
      <div className="max-w-2xl">
        <nav aria-label="Breadcrumb" className="text-xs text-blue-100/80 mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {t(UI_COPY.nav.home, lang)}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#E5C97B] font-medium">{crumbLabel}</span>
        </nav>
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-tight text-white">
          {title}
        </h1>
        <p className="mt-3 text-base text-blue-50/90 leading-relaxed max-w-xl">
          {subtitle}
        </p>
      </div>
      {arabicAccent && (
        <p
          dir="rtl"
          lang="ar"
          className="font-arabic text-3xl sm:text-4xl text-[#E5C97B]/90 shrink-0"
        >
          {arabicAccent}
        </p>
      )}
    </div>
  </section>
);

export const Footer: React.FC<{
  lang: Language;
  setLang?: (l: Language) => void;
  settings: SiteSettings;
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, setLang, settings, navigate }) => (
  <footer className="bg-[#071A33] text-blue-50/90 border-t border-[#C8A44D]/25">
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="font-display font-bold text-lg text-white">{settings.brandName}</span>
        </div>
        <p className="text-sm text-blue-100/80 leading-relaxed">
          {lang === 'om' ? settings.missionOm : settings.missionEn}
        </p>
        <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#E5C97B]">
          وَعَلَّمَكَ مَا لَمْ تَكُنْ تَعْلَمُ
        </p>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-4">
          {lang === 'om' ? 'Fuulota Ijoo' : 'Quick Links'}
        </h3>
        <ul className="space-y-2.5 text-sm">
          {(
            [
              ['about', UI_COPY.nav.about],
              ['programs', UI_COPY.nav.programs],
              ['admission', UI_COPY.nav.admission],
              ['teachers', UI_COPY.nav.teachers],
              ['achievements', UI_COPY.nav.achievements],
              ['news', UI_COPY.nav.news],
            ] as const
          ).map(([id, label]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => navigate(id)}
                className="text-blue-100/80 hover:text-[#E5C97B] transition-colors cursor-pointer"
              >
                {t(label, lang)}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-4">
          {lang === 'om' ? 'Madda Barnootaa' : 'Resources'}
        </h3>
        <ul className="space-y-2.5 text-sm">
          {(
            [
              ['gallery', UI_COPY.nav.gallery],
              ['elearning', UI_COPY.nav.elearning],
              ['library', UI_COPY.nav.library],
              ['faq', UI_COPY.nav.faq],
              ['contact', UI_COPY.nav.contact],
              ['privacy', UI_COPY.nav.privacy],
            ] as const
          ).map(([id, label]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => navigate(id)}
                className="text-blue-100/80 hover:text-[#E5C97B] transition-colors cursor-pointer"
              >
                {t(label, lang)}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3 text-sm">
        <h3 className="text-sm font-semibold text-white mb-4">
          {lang === 'om' ? 'Teessoo fi Quunnamtii' : 'Contact Information'}
        </h3>
        <p className="flex items-start gap-2.5 text-blue-100/85">
          <MapPin className="w-4 h-4 text-[#C8A44D] shrink-0 mt-0.5" />
          <span>{settings.address}</span>
        </p>
        <p className="flex items-center gap-2.5 text-blue-100/85">
          <Phone className="w-4 h-4 text-[#C8A44D] shrink-0" />
          <span className="tabular-nums">{settings.phone}</span>
        </p>
        <p className="flex items-center gap-2.5 text-blue-100/85">
          <Mail className="w-4 h-4 text-[#C8A44D] shrink-0" />
          <span className="break-all">{settings.email}</span>
        </p>
        <div className="pt-2 flex items-center gap-4 text-xs text-blue-100/75">
          {sanitizeExternalUrl(settings.facebookUrl) !== '#' && (
            <a
              href={sanitizeExternalUrl(settings.facebookUrl)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#E5C97B]"
            >
              Facebook
            </a>
          )}
          {sanitizeExternalUrl(settings.telegramUrl) !== '#' && (
            <a
              href={sanitizeExternalUrl(settings.telegramUrl)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#E5C97B]"
            >
              Telegram
            </a>
          )}
          {sanitizeExternalUrl(settings.youtubeUrl) !== '#' && (
            <a
              href={sanitizeExternalUrl(settings.youtubeUrl)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#E5C97B]"
            >
              YouTube
            </a>
          )}
        </div>
      </div>
    </div>

    <div className="border-t border-white/10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-blue-100/75">
        <p>
          © {new Date().getFullYear()} {settings.brandName}.{' '}
          {lang === 'om' ? 'Mirgi hundi seeraan eegamaa dha.' : 'All rights reserved.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
          {setLang && (
            <button
              type="button"
              onClick={() => setLang(lang === 'om' ? 'en' : 'om')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#C8A44D]/50 text-[#E5C97B] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Globe className="w-3 h-3" />
              <span>{lang === 'om' ? 'Afaan Oromoo (OM)' : 'English (EN)'}</span>
            </button>
          )}
          <PWAInstallButton lang={lang} variant="footer" />
          <button
            type="button"
            onClick={() => navigate('live-sessions')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {lang === 'om' ? 'Barnoota Live' : 'Live Sessions'}
          </button>
          <button
            type="button"
            onClick={() => navigate('register-student')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {lang === 'om' ? 'Galmee Barataa' : 'Student Registration'}
          </button>
          <button
            type="button"
            onClick={() => navigate('register-teacher')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {lang === 'om' ? 'Galmee Barsiisaa' : 'Teacher Registration'}
          </button>
          <button
            type="button"
            onClick={() => navigate('register-board')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {lang === 'om' ? 'Galmee Boordii' : 'Board Registration'}
          </button>
          <button
            type="button"
            onClick={() => navigate('mushaf')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {lang === 'om' ? 'Mushafa Qur’aanaa' : 'Mushaf Quran'}
          </button>
          <button
            type="button"
            onClick={() => navigate('privacy')}
            className="hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            {t(UI_COPY.nav.privacy, lang)}
          </button>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="inline-flex items-center gap-1.5 text-blue-100/70 hover:text-[#E5C97B] transition-colors cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{t(UI_COPY.nav.adminPortal, lang)}</span>
          </button>
        </div>
      </div>
    </div>
  </footer>
);
