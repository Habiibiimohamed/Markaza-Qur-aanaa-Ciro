import React, { useState } from 'react';
import {
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  Globe,
  GraduationCap,
  Radio,
  Shield,
  Users,
} from 'lucide-react';
import { Language, PageRoute } from '../types';

interface PortalLinkItem {
  id: string;
  route: PageRoute;
  hashPath: string;
  labelOm: string;
  labelEn: string;
  descOm: string;
  descEn: string;
  icon: React.ReactNode;
}

const PORTAL_LINKS: PortalLinkItem[] = [
  {
    id: 'public',
    route: 'home',
    hashPath: '#/',
    labelOm: 'Liinkii Fuula Publicii',
    labelEn: 'Public Portal Link',
    descOm: 'Odeeffannoo markazaa, sagantaalee 12, Aayaa guyyaa fi galmee kabajaa.',
    descEn: 'Homepage, 12 courses, Daily Ayah, Honor Roll, and Mushaf reader.',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    id: 'student-reg',
    route: 'register-student',
    hashPath: '#/register/student',
    labelOm: 'Liinkii Galmee Barattootaa',
    labelEn: 'Student Registration Link',
    descOm: 'Fuula galmee barattootaa adda baafame (qofaa).',
    descEn: 'Direct standalone page for enrolling new students.',
    icon: <GraduationCap className="w-4 h-4" />,
  },
  {
    id: 'teacher-reg',
    route: 'register-teacher',
    hashPath: '#/register/teacher',
    labelOm: 'Liinkii Galmee Barsiisotaa',
    labelEn: 'Teacher Registration Link',
    descOm: 'Fuula galmee barsiisotaa adda baafame (qofaa).',
    descEn: 'Direct standalone page for onboarding Quran instructors.',
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: 'board-reg',
    route: 'register-board',
    hashPath: '#/register/board',
    labelOm: 'Galmee Boordii & Bulchiinsaa',
    labelEn: 'Board & Management Registration',
    descOm: 'Miseensota boordii fi gaggeessitoota gahee isaanii waliin galmeessi.',
    descEn: 'Register school board and executive management members with roles.',
    icon: <Briefcase className="w-4 h-4" />,
  },
  {
    id: 'live-sessions',
    route: 'live-sessions',
    hashPath: '#/live-sessions',
    labelOm: 'Kutaalee Barnootaa Live',
    labelEn: 'Live Study Sessions Link',
    descOm: 'Kutaalee halaqah kallattii seeni, hirmaannaa galmeessi.',
    descEn: 'Join active live study circles and open the classroom studio.',
    icon: <Radio className="w-4 h-4" />,
  },
  {
    id: 'admin',
    route: 'admin',
    hashPath: '#/admin',
    labelOm: 'Liinkii Admin Console',
    labelEn: 'Admin Portal Link',
    descOm: 'Bulchiinsa faayinaansii, ID PDF/PNG, boordii fi gabaasawwan.',
    descEn: 'Protected console: Finance, ID cards, Board, Exams & Reports.',
    icon: <Shield className="w-4 h-4" />,
  },
];

export const PortalLinksCard: React.FC<{
  lang: Language;
  navigate: (r: PageRoute, param?: string) => void;
}> = ({ lang, navigate }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getFullUrl = (hashPath: string) =>
    `${window.location.origin}${window.location.pathname}${hashPath}`;

  const handleCopy = (item: PortalLinkItem) => {
    const full = getFullUrl(item.hashPath);
    navigator.clipboard?.writeText(full).catch(() => {});
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2200);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
      <div>
        <p className="text-xs font-semibold text-[#A68432]">
          {lang === 'om' ? 'Liinkiiwwan Addaa' : 'Dedicated Direct Portal & Registration Links'}
        </p>
        <h3 className="font-display text-xl font-bold text-[#0B2545] mt-0.5">
          {lang === 'om'
            ? 'Liinkii Barataa, Barsiisaa, Boordii, Live & Admin'
            : 'Direct Access for Every Role & Registration Flow'}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {PORTAL_LINKS.map((item) => {
          const isCopied = copiedId === item.id;
          const fullUrl = getFullUrl(item.hashPath);
          return (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-[#F2F5F9] border border-slate-200 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0B2545] flex items-center gap-2">
                  <span className="text-[#A68432]">{item.icon}</span>
                  <span>{lang === 'om' ? item.labelOm : item.labelEn}</span>
                </p>
                <p className="text-xs text-slate-600">
                  {lang === 'om' ? item.descOm : item.descEn}
                </p>
                <p className="text-[11px] font-mono text-slate-500 break-all pt-0.5">
                  {item.hashPath}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={fullUrl}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.route);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#071A33] cursor-pointer"
                >
                  <span>{lang === 'om' ? 'Bani' : 'Open Page'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(item)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0B2545] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>{lang === 'om' ? 'Garagalfameera' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{lang === 'om' ? 'URL Garagalchi' : 'Copy URL'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
