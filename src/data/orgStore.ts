import { LiveSessionItem } from '../types';

// ==============================
// 1. Honor Roll & Hifz Milestones
// ==============================
export type MilestoneTier = 'full-hafiz' | 'half-plus' | 'juz-amma' | 'tajweed';

export interface HonorRollEntry {
  id: string;
  studentName: string;
  arabicName?: string;
  branchName: string;
  teacherName: string;
  juzCompleted: number; // 1 - 30
  tier: MilestoneTier;
  milestoneLabel: string;
  completedDate: string;
  note?: string;
}

export const INITIAL_HONOR_ROLL: HonorRollEntry[] = [
  {
    id: 'hr-1',
    studentName: 'Abdurahman Kemal',
    arabicName: 'عبد الرحمن كمال',
    branchName: 'Damee Masjiid-Annuur',
    teacherName: 'Ustaz Mohammed',
    juzCompleted: 30,
    tier: 'full-hafiz',
    milestoneLabel: 'Completed Full Quran (30 Juz · Hafiz)',
    completedDate: '2026-06-15',
    note: 'Mumtaz recitation with Ijazah review.',
  },
  {
    id: 'hr-2',
    studentName: 'Sumaya Ibrahim',
    arabicName: 'سمية إبراهيم',
    branchName: 'Damee Al-Furqaan Academy',
    teacherName: 'Ustaazah Fatuma',
    juzCompleted: 30,
    tier: 'full-hafiz',
    milestoneLabel: 'Completed Full Quran (30 Juz · Hafizah)',
    completedDate: '2026-05-20',
    note: 'Strong Manzil retention and Tajweed precision.',
  },
  {
    id: 'hr-3',
    studentName: 'Yusuf Ahmed',
    arabicName: 'يوسف أحمد',
    branchName: 'Damee Masjiidul-Hayaat',
    teacherName: 'Ustaz Hasan',
    juzCompleted: 20,
    tier: 'half-plus',
    milestoneLabel: 'Completed 20 Juz Milestone',
    completedDate: '2026-08-10',
    note: 'Consistent daily Sabaq & Sabqi.',
  },
  {
    id: 'hr-4',
    studentName: 'Amina Nasir',
    arabicName: 'أمينة ناصر',
    branchName: "Damee Tadriisul-Qur'aan",
    teacherName: 'Ustaazah Khadija',
    juzCompleted: 15,
    tier: 'half-plus',
    milestoneLabel: 'Completed Half Quran (15 Juz)',
    completedDate: '2026-09-02',
    note: 'Awarded Distinction in Surah Al-Kahf review.',
  },
  {
    id: 'hr-5',
    studentName: 'Bilal Omar',
    arabicName: 'بلال عمر',
    branchName: 'Damee Masjiid-Assalaam',
    teacherName: 'Ustaz Ali',
    juzCompleted: 5,
    tier: 'juz-amma',
    milestoneLabel: 'Completed Last 5 Juz (26–30)',
    completedDate: '2026-10-12',
    note: 'Fluent Madd and Ghunnah control.',
  },
  {
    id: 'hr-6',
    studentName: 'Hana Jemal',
    arabicName: 'هناء جمال',
    branchName: 'Damee Al-Furqaan Halaqaa',
    teacherName: 'Ustaazah Aisha',
    juzCompleted: 3,
    tier: 'tajweed',
    milestoneLabel: 'Tajweed & Jazari Mastery Honor',
    completedDate: '2026-11-01',
    note: 'Scored 96% in oral Tajweed assessment.',
  },
];

// ==============================
// 2. Finance & Monthly Fee Tracking
// ==============================
export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export type FeeMonthStatus = 'paid' | 'partial' | 'due' | 'scholarship' | 'waived';

export interface StudentFeeRecord {
  id: string;
  studentCode: string;
  studentName: string;
  branchName: string;
  program: string;
  currency: 'ETB' | 'USD' | 'SAR' | 'EUR';
  monthlyFee: number;
  year: number;
  months: Record<number, FeeMonthStatus>; // 0..11
}

export interface FinanceLedgerEntry {
  id: string;
  date: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  branchName: string;
  currency: 'ETB' | 'USD' | 'SAR' | 'EUR';
  amount: number;
  reference?: string;
}

export const INITIAL_FEE_RECORDS: StudentFeeRecord[] = [
  {
    id: 'fee-1',
    studentCode: 'MQS-2026-101',
    studentName: 'Abdurahman Kemal',
    branchName: 'Damee Masjiid-Annuur',
    program: 'HIFZII QURAANAA',
    currency: 'ETB',
    monthlyFee: 1200,
    year: 2026,
    months: {
      0: 'paid', 1: 'paid', 2: 'paid', 3: 'paid', 4: 'paid', 5: 'paid',
      6: 'paid', 7: 'paid', 8: 'paid', 9: 'paid', 10: 'paid', 11: 'partial',
    },
  },
  {
    id: 'fee-2',
    studentCode: 'MQS-2026-102',
    studentName: 'Sumaya Ibrahim',
    branchName: 'Damee Al-Furqaan Academy',
    program: 'Barnoota TAJWIIDA',
    currency: 'ETB',
    monthlyFee: 1000,
    year: 2026,
    months: {
      0: 'scholarship', 1: 'scholarship', 2: 'scholarship', 3: 'scholarship',
      4: 'scholarship', 5: 'scholarship', 6: 'scholarship', 7: 'scholarship',
      8: 'scholarship', 9: 'scholarship', 10: 'scholarship', 11: 'scholarship',
    },
  },
  {
    id: 'fee-3',
    studentCode: 'MQS-2026-103',
    studentName: 'Yusuf Ahmed',
    branchName: 'Damee Masjiidul-Hayaat',
    program: 'HIFZII QURAANAA',
    currency: 'ETB',
    monthlyFee: 1200,
    year: 2026,
    months: {
      0: 'paid', 1: 'paid', 2: 'paid', 3: 'paid', 4: 'partial', 5: 'paid',
      6: 'paid', 7: 'paid', 8: 'due', 9: 'paid', 10: 'due', 11: 'due',
    },
  },
  {
    id: 'fee-4',
    studentCode: 'MQS-2026-104',
    studentName: 'Amina Nasir',
    branchName: "Damee Tadriisul-Qur'aan",
    program: 'Barnoota TAFSIIRA',
    currency: 'ETB',
    monthlyFee: 1100,
    year: 2026,
    months: {
      0: 'paid', 1: 'paid', 2: 'paid', 3: 'paid', 4: 'paid', 5: 'paid',
      6: 'paid', 7: 'paid', 8: 'paid', 9: 'paid', 10: 'paid', 11: 'paid',
    },
  },
];

export const INITIAL_LEDGER: FinanceLedgerEntry[] = [
  {
    id: 'led-1',
    date: '2026-12-01',
    type: 'income',
    category: 'Monthly Tuition',
    description: 'December student tuition batch — Chiro HQ',
    branchName: 'Damee Masjiid-Annuur',
    currency: 'ETB',
    amount: 48500,
    reference: 'BATCH-DEC-01',
  },
  {
    id: 'led-2',
    date: '2026-12-05',
    type: 'income',
    category: 'Donations & Sadaqah',
    description: 'Community scholarship endowment contribution',
    branchName: 'Damee Al-Furqaan Academy',
    currency: 'ETB',
    amount: 25000,
    reference: 'DON-2026-44',
  },
  {
    id: 'led-3',
    date: '2026-12-10',
    type: 'expense',
    category: 'Staff Salaries',
    description: 'Teachers monthly honorarium & allowance',
    branchName: 'All Branches',
    currency: 'ETB',
    amount: 38000,
    reference: 'PAY-DEC-2026',
  },
  {
    id: 'led-4',
    date: '2026-12-14',
    type: 'expense',
    category: 'Books & Printing',
    description: 'Mushaf & Tajweed workbooks print run',
    branchName: "Damee Tadriisul-Qur'aan",
    currency: 'ETB',
    amount: 7200,
    reference: 'PRT-119',
  },
];

// ==============================
// 3. School Board & Management
// ==============================
export const BOARD_ROLES = [
  'Board Chairperson',
  'Vice Chairperson',
  'General Director / Mudir',
  'Academic Dean',
  'Finance Director / Treasurer',
  'Secretary General',
  'HR & Staff Coordinator',
  'Branch Supervisor',
  'Scholarship Committee Head',
  'IT & E-Learning Lead',
  'Board Member',
  'Community Liaison',
] as const;

export interface BoardMemberRecord {
  id: string;
  memberCode: string;
  fullName: string;
  arabicName?: string;
  roleTitle: string;
  branchScope: string;
  email: string;
  phone: string;
  termStart: string;
  termEnd: string;
  status: 'Active' | 'Pending' | 'Alumni';
  photoDataUrl?: string;
  bio?: string;
}

export const INITIAL_BOARD_MEMBERS: BoardMemberRecord[] = [
  {
    id: 'brd-1',
    memberCode: 'MQB-2026-001',
    fullName: 'Sheikh Mohammed Amin',
    arabicName: 'الشيخ محمد أمين',
    roleTitle: 'Board Chairperson',
    branchScope: 'All 6 Branches',
    email: 'chair@alfurqan.edu.et',
    phone: '+251 91 000 0001',
    termStart: '2025-01-01',
    termEnd: '2028-12-31',
    status: 'Active',
    bio: 'Oversees institutional vision, Shariah governance, and branch expansion.',
  },
  {
    id: 'brd-2',
    memberCode: 'MQB-2026-002',
    fullName: 'Dr. Fatima Kedir',
    arabicName: 'د. فاطمة قدير',
    roleTitle: 'Academic Dean',
    branchScope: 'All 6 Branches',
    email: 'dean@alfurqan.edu.et',
    phone: '+251 91 000 0002',
    termStart: '2025-01-01',
    termEnd: '2028-12-31',
    status: 'Active',
    bio: 'Leads curriculum quality across all 12 courses and teacher assessments.',
  },
  {
    id: 'brd-3',
    memberCode: 'MQB-2026-003',
    fullName: 'Ustaz Hassan Umar',
    arabicName: 'أستاذ حسن عمر',
    roleTitle: 'Finance Director / Treasurer',
    branchScope: 'All 6 Branches',
    email: 'finance@alfurqan.edu.et',
    phone: '+251 91 000 0003',
    termStart: '2025-01-01',
    termEnd: '2028-12-31',
    status: 'Active',
    bio: 'Directs budgeting, tuition collection, scholarships, and financial audits.',
  },
];

// ==============================
// 4. Registered Directory (from Dedicated Links)
// ==============================
export interface RegisteredPerson {
  id: string;
  code: string;
  kind: 'student' | 'teacher';
  fullName: string;
  arabicName?: string;
  roleOrProgram: string;
  branchName: string;
  email: string;
  phone: string;
  guardianOrDept?: string;
  photoDataUrl?: string;
  createdAt: string;
}

// ==============================
// 5. Public Live Sessions Fallback Mirror
// ==============================
export const DEFAULT_LIVE_SESSIONS: LiveSessionItem[] = [
  {
    id: 'live-default-1',
    title: 'Evening Hifz & Sabaq Review Circle',
    courseId: 'course-hifz-101',
    courseTitle: 'HIFZII QURAANAA',
    teacherName: 'Ustaz Mohammed',
    scheduledAt: new Date(Date.now() + 3600_000).toISOString().slice(0, 16),
    meetingUrl: 'https://meet.google.com',
    status: 'live',
    description: 'Live daily Quran memorization recitation, Tajweed correction, and parent progress check-in.',
    timeZone: 'Africa/Addis_Ababa',
  },
  {
    id: 'live-default-2',
    title: 'Tajweed Rules: Noon Sakinah & Madd',
    courseId: 'course-tajweed-101',
    courseTitle: 'Barnoota TAJWIIDA',
    teacherName: 'Ustaazah Fatuma',
    scheduledAt: new Date(Date.now() + 86_400_000).toISOString().slice(0, 16),
    meetingUrl: 'https://meet.google.com',
    status: 'scheduled',
    description: 'Interactive breakdown of Ikhfa, Idgham, Iqlab, and Madd lengths with student practice turns.',
    timeZone: 'Africa/Addis_Ababa',
  },
  {
    id: 'live-default-3',
    title: 'Tafsir Juz Amma — Surah Al-Mulk',
    courseId: 'course-tafsir-101',
    courseTitle: 'Barnoota TAFSIIRA',
    teacherName: 'Sheikh Ali',
    scheduledAt: new Date(Date.now() - 86_400_000).toISOString().slice(0, 16),
    meetingUrl: 'https://meet.google.com',
    status: 'completed',
    description: 'Completed reflection session on key lessons and vocabulary from Surah Al-Mulk.',
    timeZone: 'Africa/Addis_Ababa',
  },
];

// ==============================
// Safe localStorage helpers
// ==============================
export const STORE_KEYS = {
  honorRoll: 'markaza_honor_roll_v1',
  feeRecords: 'markaza_fee_records_v1',
  ledger: 'markaza_finance_ledger_v1',
  board: 'markaza_board_members_v1',
  registered: 'markaza_registered_people_v1',
  liveSessionsMirror: 'markaza_live_sessions_mirror_v1',
  liveAttendance: 'markaza_live_attendance_v1',
} as const;

export function loadStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}
