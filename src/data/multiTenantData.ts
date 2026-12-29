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

export const TENANT_BRANCHES: TenantBranch[] = [
  {
    id: 'br-chiro',
    organizationId: 'org-alfurqan',
    name: 'Chiro Flagship Campus',
    code: 'CHR-01',
    city: 'Chiro (West Hararghe)',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'Hybrid',
    phone: '+251 25 551 0100',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 0,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
  },
  {
    id: 'br-addis',
    organizationId: 'org-alfurqan',
    name: 'Addis Ababa Study Center',
    code: 'ADD-02',
    city: 'Addis Ababa',
    country: 'Ethiopia',
    timezone: 'Africa/Addis_Ababa',
    calendarSystem: 'Ethiopian + Hijri + Gregorian',
    currency: 'ETB',
    mode: 'In-Person',
    phone: '+251 11 550 0200',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 0,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
  },
  {
    id: 'br-global-online',
    organizationId: 'org-markaza-intl',
    name: 'Global Live Online Campus',
    code: 'GLB-01',
    city: 'Virtual / Multi-Timezone',
    country: 'International',
    timezone: 'UTC',
    calendarSystem: 'Gregorian + Hijri',
    currency: 'USD',
    mode: 'Online',
    phone: '+251 91 000 0300',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 0,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
  },
  {
    id: 'br-riyadh-circle',
    organizationId: 'org-markaza-intl',
    name: 'Gulf Weekend Cohort',
    code: 'RUH-02',
    city: 'Riyadh (Online)',
    country: 'Saudi Arabia',
    timezone: 'Asia/Riyadh',
    calendarSystem: 'Gregorian + Hijri',
    currency: 'SAR',
    mode: 'Online',
    phone: '+966 50 000 0400',
    studentsCount: 0,
    teachersCount: 0,
    activeCourses: 0,
    tuitionCollectionRate: 0,
    monthlyRevenue: 0,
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
