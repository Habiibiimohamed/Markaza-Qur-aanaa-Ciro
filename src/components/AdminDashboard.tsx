import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Disc3,
  ExternalLink,
  FileBarChart2,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LayoutTemplate,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Radio,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdminSection,
  AdmissionApplication,
  ContactMessage,
  Language,
  PageRoute,
  SiteSettings,
  TeacherItem,
  UserProfile,
} from '../types';
import { DEFAULT_SETTINGS } from '../data/defaults';
import { auth, googleProvider } from '../lib/firebase';
import {
  adminLoadDashboardData,
  adminLoadUserProfiles,
  adminSeedDefaultPortalContent,
} from '../lib/portalService';
import {
  AdminConsoleExtendedData,
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_HOMEPAGE_CMS,
  loadAdminConsoleExtendedData,
} from '../lib/adminConsoleService';
import { fetchCurrentStaffAccess, ResolvedStaffAccess } from '../lib/rbacService';
import {
  canAccessSection,
  getRoleMeta,
  hasEffectivePermission,
} from '../data/rbac';
import { InlineNotice, ModalDialog } from './admin/AdminShared';
import { CoursesModule, StudentsModule, TeachersModule } from './admin/AdminAcademicModules';
import {
  BooksModule,
  LiveSessionsModule,
  RecordingsModule,
  VideosModule,
} from './admin/AdminMediaModules';
import {
  AdmissionsModule,
  AnnouncementsModule,
  HomepageCmsModule,
  MessagesModule,
} from './admin/AdminCmsAndComm';
import { AdminSettingsModule } from './admin/AdminSettingsModule';
import { CENTER_LOGO_URL } from './GeometricArt';

const AdminOverview = lazy(() =>
  import('./admin/AdminOverview').then((m) => ({ default: m.AdminOverview }))
);
const WorkspacePanel = lazy(() =>
  import('./WorkspacePanel').then((m) => ({ default: m.WorkspacePanel }))
);
const GoogleCalendarDrivePanel = lazy(() =>
  import('./enterprise/GoogleCalendarDrivePanel').then((m) => ({
    default: m.GoogleCalendarDrivePanel,
  }))
);
const MultiTenantHub = lazy(() =>
  import('./enterprise/MultiTenantHub').then((m) => ({ default: m.MultiTenantHub }))
);
const AcademicOpsPanel = lazy(() =>
  import('./enterprise/AcademicOpsPanel').then((m) => ({ default: m.AcademicOpsPanel }))
);
const MultiTenantRegistrationShell = lazy(() =>
  import('./shared/MultiTenantRegistrationShell').then((m) => ({
    default: m.MultiTenantRegistrationShell,
  }))
);
const ExamAndQuizSuite = lazy(() =>
  import('./ExamAndQuizSuite').then((m) => ({ default: m.ExamAndQuizSuite }))
);
const PortalLinksCard = lazy(() =>
  import('./PortalLinksCard').then((m) => ({ default: m.PortalLinksCard }))
);
const AdminFinanceModule = lazy(() =>
  import('./admin/AdminFinanceModule').then((m) => ({ default: m.AdminFinanceModule }))
);
const IdCardGeneratorModule = lazy(() =>
  import('./admin/IdCardGeneratorModule').then((m) => ({ default: m.IdCardGeneratorModule }))
);
const BoardManagementModule = lazy(() =>
  import('./admin/BoardManagementModule').then((m) => ({ default: m.BoardManagementModule }))
);
const AdminReportsModule = lazy(() =>
  import('./admin/AdminReportsModule').then((m) => ({ default: m.AdminReportsModule }))
);
const StudentPerformanceAnalytics = lazy(() =>
  import('./analytics/StudentPerformanceAnalytics').then((m) => ({
    default: m.StudentPerformanceAnalytics,
  }))
);
const RolesPermissionsModule = lazy(() =>
  import('./admin/RolesPermissionsModule').then((m) => ({
    default: m.RolesPermissionsModule,
  }))
);

const AdminPanelFallback: React.FC = () => (
  <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-600">
    <Loader2 className="w-6 h-6 animate-spin text-[#0B2545]" />
    <p className="text-xs font-medium">Loading panel...</p>
  </div>
);

interface AdminDashboardProps {
  lang: Language;
  setLang?: (l: Language) => void;
  user: User | null;
  authReady: boolean;
  initialSection?: string;
  onContentUpdated: () => Promise<void>;
  navigate: (route: PageRoute, param?: string) => void;
}

const SIDEBAR_ITEMS: { id: AdminSection; label: string; labelOm: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', labelOm: 'Daashboordii', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
  { id: 'courses', label: 'Courses', labelOm: 'Koorsiiwwan', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
  { id: 'live-sessions', label: 'Live Sessions', labelOm: 'Barnoota Live', icon: <Radio className="w-4 h-4 shrink-0" /> },
  { id: 'teachers', label: 'Teachers', labelOm: 'Barsiisota', icon: <Users className="w-4 h-4 shrink-0" /> },
  { id: 'students', label: 'Students', labelOm: 'Barattoota', icon: <GraduationCap className="w-4 h-4 shrink-0" /> },
  { id: 'analytics', label: 'Analytics', labelOm: 'Xiinxala Barattootaa', icon: <BarChart3 className="w-4 h-4 shrink-0" /> },
  { id: 'finance', label: 'Finance & Fees', labelOm: 'Faayinaansii & Kaffaltii', icon: <Wallet className="w-4 h-4 shrink-0" /> },
  { id: 'id-cards', label: 'ID Cards', labelOm: 'Kaardii ID', icon: <CreditCard className="w-4 h-4 shrink-0" /> },
  { id: 'board', label: 'Board & Mgmt', labelOm: 'Boordii & Bulchiinsa', icon: <Briefcase className="w-4 h-4 shrink-0" /> },
  { id: 'reports', label: 'Reports', labelOm: 'Gabaasawwan', icon: <FileBarChart2 className="w-4 h-4 shrink-0" /> },
  { id: 'videos', label: 'Videos', labelOm: 'Viidiyoowwan', icon: <Video className="w-4 h-4 shrink-0" /> },
  { id: 'books', label: 'Books', labelOm: 'Kitaabota', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
  { id: 'recordings', label: 'Recordings', labelOm: 'Waraabbii Sagalee', icon: <Disc3 className="w-4 h-4 shrink-0" /> },
  { id: 'homepage', label: 'Homepage CMS', labelOm: 'Fuula Duraa CMS', icon: <LayoutTemplate className="w-4 h-4 shrink-0" /> },
  { id: 'announcements', label: 'Announcements', labelOm: 'Beeksisoota', icon: <Megaphone className="w-4 h-4 shrink-0" /> },
  { id: 'messages', label: 'Messages', labelOm: 'Ergaawwan', icon: <Mail className="w-4 h-4 shrink-0" /> },
  { id: 'admissions', label: 'Admissions', labelOm: 'Galmeewwan', icon: <ClipboardList className="w-4 h-4 shrink-0" /> },
  { id: 'roles', label: 'Roles & Permissions', labelOm: 'Gahee & Hayyama', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
  { id: 'settings', label: 'Settings', labelOm: 'Qindaa’ina', icon: <Settings className="w-4 h-4 shrink-0" /> },
];

const VALID_SECTIONS = new Set<AdminSection>(SIDEBAR_ITEMS.map((i) => i.id));

function resolveSection(raw?: string): AdminSection {
  if (raw && VALID_SECTIONS.has(raw as AdminSection)) {
    return raw as AdminSection;
  }
  return 'dashboard';
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  lang,
  setLang,
  user,
  authReady,
  initialSection,
  onContentUpdated,
  navigate,
}) => {
  const isOm = lang === 'om';
  const [section, setSection] = useState<AdminSection>(() => resolveSection(initialSection));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showMultiTenantModal, setShowMultiTenantModal] = useState(false);
  const [showOpsModal, setShowOpsModal] = useState(false);
  const [showExamsModal, setShowExamsModal] = useState(false);
  const [showLinksModal, setShowLinksModal] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState('all');
  const [selectedBranchId, setSelectedBranchId] = useState('all');

  const [staffAccess, setStaffAccess] = useState<ResolvedStaffAccess>({
    role: 'student',
    permissions: [],
    status: 'active',
    isStaff: false,
    isSuperAdmin: false,
    isBootstrappedOwner: false,
  });
  const isAdmin = staffAccess.isStaff;
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(
    null
  );

  // Core data from portalService
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>([]);

  // Extended data from adminConsoleService
  const [ext, setExt] = useState<AdminConsoleExtendedData>({
    courses: [],
    books: [],
    liveSessions: [],
    videos: [],
    topics: [],
    recordings: [],
    announcements: [],
    homepageCms: DEFAULT_HOMEPAGE_CMS,
    adminSettings: DEFAULT_ADMIN_SETTINGS,
  });

  useEffect(() => {
    setSection(resolveSection(initialSection));
  }, [initialSection]);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setNotice({ tone, message });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  }, []);

  const switchSection = useCallback((next: AdminSection) => {
    setSection(next);
    setMobileOpen(false);
    const nextHash = `#/admin/${next}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  // Verify authoritative RBAC role, permissions & suspension status
  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!user) {
        if (active) {
          setStaffAccess({
            role: 'student',
            permissions: [],
            status: 'active',
            isStaff: false,
            isSuperAdmin: false,
            isBootstrappedOwner: false,
          });
        }
        return;
      }
      setCheckingRole(true);
      try {
        const resolved = await fetchCurrentStaffAccess(user);
        if (active) setStaffAccess(resolved);
      } catch {
        if (active) {
          setStaffAccess({
            role: 'student',
            permissions: [],
            status: 'active',
            isStaff: false,
            isSuperAdmin: false,
            isBootstrappedOwner: false,
          });
        }
      } finally {
        if (active) setCheckingRole(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [user]);

  const formatAdminError = useCallback((err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    let parsedError = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) parsedError = parsed.error;
    } catch {
      // keep raw message
    }
    if (
      parsedError.toLowerCase().includes('client is offline') ||
      parsedError.toLowerCase().includes('unavailable')
    ) {
      return 'Could not reach Cloud Firestore right now. Please check your connection and try refreshing.';
    }
    if (parsedError.toLowerCase().includes('missing or insufficient permissions')) {
      return 'Permission denied while reading admin data. Verify you are signed in with an authorized admin account.';
    }
    return parsedError || 'Failed to load admin data.';
  }, []);

  const refreshAll = useCallback(
    async (syncPublic = true) => {
      setLoadingData(true);
      try {
        const [base, profiles, extended] = await Promise.all([
          adminLoadDashboardData(),
          adminLoadUserProfiles().catch(() => [] as UserProfile[]),
          loadAdminConsoleExtendedData(),
        ]);
        if (base) {
          setSettings(base.settings);
          setTeachers(base.teachers);
          setAdmissions(base.admissions);
          setMessages(base.messages);
        }
        setUserProfiles(profiles);
        setExt(extended);
        if (syncPublic) {
          await onContentUpdated();
        }
      } catch (err) {
        notify(formatAdminError(err), 'error');
      } finally {
        setLoadingData(false);
      }
    },
    [formatAdminError, notify, onContentUpdated]
  );

  useEffect(() => {
    if (isAdmin) {
      refreshAll(false);
    }
  }, [isAdmin, refreshAll]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('home');
  };

  // Loading auth state
  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F5F9]">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#0B2545] mx-auto" />
          <p className="text-sm font-medium text-slate-600">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  // Signed out or not admin
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#071A33] p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#C8A44D]/40 shadow-2xl overflow-hidden">
          <div className="p-6 bg-[#0B2545] text-white text-center border-b border-[#C8A44D]/40">
            <div className="w-12 h-12 rounded-xl bg-[#C8A44D]/15 border border-[#C8A44D] text-[#E5C97B] flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold">
              {isOm ? 'Koonsolii Bulchiinsa Markazaa' : 'Markaza Admin Console'}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              {isOm ? 'Portaala Hojjettootaa & CMS Eegamaa' : 'Protected Staff & CMS Portal'}
            </p>
          </div>
          <div className="p-6 space-y-4">
            {user && !isAdmin ? (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
                {staffAccess.status === 'suspended' ? (
                  isOm
                    ? `Akkaawuntii ${user.email} bulchiinsaan yeroodhaaf dhaabameera.`
                    : <>Account <strong>{user.email}</strong> is currently suspended by an administrator.</>
                ) : isOm ? (
                  `Akkaawuntii ${user.email} aangoo hojjettootaa / bulchiinsaa hin qabu.`
                ) : (
                  <>Signed in as <strong>{user.email}</strong>, which does not have staff or administrator permissions.</>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-600 text-center">
                {isOm
                  ? 'Koorsiiwwan, galmee, faayinaansii fi CMS seenuuf akkaawuntii bulchiinsaa mirkanaa’een seenaa.'
                  : 'Sign in with your verified administrator account to access courses, admissions, media, and CMS settings.'}
              </p>
            )}
            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                {authError}
              </div>
            )}
            {!user ? (
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] transition-colors"
              >
                {isOm ? 'Google’iin Seeni' : 'Sign in with Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700"
              >
                {isOm ? 'Ba’i' : 'Sign Out'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full py-2 px-4 text-xs font-medium text-slate-600 hover:text-[#0B2545]"
            >
              ← {isOm ? 'Gara Fuula Duraatti Deebi’i' : 'Return to Public Portal'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const allowedSidebarItems = SIDEBAR_ITEMS.filter((item) => {
    if (item.id === 'homepage' && hasEffectivePermission(staffAccess.role, staffAccess.permissions, 'edit_basic_data')) {
      return true;
    }
    return canAccessSection(staffAccess.role, staffAccess.permissions, item.id);
  });
  const canViewActiveSection =
    (section === 'homepage' && hasEffectivePermission(staffAccess.role, staffAccess.permissions, 'edit_basic_data')) ||
    canAccessSection(staffAccess.role, staffAccess.permissions, section);
  const currentRoleMeta = getRoleMeta(staffAccess.role);
  const currentItem = SIDEBAR_ITEMS.find((i) => i.id === section) || SIDEBAR_ITEMS[0];
  const unreadMessagesCount = messages.filter((m) => m.status === 'new').length;
  const pendingAdmissionsCount = admissions.filter((a) => a.status === 'pending').length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B2545] text-white select-none">
      {/* Brand header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={CENTER_LOGO_URL}
            alt="Al-Furqan Logo"
            className="w-9 h-9 rounded-full object-cover ring-1 ring-[#C8A44D] bg-white shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">Al-Furqan Admin</p>
              <p className="text-[10px] text-[#E5C97B] tracking-wider uppercase truncate">
                Multi-Branch CMS
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Permission-Filtered Sidebar Menu Items */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {allowedSidebarItems.map((item) => {
          const active = section === item.id;
          const badgeCount =
            item.id === 'messages'
              ? unreadMessagesCount
              : item.id === 'admissions'
              ? pendingAdmissionsCount
              : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchSection(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#C8A44D] text-[#071A33] font-bold'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                {!collapsed && <span className="truncate">{isOm ? item.labelOm : item.label}</span>}
              </span>
              {!collapsed && badgeCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md ${
                    active ? 'bg-[#071A33] text-[#E5C97B]' : 'bg-rose-500 text-white'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Pinned Logout Footer */}
      <div className="p-2 border-t border-white/10 shrink-0 space-y-1">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span>{isOm ? 'Baafata Gabaabsi' : 'Collapse Menu'}</span>}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? (isOm ? 'Ba’i' : 'Logout') : undefined}
          className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-rose-200 hover:bg-rose-600 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>{isOm ? 'Ba’i' : 'Logout'}</span>}
        </button>
      </div>
    </div>
  );

  const initials = (user.displayName || user.email || 'A')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F2F5F9]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#071A33]/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#0B2545] hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#0B2545] truncate">
                {isOm ? currentItem.labelOm : currentItem.label}
              </h1>
            </div>
            {loadingData && <Loader2 className="w-4 h-4 animate-spin text-[#C8A44D] shrink-0" />}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {setLang && (
              <button
                type="button"
                onClick={() => setLang(isOm ? 'en' : 'om')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:border-[#0B2545] whitespace-nowrap cursor-pointer"
                title={isOm ? 'Switch to English' : 'Gara Afaan Oromootti Jijjiiri'}
              >
                <Globe className="w-3.5 h-3.5 text-[#C8A44D]" />
                <span>{isOm ? 'OM · EN' : 'EN · OM'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRegistrationModal(true)}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#071A33] bg-[#C8A44D] rounded-lg hover:bg-[#E5C97B]"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {isOm ? 'Galmeessi' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => setShowCalendarModal(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] border border-slate-300 rounded-lg hover:bg-slate-200"
              title="Google Calendar & Drive Backups"
            >
              <Calendar className="w-3.5 h-3.5 text-[#0B2545]" />
              <span className="hidden xl:inline">Calendar &amp; Drive</span>
            </button>
            <button
              type="button"
              onClick={() => setShowMultiTenantModal(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] border border-slate-300 rounded-lg hover:bg-slate-200"
              title="Branches, PostgreSQL Schema & Roadmap"
            >
              <Building2 className="w-3.5 h-3.5 text-[#0B2545]" />
              <span className="hidden xl:inline">Branches &amp; SQL</span>
            </button>
            <button
              type="button"
              onClick={() => setShowOpsModal(true)}
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] border border-slate-300 rounded-lg hover:bg-slate-200"
              title="Billing, Hifz Tracker & Tri-Calendar"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#0B2545]" />
              <span className="hidden xl:inline">Ops</span>
            </button>
            <button
              type="button"
              onClick={() => setShowExamsModal(true)}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] border border-slate-300 rounded-lg hover:bg-slate-200"
              title="Online Exams, Bulk Question Import & Anti-Phish Shield"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#0B2545]" />
              <span className="hidden xl:inline">Exams</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLinksModal(true)}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F2F5F9] border border-slate-300 rounded-lg hover:bg-slate-200"
              title="Student, Teacher, Public & Admin Portal Links"
            >
              <Link2 className="w-3.5 h-3.5 text-[#0B2545]" />
              <span className="hidden xl:inline">Links</span>
            </button>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#C8A44D]/15 border border-[#C8A44D]/40 rounded-lg hover:bg-[#C8A44D]/25"
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Site <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-9 h-9 rounded-full bg-[#0B2545] text-[#E5C97B] font-bold text-xs flex items-center justify-center border border-[#C8A44D]/50">
                {initials}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-bold text-[#0B2545] truncate max-w-[140px]">
                  {ext.adminSettings.profileName || user.displayName || 'Admin'}
                </p>
                <p className="text-[10px] font-semibold text-[#A68432] truncate max-w-[140px]">
                  {isOm ? currentRoleMeta.labelOm : currentRoleMeta.labelEn}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Active Module Body */}
        <div className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {notice && (
            <InlineNotice
              tone={notice.tone}
              message={notice.message}
              onDismiss={() => setNotice(null)}
            />
          )}

          {!canViewActiveSection && (
            <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center space-y-3">
              <ShieldCheck className="w-10 h-10 text-rose-500 mx-auto" />
              <h2 className="text-lg font-bold text-[#0B2545]">
                {isOm ? 'Hayyama Hin Qabdan' : 'Access Restricted'}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {isOm
                  ? `Gaheen keessan (${currentRoleMeta.labelOm}) kutaa kana banuuf hayyama hin qabu.`
                  : `Your role (${currentRoleMeta.labelEn}) does not include permission for this section. Contact a Super Administrator if you need access.`}
              </p>
            </div>
          )}

          {canViewActiveSection && section === 'dashboard' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <AdminOverview
                teachers={teachers}
                userProfiles={userProfiles}
                admissions={admissions}
                courses={ext.courses}
                books={ext.books}
                liveSessions={ext.liveSessions}
                messages={messages}
                recordings={ext.recordings}
                onNavigateSection={switchSection}
                onOpenWorkspace={() => setShowWorkspaceModal(true)}
              />
            </Suspense>
          )}

          {canViewActiveSection && section === 'courses' && (
            <CoursesModule
              courses={ext.courses}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'live-sessions' && (
            <LiveSessionsModule
              sessions={ext.liveSessions}
              courses={ext.courses}
              brandName={settings.brandName}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'teachers' && (
            <TeachersModule
              teachers={teachers}
              userProfiles={userProfiles}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'students' && (
            <StudentsModule
              userProfiles={userProfiles}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'analytics' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <StudentPerformanceAnalytics
                lang={lang}
                mode="admin"
                students={userProfiles.filter((u) => u.role === 'student')}
              />
            </Suspense>
          )}

          {canViewActiveSection && section === 'finance' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <AdminFinanceModule lang={lang} onNotify={notify} />
            </Suspense>
          )}

          {canViewActiveSection && section === 'id-cards' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <IdCardGeneratorModule
                lang={lang}
                brandName={settings.brandName}
                address={settings.address}
                centerPhone={settings.phone}
                students={userProfiles.filter((u) => u.role === 'student')}
                admissions={admissions}
                teachers={teachers}
                onNotify={notify}
              />
            </Suspense>
          )}

          {canViewActiveSection && section === 'board' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <BoardManagementModule lang={lang} mode="admin" onNotify={notify} />
            </Suspense>
          )}

          {canViewActiveSection && section === 'reports' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <AdminReportsModule
                lang={lang}
                brandName={settings.brandName}
                students={userProfiles.filter((u) => u.role === 'student')}
                admissions={admissions}
                teachers={teachers}
                courses={ext.courses}
                liveSessions={ext.liveSessions}
                onNotify={notify}
              />
            </Suspense>
          )}

          {canViewActiveSection && section === 'videos' && (
            <VideosModule
              videos={ext.videos}
              courses={ext.courses}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'books' && (
            <BooksModule
              books={ext.books}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'recordings' && (
            <RecordingsModule
              courses={ext.courses}
              topics={ext.topics}
              recordings={ext.recordings}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'homepage' && (
            <HomepageCmsModule
              settings={settings}
              homepageCms={ext.homepageCms}
              onRefresh={refreshAll}
              onNotify={notify}
              onPreviewPortal={() => navigate('home')}
            />
          )}

          {canViewActiveSection && section === 'announcements' && (
            <AnnouncementsModule
              announcements={ext.announcements}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'messages' && (
            <MessagesModule
              messages={messages}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'admissions' && (
            <AdmissionsModule
              admissions={admissions}
              settings={settings}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}

          {canViewActiveSection && section === 'roles' && (
            <Suspense fallback={<AdminPanelFallback />}>
              <RolesPermissionsModule
                lang={lang}
                actor={{
                  uid: auth.currentUser?.uid || user.uid,
                  email: auth.currentUser?.email || user.email || '',
                }}
                actorIsSuperAdmin={staffAccess.isSuperAdmin}
                userProfiles={userProfiles}
                onRefresh={refreshAll}
                onNotify={notify}
              />
            </Suspense>
          )}

          {canViewActiveSection && section === 'settings' && (
            <AdminSettingsModule
              settings={ext.adminSettings}
              counts={{
                teachers: teachers.length,
                students: userProfiles.filter((u) => u.role === 'student').length,
                courses: ext.courses.length,
                books: ext.books.length,
                liveSessions: ext.liveSessions.length,
                videos: ext.videos.length,
                recordings: ext.recordings.length,
                announcements: ext.announcements.length,
                messages: messages.length,
                admissions: admissions.length,
              }}
              onRefresh={refreshAll}
              onSeedDefaults={adminSeedDefaultPortalContent}
              onNotify={notify}
            />
          )}
        </div>
      </div>

      {/* Preserved Google Workspace Hub Modal */}
      <ModalDialog
        open={showWorkspaceModal}
        title="Google Workspace Hub"
        subtitle="Connect Drive, Sheets, Gmail, Slides, and Classroom (in-memory OAuth session)."
        maxWidth="max-w-5xl"
        onClose={() => setShowWorkspaceModal(false)}
      >
        <Suspense fallback={<AdminPanelFallback />}>
          <WorkspacePanel
            admissions={admissions}
            onNotify={(msg) => notify(msg, 'success')}
          />
        </Suspense>
      </ModalDialog>

      {/* Google Calendar & Automated Drive Backups Modal */}
      <ModalDialog
        open={showCalendarModal}
        title="Google Calendar & Automated Drive Backups"
        subtitle="Sync live study circles & admission interviews, and back up diplomas & curriculum docs."
        maxWidth="max-w-5xl"
        onClose={() => setShowCalendarModal(false)}
      >
        <Suspense fallback={<AdminPanelFallback />}>
          <GoogleCalendarDrivePanel
            courses={ext.courses}
            admissions={admissions}
            teachers={teachers}
            books={ext.books}
            liveSessions={ext.liveSessions}
            announcements={ext.announcements}
            brandName={settings.brandName}
            roleLabel="admin"
            onRefreshCms={() => refreshAll(false)}
            onNotify={notify}
          />
        </Suspense>
      </ModalDialog>

      {/* Multi-Tenant Hub: Switcher, Branches Directory, PostgreSQL RLS Schema, Roadmap */}
      <ModalDialog
        open={showMultiTenantModal}
        title="Multi-Tenant Branches, PostgreSQL Schema & Roadmap"
        subtitle="Interactive organization/branch switcher and downloadable RLS SQL blueprint."
        maxWidth="max-w-6xl"
        onClose={() => setShowMultiTenantModal(false)}
      >
        <Suspense fallback={<AdminPanelFallback />}>
          <MultiTenantHub
            selectedOrgId={selectedOrgId}
            selectedBranchId={selectedBranchId}
            onSelectOrg={setSelectedOrgId}
            onSelectBranch={setSelectedBranchId}
            liveCounts={{
              students: userProfiles.filter((u) => u.role === 'student').length,
              teachers: teachers.length,
              courses: ext.courses.length,
              admissions: admissions.length,
            }}
            onOpenRegistration={() => {
              setShowMultiTenantModal(false);
              setShowRegistrationModal(true);
            }}
          />
        </Suspense>
      </ModalDialog>

      {/* Academic Operations: Billing, Hifz Tracker, Tri-Calendar Timetable */}
      <ModalDialog
        open={showOpsModal}
        title="Academic Operations & Revenue"
        subtitle="Multi-currency billing (ETB/USD/SAR/EUR), Hifz Sabaq/Sabqi/Manzil tracker, and Tri-Calendar timetable."
        maxWidth="max-w-6xl"
        onClose={() => setShowOpsModal(false)}
      >
        <Suspense fallback={<AdminPanelFallback />}>
          <AcademicOpsPanel
            activeBranchId={selectedBranchId}
            onNotify={notify}
          />
        </Suspense>
      </ModalDialog>

      {/* Online Exams, Bulk Question Import & Anti-Phish Shield */}
      <ModalDialog
        open={showExamsModal}
        title={isOm ? 'Qormaata Online & Anti-Phish' : 'Online Exam Suite & Anti-Phish Shield'}
        subtitle={
          isOm
            ? 'Gaaffilee CSV/JSON fe’i, kuusaa gaaffii bulchi, fi qormaata yeroo murtaa’aa gaggeessi.'
            : 'Manage the question bank, bulk import CSV/JSON questions, configure Anti-Phish Shield, and run timed assessments.'
        }
        maxWidth="max-w-6xl"
        onClose={() => setShowExamsModal(false)}
      >
        <Suspense fallback={<AdminPanelFallback />}>
          <ExamAndQuizSuite lang={lang} />
        </Suspense>
      </ModalDialog>

      {/* Dedicated Portal & Registration Links */}
      <ModalDialog
        open={showLinksModal}
        title={isOm ? 'Liinkiiwwan Portaalaa & Galmee Addaa' : 'Dedicated Portal & Registration Links'}
        subtitle={
          isOm
            ? 'Liinkiiwwan qofaa Barataa, Barsiisaa, Boordii, Barnoota Live fi Admin qoodi.'
            : 'Share separate direct URLs for Student Registration, Teacher Registration, Public Portal, and Admin Console.'
        }
        maxWidth="max-w-3xl"
        onClose={() => setShowLinksModal(false)}
      >
        <Suspense fallback={<AdminPanelFallback />}>
          <PortalLinksCard
            lang={lang}
            navigate={(route, param) => {
              setShowLinksModal(false);
              navigate(route, param);
            }}
          />
        </Suspense>
      </ModalDialog>

      {/* Shared Multi-Tenant Registration Shell */}
      {showRegistrationModal && (
        <Suspense fallback={null}>
          <MultiTenantRegistrationShell
            open={showRegistrationModal}
            lang={lang}
            onClose={() => setShowRegistrationModal(false)}
            context="admin"
            existingEmails={userProfiles.map((u) => u.email)}
            existingPhones={admissions.map((a) => a.phone)}
            onCompleted={(summary) => notify(summary, 'success')}
          />
        </Suspense>
      )}
    </div>
  );
};
