import { AdminSection, PermissionKey, RoleDefinition, UserRole } from '../types';

export interface PermissionMeta {
  key: PermissionKey;
  group: 'core' | 'academics' | 'content' | 'operations' | 'governance';
  labelEn: string;
  labelOm: string;
  descriptionEn: string;
  descriptionOm: string;
}

export const ALL_PERMISSIONS: PermissionMeta[] = [
  {
    key: 'view_dashboard',
    group: 'core',
    labelEn: 'Dashboard Overview',
    labelOm: 'Daashboordii Ilaaluu',
    descriptionEn: 'Access the staff console home and summary metrics.',
    descriptionOm: 'Fuula jalqabaa bulchiinsaa fi cuunfaa lakkoofsaa ilaaluu.',
  },
  {
    key: 'edit_basic_data',
    group: 'core',
    labelEn: 'Edit Basic Data',
    labelOm: 'Odeeffannoo Bu’uuraa Gulaaluu',
    descriptionEn: 'Edit basic center info (contacts, welcome text, FAQs, social links) and non-privilege user fields (name, phone, age, course interest).',
    descriptionOm: 'Odeeffannoo bu’uuraa wiirtuu (quunnamtii, teessoo, FAQs) fi daataa bu’uuraa fayyadamaa (maqaa, bilbila, umurii) gulaaluu.',
  },
  {
    key: 'manage_roles',
    group: 'governance',
    labelEn: 'Roles & Permissions',
    labelOm: 'Gahee fi Hayyama',
    descriptionEn: 'Assign user roles, customize permissions, suspend accounts, and inspect audit logs.',
    descriptionOm: 'Gahee kennuu, hayyama jijjiiruu, akkaawuntii dhaabuu fi galmee odiitii ilaaluu.',
  },
  {
    key: 'manage_settings',
    group: 'governance',
    labelEn: 'System Settings',
    labelOm: 'Qindaa’ina Sirnaa',
    descriptionEn: 'Update center branding, contacts, admin settings, and seed default portal data.',
    descriptionOm: 'Qindaa’ina wiirtuu, quunnamtii fi odeeffannoo bu’uuraa bulchuu.',
  },
  {
    key: 'manage_cms',
    group: 'content',
    labelEn: 'Homepage CMS & News',
    labelOm: 'Fuula Duraa & Beeksisa',
    descriptionEn: 'Edit homepage banners, announcements, news articles, gallery, and FAQs.',
    descriptionOm: 'Baannerii fuula duraa, beeksisoota, oduu, gaalarii fi gaaffilee bulchuu.',
  },
  {
    key: 'manage_courses',
    group: 'academics',
    labelEn: 'Courses & Live Sessions',
    labelOm: 'Koorsii & Barnoota Live',
    descriptionEn: 'Create and update e-learning courses, programs, and scheduled live circles.',
    descriptionOm: 'Koorsiiwwan, sagantaalee fi halaqaawwan live bulchuu.',
  },
  {
    key: 'manage_media',
    group: 'content',
    labelEn: 'Videos, Books & Audio',
    labelOm: 'Viidiyoo, Kitaaba & Sagalee',
    descriptionEn: 'Manage video lessons, digital library PDFs, recordings, and audio topics.',
    descriptionOm: 'Viidiyoowwan, kitaabota PDF fi waraabbii sagalee bulchuu.',
  },
  {
    key: 'manage_teachers',
    group: 'academics',
    labelEn: 'Faculty & Teachers',
    labelOm: 'Barsiisota Bulchuu',
    descriptionEn: 'Add, edit, or remove public teacher and instructor profiles.',
    descriptionOm: 'Odeeffannoo barsiisotaa dabaluu, fooyyessuu ykn haquu.',
  },
  {
    key: 'manage_students',
    group: 'academics',
    labelEn: 'Students Directory',
    labelOm: 'Galmee Barattootaa',
    descriptionEn: 'View and manage enrolled student profile records.',
    descriptionOm: 'Odeeffannoo barattoota galmaa’anii ilaaluu fi bulchuu.',
  },
  {
    key: 'manage_admissions',
    group: 'operations',
    labelEn: 'Admissions & PII Review',
    labelOm: 'Iyyannoo Galmee (PII)',
    descriptionEn: 'Read private admission applications, approve or reject enrollments, and delete entries.',
    descriptionOm: 'Iyyannoo galmee dhuunfaa ilaaluu, mirkaneessuu ykn haquu.',
  },
  {
    key: 'manage_messages',
    group: 'operations',
    labelEn: 'Contact Inquiries',
    labelOm: 'Ergaawwan Quunnamtii',
    descriptionEn: 'Read and mark public contact form messages as reviewed.',
    descriptionOm: 'Ergaawwan ummataa dubbisuu fi akka ilaalamanitti mallatteessuu.',
  },
  {
    key: 'manage_finance',
    group: 'operations',
    labelEn: 'Finance & Tuition Fees',
    labelOm: 'Faayinaansii & Kaffaltii',
    descriptionEn: 'Track tuition invoices, payments, scholarships, and branch revenue.',
    descriptionOm: 'Kaffaltii barnootaa, iskollarshiippii fi galii bulchuu.',
  },
  {
    key: 'manage_id_cards',
    group: 'operations',
    labelEn: 'ID Card Generator',
    labelOm: 'Kaardii ID Qopheessuu',
    descriptionEn: 'Generate printable student and staff PDF ID cards.',
    descriptionOm: 'Kaardii ID barattootaa fi hojjettootaa PDF qopheessuu.',
  },
  {
    key: 'manage_board',
    group: 'governance',
    labelEn: 'Board & Management',
    labelOm: 'Boordii & Bulchiinsa',
    descriptionEn: 'Manage board directors, executives, and institutional governance records.',
    descriptionOm: 'Miseensota boordii fi hoggantoota wiirtuu bulchuu.',
  },
  {
    key: 'view_analytics',
    group: 'academics',
    labelEn: 'Performance Analytics',
    labelOm: 'Xiinxala Barattootaa',
    descriptionEn: 'Inspect student Hifz milestones, quiz scores, and export report cards.',
    descriptionOm: 'Xiinxala Hifzii, qabxii qormaataa fi kaardii gabaasaa ilaaluu.',
  },
  {
    key: 'view_reports',
    group: 'governance',
    labelEn: 'Executive Reports',
    labelOm: 'Gabaasawwan Bulchiinsaa',
    descriptionEn: 'Export multi-format PDF, Excel, and PowerPoint institutional reports.',
    descriptionOm: 'Gabaasawwan PDF, Excel fi PowerPoint baasuu.',
  },
];

export const ALL_PERMISSION_KEYS: PermissionKey[] = ALL_PERMISSIONS.map((p) => p.key);

export const ALL_USER_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'editor',
  'registrar',
  'accountant',
  'board_member',
  'teacher',
  'student',
  'parent',
];

export const STAFF_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'editor',
  'registrar',
  'accountant',
  'board_member',
  'teacher',
];

export const SELF_REGISTER_ROLES: ('student' | 'parent')[] = ['student', 'parent'];

export const DEFAULT_ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    labelEn: 'Super Administrator',
    labelOm: 'Bulchaa Olaanaa (Super Admin)',
    descriptionEn: 'Unrestricted access to all modules, role assignments, permissions, audit logs, and Firebase security data.',
    descriptionOm: 'Aangoo guutuu kutaalee hunda, gahee fi hayyama, galmee odiitii fi qindaa’ina sirnaa irratti.',
    permissions: [...ALL_PERMISSION_KEYS],
    isStaff: true,
    isSystem: true,
  },
  admin: {
    id: 'admin',
    labelEn: 'Administrator',
    labelOm: 'Bulchaa (Admin)',
    descriptionEn: 'Full operational access across academics, admissions, CMS, finance, reports, and staff management.',
    descriptionOm: 'Aangoo hojii guutuu barnoota, galmee, CMS, faayinaansii fi gabaasa irratti.',
    permissions: [...ALL_PERMISSION_KEYS],
    isStaff: true,
    isSystem: true,
  },
  editor: {
    id: 'editor',
    labelEn: 'Content Editor',
    labelOm: 'Gulaalaa Qabiyyee (Editor)',
    descriptionEn: 'Manages homepage CMS, news, announcements, courses, videos, digital library books, recordings, and basic center data.',
    descriptionOm: 'Fuula duraa CMS, oduu, beeksisa, koorsii, viidiyoo, kitaabota fi odeeffannoo bu’uuraa wiirtuu bulcha.',
    permissions: ['view_dashboard', 'edit_basic_data', 'manage_cms', 'manage_courses', 'manage_media'],
    isStaff: true,
    isSystem: true,
  },
  registrar: {
    id: 'registrar',
    labelEn: 'Admissions Registrar',
    labelOm: 'Galmeessaa (Registrar)',
    descriptionEn: 'Reviews student admissions, contact messages, student directory, ID cards, analytics, and edits basic profile data.',
    descriptionOm: 'Iyyannoo galmee, ergaawwan, galmee barattootaa, kaardii ID fi odeeffannoo bu’uuraa barattootaa bulcha.',
    permissions: [
      'view_dashboard',
      'edit_basic_data',
      'manage_admissions',
      'manage_students',
      'manage_id_cards',
      'manage_messages',
      'view_analytics',
    ],
    isStaff: true,
    isSystem: true,
  },
  accountant: {
    id: 'accountant',
    labelEn: 'Finance Officer',
    labelOm: 'Abbaa Faayinaansii',
    descriptionEn: 'Handles tuition fees, payment tracking, financial summaries, and executive reports.',
    descriptionOm: 'Kaffaltii barnootaa, herrega fi gabaasawwan faayinaansii bulcha.',
    permissions: ['view_dashboard', 'manage_finance', 'view_reports', 'view_analytics'],
    isStaff: true,
    isSystem: true,
  },
  board_member: {
    id: 'board_member',
    labelEn: 'Board Member',
    labelOm: 'Miseensa Boordii',
    descriptionEn: 'Governance oversight for board directory, executive reports, and student performance analytics.',
    descriptionOm: 'Hordoffii boordii, gabaasawwan fi xiinxala barattootaa ilaala.',
    permissions: ['view_dashboard', 'manage_board', 'view_reports', 'view_analytics'],
    isStaff: true,
    isSystem: true,
  },
  teacher: {
    id: 'teacher',
    labelEn: 'Teacher / Ustaaz',
    labelOm: 'Barsiisaa / Ustaaza',
    descriptionEn: 'Manages courses, live circles, media materials, and views student Hifz analytics.',
    descriptionOm: 'Koorsiiwwan, halaqaa live, meeshaa barnootaa fi xiinxala Hifzii hordofa.',
    permissions: ['view_dashboard', 'manage_courses', 'manage_media', 'view_analytics'],
    isStaff: true,
    isSystem: true,
  },
  student: {
    id: 'student',
    labelEn: 'Student',
    labelOm: 'Barataa',
    descriptionEn: 'Accesses e-learning courses, daily quizzes, Hifz tracker, recitation playlists, and certificates.',
    descriptionOm: 'Koorsiiwwan, qormaata guyyaa, hordoffii Hifzii fi waraqaa ragaa fayyadama.',
    permissions: [],
    isStaff: false,
    isSystem: true,
  },
  parent: {
    id: 'parent',
    labelEn: 'Parent / Guardian',
    labelOm: 'Maatii / Waardiyyaa',
    descriptionEn: 'Accesses the parent portal to monitor linked children, announcements, and academic status.',
    descriptionOm: 'Guddina ijoollee, beeksisa fi haala barnootaa hordofa.',
    permissions: [],
    isStaff: false,
    isSystem: true,
  },
};

export const SECTION_PERMISSION_MAP: Record<AdminSection, PermissionKey> = {
  dashboard: 'view_dashboard',
  courses: 'manage_courses',
  'live-sessions': 'manage_courses',
  teachers: 'manage_teachers',
  students: 'manage_students',
  analytics: 'view_analytics',
  finance: 'manage_finance',
  'id-cards': 'manage_id_cards',
  board: 'manage_board',
  reports: 'view_reports',
  videos: 'manage_media',
  books: 'manage_media',
  recordings: 'manage_media',
  homepage: 'manage_cms',
  announcements: 'manage_cms',
  messages: 'manage_messages',
  admissions: 'manage_admissions',
  roles: 'manage_roles',
  settings: 'manage_settings',
};

export function isStaffRole(role?: UserRole | null): boolean {
  if (!role) return false;
  return STAFF_ROLES.includes(role);
}

export function isAdminTierRole(role?: UserRole | null): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function getRoleMeta(role?: UserRole | null): RoleDefinition {
  if (role && role in DEFAULT_ROLE_DEFINITIONS) {
    return DEFAULT_ROLE_DEFINITIONS[role];
  }
  return DEFAULT_ROLE_DEFINITIONS.student;
}

export function getEffectivePermissions(
  role?: UserRole | null,
  explicitPermissions?: PermissionKey[] | null
): PermissionKey[] {
  if (!role) return [];
  if (isAdminTierRole(role)) return [...ALL_PERMISSION_KEYS];
  if (Array.isArray(explicitPermissions)) {
    const valid = explicitPermissions.filter((p): p is PermissionKey =>
      ALL_PERMISSION_KEYS.includes(p)
    );
    return Array.from(new Set(valid));
  }
  return [...(DEFAULT_ROLE_DEFINITIONS[role]?.permissions || [])];
}

export function hasEffectivePermission(
  role: UserRole | null | undefined,
  permissions: PermissionKey[] | null | undefined,
  needed: PermissionKey
): boolean {
  if (!role) return false;
  if (isAdminTierRole(role)) return true;
  if (Array.isArray(permissions)) {
    return permissions.includes(needed);
  }
  return DEFAULT_ROLE_DEFINITIONS[role]?.permissions.includes(needed) ?? false;
}

export function canAccessSection(
  role: UserRole | null | undefined,
  permissions: PermissionKey[] | null | undefined,
  section: AdminSection
): boolean {
  return hasEffectivePermission(role, permissions, SECTION_PERMISSION_MAP[section]);
}

export function getRoleBadgeTone(
  role?: UserRole | null
): 'navy' | 'gold' | 'emerald' | 'amber' | 'rose' | 'slate' {
  switch (role) {
    case 'super_admin':
      return 'navy';
    case 'admin':
      return 'navy';
    case 'editor':
      return 'gold';
    case 'registrar':
      return 'emerald';
    case 'accountant':
      return 'amber';
    case 'board_member':
      return 'gold';
    case 'teacher':
      return 'emerald';
    default:
      return 'slate';
  }
}
