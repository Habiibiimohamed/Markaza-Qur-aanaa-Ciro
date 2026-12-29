export interface TenantOrganization {
  id: string;
  name: string;
  shortName: string;
  domain: string;
  defaultCurrency: 'ETB' | 'USD' | 'SAR' | 'EUR';
  defaultLanguage: 'om' | 'en' | 'ar';
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
}

export interface TenantBranch {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  city: string;
  country: string;
  timezone: string;
  calendarSystem: 'Ethiopian + Hijri + Gregorian' | 'Gregorian + Hijri';
  currency: 'ETB' | 'USD' | 'SAR' | 'EUR';
  mode: 'In-Person' | 'Hybrid' | 'Online';
  phone: string;
  studentsCount: number;
  teachersCount: number;
  activeCourses: number;
  tuitionCollectionRate: number;
  monthlyRevenue: number;
  lat?: number;
  lng?: number;
  locationNote?: string;
}

export interface TuitionInvoice {
  id: string;
  branchId: string;
  studentName: string;
  program: string;
  currency: 'ETB' | 'USD' | 'SAR' | 'EUR';
  amount: number;
  discountPercent: number;
  installmentPlan: string;
  dueDate: string;
  status: 'paid' | 'partial' | 'overdue' | 'scholarship';
}

export interface HifzLogEntry {
  id: string;
  branchId: string;
  studentName: string;
  date: string;
  sabaq: string; // new memorization
  sabqi: string; // recent revision
  manzil: string; // old revision
  grade: 'Mumtaz' | 'Jayyid Jiddan' | 'Jayyid' | 'Needs Review';
  teacherRemark: string;
  parentNotified: boolean;
}

export interface TimetableSession {
  id: string;
  branchId: string;
  title: string;
  teacher: string;
  course: string;
  dateIso: string; // YYYY-MM-DD
  startTime: string; // HH:mm in branch timezone
  durationMin: number;
  timezone: string;
  roomOrLink: string;
}

export interface RoadmapPhase {
  phase: string;
  title: string;
  status: 'Complete' | 'In Progress' | 'Planned';
  deliverables: string[];
}

export const TENANT_ORGANIZATIONS: TenantOrganization[] = [
  {
    id: 'org-alfurqan',
    name: 'Al-Furqan Quran Memorization Network',
    shortName: 'Al-Furqan HQ',
    domain: 'alfurqan.markaza.edu.et',
    defaultCurrency: 'ETB',
    defaultLanguage: 'om',
    logoUrl: '/assets/aistudio/loog_6003b99d.jpg',
    primaryColor: '#0B2545',
    accentColor: '#C8A44D',
  },
  {
    id: 'org-markaza-intl',
    name: 'Markaza International Online Academy',
    shortName: 'Markaza Intl',
    domain: 'online.markaza.edu',
    defaultCurrency: 'USD',
    defaultLanguage: 'en',
    logoUrl: '/assets/aistudio/loog_6003b99d.jpg',
    primaryColor: '#071A33',
    accentColor: '#E5C97B',
  },
];

// Coordinates default to Chiro city hub area; admins should verify exact pin locations.
export const TENANT_BRANCHES: TenantBranch[] = [
  {
    id: 'br-masjiid-annuur',
    organizationId: 'org-alfurqan',
    name: 'Damee Masjiid-Annuur',
    code: 'ANR-01',
    city: 'Chiro',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'In-Person',
    phone: '[Configure phone]',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 12,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
    lat: 9.0842,
    lng: 40.8655,
    locationNote: 'Approximate city area — verify exact pin in Google Maps.',
  },
  {
    id: 'br-masjiidul-hayaat',
    organizationId: 'org-alfurqan',
    name: 'Damee Masjiidul-Hayaat',
    code: 'HYT-02',
    city: 'Chiro',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'In-Person',
    phone: '[Configure phone]',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 12,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
    lat: 9.0878,
    lng: 40.8702,
    locationNote: 'Approximate city area — verify exact pin in Google Maps.',
  },
  {
    id: 'br-masjiid-assalaam',
    organizationId: 'org-alfurqan',
    name: 'Damee Masjiid-Assalaam',
    code: 'SLM-03',
    city: 'Chiro',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'In-Person',
    phone: '[Configure phone]',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 12,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
    lat: 9.0809,
    lng: 40.8624,
    locationNote: 'Approximate city area — verify exact pin in Google Maps.',
  },
  {
    id: 'br-tadriisul-quraan',
    organizationId: 'org-alfurqan',
    name: "Damee Tadriisul-Qur'aan",
    code: 'TDQ-04',
    city: 'Chiro',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'Hybrid',
    phone: '[Configure phone]',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 12,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
    lat: 9.0856,
    lng: 40.8588,
    locationNote: 'Approximate city area — verify exact pin in Google Maps.',
  },
  {
    id: 'br-al-furqaan-academy',
    organizationId: 'org-markaza-intl',
    name: 'Damee Al-Furqaan Academy',
    code: 'AFA-05',
    city: 'Chiro / Hybrid',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'Hybrid',
    phone: '[Configure phone]',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 12,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
    lat: 9.0825,
    lng: 40.8715,
    locationNote: 'Approximate city area — verify exact pin in Google Maps.',
  },
  {
    id: 'br-al-furqaan-halaqaa',
    organizationId: 'org-markaza-intl',
    name: 'Damee Al-Furqaan Halaqaa',
    code: 'AFH-06',
    city: 'Chiro / Online',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'Online',
    phone: '[Configure phone]',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 12,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
    lat: 9.0894,
    lng: 40.8639,
    locationNote: 'Approximate city area — verify exact pin in Google Maps.',
  },
];

export const CURRENCY_SYMBOLS: Record<'ETB' | 'USD' | 'SAR' | 'EUR', string> = {
  ETB: 'ETB ',
  USD: '$',
  SAR: 'SAR ',
  EUR: '€',
};

export const ROLLOUT_ROADMAP: RoadmapPhase[] = [
  {
    phase: 'Phase 1',
    title: 'Foundation & Multi-Tenancy',
    status: 'In Progress',
    deliverables: [
      'PostgreSQL schema with organization_id / branch_id FKs & RLS isolation',
      'JWT + 2FA authentication & RBAC permission middleware',
      'Global Admin Shell with Organization/Branch context switcher',
      'Audit logging and tenant domain/theme resolution',
    ],
  },
  {
    phase: 'Phase 2',
    title: 'Core Academics & Multilingual CMS',
    status: 'Complete',
    deliverables: [
      'Organizations, Branches, Courses, Teachers & Students CRUD',
      'Multilingual LTR/RTL Public Portal (Afaan Oromoo, English, Arabic)',
      'Homepage CMS with live preview and Al-Furqan brand identity',
      'Shared registration shell with AvatarUploader & credential provisioning',
    ],
  },
  {
    phase: 'Phase 3',
    title: 'Live Learning, Admissions & Workspace',
    status: 'Complete',
    deliverables: [
      'Google Calendar API scheduling for circles & admission interviews',
      'Automated Google Drive backups for diplomas & curriculum docs',
      'Google Sheets admissions export & Student ID PDF generator',
      'Recordings library, digital books & role-based notifications',
    ],
  },
  {
    phase: 'Phase 4',
    title: 'Scale, Finance & Mobile Portals',
    status: 'In Progress',
    deliverables: [
      'Multi-currency invoicing (ETB, USD, SAR, EUR) & scholarships',
      'Hifz Sabaq/Sabqi/Manzil tracker with automated parent alerts',
      'Unified Gregorian / Hijri / Ethiopian timetable & conflict checks',
      'Dedicated Teacher, Student & Parent portals + mobile API layer',
    ],
  },
];

/**
 * Formats a YYYY-MM-DD Gregorian date into Gregorian, Hijri, and approximate Ethiopian dates.
 */
export function formatTriCalendarDate(dateIso: string): {
  gregorian: string;
  hijri: string;
  ethiopian: string;
} {
  const date = new Date(`${dateIso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return { gregorian: dateIso, hijri: '-', ethiopian: '-' };
  }

  const gregorian = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  let hijri = '-';
  try {
    hijri = new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    hijri = new Intl.DateTimeFormat('en-u-ca-islamic', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  let ethiopian = '-';
  try {
    ethiopian = new Intl.DateTimeFormat('en-ET-u-ca-ethiopic', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    const ethYear = date.getUTCMonth() >= 8 ? date.getUTCFullYear() - 7 : date.getUTCFullYear() - 8;
    ethiopian = `${ethYear} E.C.`;
  }

  return { gregorian, hijri, ethiopian };
}

/**
 * Detects time overlap conflicts among sessions on the same date & teacher/branch.
 */
export function detectScheduleConflicts(sessions: TimetableSession[]): Set<string> {
  const conflicts = new Set<string>();
  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  for (let i = 0; i < sessions.length; i += 1) {
    for (let j = i + 1; j < sessions.length; j += 1) {
      const a = sessions[i];
      const b = sessions[j];
      if (a.dateIso !== b.dateIso) continue;
      if (a.teacher.trim().toLowerCase() !== b.teacher.trim().toLowerCase()) continue;
      const aStart = toMinutes(a.startTime);
      const aEnd = aStart + a.durationMin;
      const bStart = toMinutes(b.startTime);
      const bEnd = bStart + b.durationMin;
      if (aStart < bEnd && bStart < aEnd) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

export const DIAL_CODES = [
  { code: '+251', label: 'ET (+251)' },
  { code: '+966', label: 'SA (+966)' },
  { code: '+971', label: 'AE (+971)' },
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+49', label: 'DE (+49)' },
  { code: '+254', label: 'KE (+254)' },
];

export const INTERNATIONAL_TIMEZONES = [
  'Africa/Addis_Ababa',
  'Asia/Riyadh',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'UTC',
];
