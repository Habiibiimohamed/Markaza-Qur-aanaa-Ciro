import React, { useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  Library,
  LogOut,
  Mail,
  Shield,
  UserCheck,
  Users,
  AlertCircle,
} from 'lucide-react';
import {
  CourseItem,
  Language,
  LearnerProgress,
  PageRoute,
  ProgramItem,
  UserProfile,
  UserRole,
} from '../types';
import { auth, googleProvider } from '../lib/firebase';
import { fetchOrCreateUserProfile, fetchUserProgress } from '../lib/portalService';
import { updateBasicUserProfile } from '../lib/rbacService';
import {
  ALL_PERMISSIONS,
  getEffectivePermissions,
  getRoleMeta,
  isStaffRole,
} from '../data/rbac';
import { PageBanner } from './Layout';
import { WorkspacePanel } from './WorkspacePanel';
import { CertificateGenerator } from './CertificateGenerator';
import { RolePortals } from './portals/RolePortals';
import { GoogleCalendarDrivePanel } from './enterprise/GoogleCalendarDrivePanel';
import { MultiTenantRegistrationShell } from './shared/MultiTenantRegistrationShell';
import { ModalDialog } from './admin/AdminShared';
import { PortalLinksCard } from './PortalLinksCard';

interface AuthPortalProps {
  lang: Language;
  user: User | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
  programs: ProgramItem[];
  courses: CourseItem[];
  navigate: (r: PageRoute, param?: string) => void;
}

const ROLE_LABELS: Record<UserRole, { om: string; en: string }> = {
  super_admin: { om: 'Bulchaa Olaanaa (Super Admin)', en: 'Super Administrator' },
  admin: { om: 'Bulchaa (Admin)', en: 'Administrator' },
  editor: { om: 'Gulaalaa Qabiyyee (Editor)', en: 'Content Editor' },
  registrar: { om: 'Galmeessaa (Registrar)', en: 'Admissions Registrar' },
  accountant: { om: 'Abbaa Faayinaansii', en: 'Finance Officer' },
  board_member: { om: 'Miseensa Boordii', en: 'Board Member' },
  teacher: { om: 'Barsiisaa / Ustaaza', en: 'Teacher / Ustaaz' },
  student: { om: 'Barataa (Student)', en: 'Student' },
  parent: { om: 'Maatii / Waardiyyaa', en: 'Parent / Guardian' },
};

function mapAuthError(code: string | undefined, lang: Language): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return lang === 'om'
        ? 'Imeeliin ykn jechi iccitii sirrii miti.'
        : 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return lang === 'om'
        ? 'Imeeliin kun duraan galmaa’eera. Maaloo seenaa.'
        : 'This email is already registered. Please sign in instead.';
    case 'auth/weak-password':
      return lang === 'om'
        ? 'Jechi iccitii yoo xiqqaate arfii 6 qabaachuu qaba.'
        : 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return lang === 'om' ? 'Teessoon imeelii sirrii miti.' : 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return lang === 'om' ? 'Google’iin seenuun cufameera.' : 'Google sign-in window was closed.';
    default:
      return lang === 'om'
        ? 'Seenuun hin milkoofne. Irra deebi’aa yaalaa.'
        : 'Authentication failed. Please try again.';
  }
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  lang,
  user,
  authReady,
  userProfile,
  onProfileChange,
  programs,
  courses,
  navigate,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState<'student' | 'parent'>('student');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState<Record<string, LearnerProgress>>({});
  const [showRegShell, setShowRegShell] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [editingBasic, setEditingBasic] = useState(false);
  const [basicName, setBasicName] = useState('');
  const [basicPhone, setBasicPhone] = useState('');
  const [basicAge, setBasicAge] = useState('');
  const [basicInterest, setBasicInterest] = useState('');

  useEffect(() => {
    if (userProfile) {
      setBasicName(userProfile.displayName || '');
      setBasicPhone(userProfile.phone || '');
      setBasicAge(userProfile.age || '');
      setBasicInterest(userProfile.courseInterest || '');
    }
  }, [userProfile]);

  const handleSaveBasicProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !basicName.trim()) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateBasicUserProfile(user.uid, {
        displayName: basicName.trim(),
        phone: basicPhone.trim(),
        age: basicAge.trim(),
        courseInterest: basicInterest.trim(),
      });
      if (userProfile) {
        onProfileChange({
          ...userProfile,
          displayName: basicName.trim(),
          phone: basicPhone.trim(),
          age: basicAge.trim(),
          courseInterest: basicInterest.trim(),
        });
      }
      setEditingBasic(false);
      setMessage(
        lang === 'om'
          ? 'Odeeffannoon bu’uuraa keessan milkaa’inaan haaromfameera.'
          : 'Your basic profile information has been updated.'
      );
    } catch {
      setError(
        lang === 'om'
          ? 'Odeeffannoo haaromsuun hin milkoofne.'
          : 'Failed to update basic profile information.'
      );
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setProgress({});
      return;
    }
    fetchUserProgress(user.uid)
      .then(setProgress)
      .catch(() => {});
  }, [user]);

  const handleGoogleSignIn = async () => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await fetchOrCreateUserProfile(cred.user, accountType);
      onProfileChange(profile);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const profile = await fetchOrCreateUserProfile(cred.user, 'student');
      onProfileChange(profile);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!displayName.trim()) {
      setError(lang === 'om' ? 'Maqaa guutuu galchaa.' : 'Please enter your full name.');
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: displayName.trim() });
      const profile = await fetchOrCreateUserProfile(
        cred.user,
        accountType,
        displayName.trim()
      );
      onProfileChange(profile);
      await sendEmailVerification(cred.user).catch(() => {});
      setMessage(
        lang === 'om'
          ? 'Akkaawuntiin uumameera! Imeelii mirkaneessaa isiniif ergame ilaalaa.'
          : 'Account created! Please check your email inbox to verify your address.'
      );
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage(
        lang === 'om'
          ? 'Liinkiin jecha iccitii haaromsuu imeelii keessanitti ergameera.'
          : 'Password reset link has been sent to your email.'
      );
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await sendEmailVerification(user);
      setMessage(
        lang === 'om'
          ? 'Imeeliin mirkaneessaa irra deebi’amee ergameera.'
          : 'Verification email resent. Check your inbox.'
      );
    } catch {
      setError(
        lang === 'om'
          ? 'Amma erguu hin dandeenye. Daqiiqaa muraasa booda yaalaa.'
          : 'Could not send email right now. Try again shortly.'
      );
    } finally {
      setBusy(false);
    }
  };

  const completedLessons = Object.values(progress).filter((p) => p.completed).length;
  const quizScores = Object.values(progress)
    .map((p) => p.quizScore)
    .filter((s): s is number => typeof s === 'number');
  const avgQuiz =
    quizScores.length > 0
      ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
      : null;

  if (!authReady) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center text-sm text-[#6B7280]">
        {lang === 'om' ? 'Mirkaneessaa jira...' : 'Checking session...'}
      </div>
    );
  }

  // Signed-in Role Workspace
  if (user) {
    const role: UserRole = userProfile?.role || 'student';
    const roleLabel = ROLE_LABELS[role] || getRoleMeta(role);
    const isStaff = isStaffRole(role) && userProfile?.status !== 'suspended';
    const effectivePerms =
      userProfile?.status === 'suspended'
        ? []
        : getEffectivePermissions(role, userProfile?.permissions);

    return (
      <div>
        <PageBanner
          lang={lang}
          title={lang === 'om' ? 'Akkaawuntii Koo' : 'My Account Portal'}
          subtitle={
            lang === 'om'
              ? 'Fuula tajaajila gahee keessanii (role-based portal) Markaza Qur’aanaa.'
              : 'Role-based portal workspace for Markaza Qur’aanaa members and staff.'
          }
          crumbLabel={lang === 'om' ? 'Akkaawuntii' : 'Account'}
          arabicAccent="بوابة الحساب"
          navigate={navigate}
        />

        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-12 space-y-6">
          {!user.emailVerified && (
            <div className="p-4 rounded-xl bg-[#F8F2E2] border border-[#C8A44D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#1F2937]">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#A68432] shrink-0" />
                {lang === 'om'
                  ? 'Imeeliin keessan ammayyuu hin mirkanoofne. Guddina barnootaa olkaa’uuf mirkaneessaa.'
                  : 'Your email is not yet verified. Verify it to sync course progress and access protected staff tools.'}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={handleResendVerification}
                className="px-3.5 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] shrink-0 whitespace-nowrap cursor-pointer"
              >
                {lang === 'om' ? 'Irra Deebi’ii Ergi' : 'Resend Email'}
              </button>
            </div>
          )}

          {message && (
            <div className="p-3.5 rounded-lg bg-[#16803C]/10 border border-[#16803C]/30 text-sm text-[#16803C] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {/* Profile Summary Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#A68432]">
                <UserCheck className="w-4 h-4" />
                <span>{lang === 'om' ? roleLabel.om : roleLabel.en}</span>
                <span aria-hidden="true" className="text-[#C8A44D]">·</span>
                <span className="text-[#6B7280] font-normal">
                  {user.emailVerified
                    ? lang === 'om'
                      ? 'Imeelii Mirkanaa’e'
                      : 'Verified Email'
                    : lang === 'om'
                      ? 'Mirkaneessa Eegamaa Jira'
                      : 'Verification Pending'}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-[#0B2545]">
                {userProfile?.displayName || user.displayName || user.email}
              </h2>
              <p className="text-sm text-[#6B7280]">{user.email}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#E5C97B]" />
                  <span>{lang === 'om' ? 'Dashboard Bulchiinsaa' : 'Open Staff Console'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingBasic((v) => !v)}
                className="px-4 py-2.5 rounded-lg border border-[#C8A44D]/60 bg-[#F8F2E2]/60 text-sm font-semibold text-[#0B2545] hover:bg-[#F8F2E2] inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap cursor-pointer"
              >
                <span>{lang === 'om' ? 'Odeeffannoo Bu’uuraa Gulaali' : 'Edit Basic Profile'}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await signOut(auth);
                  onProfileChange(null);
                }}
                className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-medium text-[#374151] hover:border-[#0B2545] inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{lang === 'om' ? 'Ba’i' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          {userProfile?.status === 'suspended' && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'om'
                  ? 'Akkaawuntiin keessan bulchiinsaan yeroodhaaf dhaabameera. Hayyamni hojjettootaa hundi cufameera.'
                  : 'Your account is currently suspended by an administrator. Staff and editing permissions are temporarily revoked.'}
              </span>
            </div>
          )}

          {editingBasic && (
            <form
              onSubmit={handleSaveBasicProfile}
              className="bg-white border border-[#C8A44D]/50 rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-[#0B2545]">
                {lang === 'om' ? 'Odeeffannoo Bu’uuraa Koo Gulaali' : 'Edit My Basic Profile Data'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{lang === 'om' ? 'Maqaa Guutuu' : 'Full Name'}</span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={basicName}
                    onChange={(e) => setBasicName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{lang === 'om' ? 'Lakkoofsa Bilbilaa' : 'Phone Number'}</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={basicPhone}
                    onChange={(e) => setBasicPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{lang === 'om' ? 'Umurii' : 'Age'}</span>
                  <input
                    type="text"
                    maxLength={10}
                    value={basicAge}
                    onChange={(e) => setBasicAge(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="font-semibold text-slate-700">{lang === 'om' ? 'Fedhii Koorsii' : 'Course Interest'}</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={basicInterest}
                    onChange={(e) => setBasicInterest(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBasic(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {lang === 'om' ? 'Haqi' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50 cursor-pointer"
                >
                  {lang === 'om' ? 'Olkaa’i' : 'Save Basic Data'}
                </button>
              </div>
            </form>
          )}

          {/* Role-Specific Workspace */}
          {isStaff && (
            <div className="bg-[#0B2545] text-white rounded-2xl p-6 sm:p-8 border border-[#C8A44D]/35 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#E5C97B] text-sm font-semibold">
                  <Shield className="w-4 h-4" />
                  <span>{lang === 'om' ? `${roleLabel.om} — Hayyama Hojjettootaa` : `${roleLabel.en} Access`}</span>
                </div>
                <span className="text-xs text-blue-200">
                  {effectivePerms.length}/{ALL_PERMISSIONS.length}{' '}
                  {lang === 'om' ? 'hayyama qaba' : 'permissions granted'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {effectivePerms.map((pKey) => {
                  const meta = ALL_PERMISSIONS.find((m) => m.key === pKey);
                  if (!meta) return null;
                  return (
                    <span
                      key={pKey}
                      className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[11px] font-medium text-blue-50"
                    >
                      {lang === 'om' ? meta.labelOm : meta.labelEn}
                    </span>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="px-5 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-sm font-semibold hover:bg-[#d6b662] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{lang === 'om' ? 'Gara Koonsolii Bulchiinsaa Deemi' : 'Open Staff Console'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {role === 'teacher' && (
            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-2 text-[#0B2545] font-bold text-lg">
                  <Users className="w-5 h-5 text-[#A68432]" />
                  <span>{lang === 'om' ? 'Fuula Barsiisaa' : 'Teacher Workspace'}</span>
                </div>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {lang === 'om'
                    ? 'Akka barsiisaa Markaza Qur’aanaatti sagantaalee fi koorsiiwwan online ilaaluu fi barnoota deeggaruu dandeessu.'
                    : 'Welcome to the educator workspace. Browse active center programs, structured e-learning courses, library references, and connected Google Workspace tools.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F2F5F9] border border-gray-200/80">
                    <p className="text-xs text-[#6B7280]">
                      {lang === 'om' ? 'Sagantaalee Hojii Irra Jiran' : 'Active Programs'}
                    </p>
                    <p className="text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                      {programs.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F2F5F9] border border-gray-200/80">
                    <p className="text-xs text-[#6B7280]">
                      {lang === 'om' ? 'Koorsiiwwan Online' : 'E-Learning Courses'}
                    </p>
                    <p className="text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                      {courses.length}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('elearning')}
                    className="px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{lang === 'om' ? 'Barnoota Online Bani' : 'Open E-Learning'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('programs')}
                    className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-[#1F2937] hover:border-[#0B2545] cursor-pointer"
                  >
                    {lang === 'om' ? 'Sagantaalee Ilaali' : 'View Programs'}
                  </button>
                </div>
              </div>
              <RolePortals
                initialRole="teacher"
                displayName={userProfile?.displayName || user.displayName || 'Teacher'}
                courses={courses}
                navigate={navigate}
                onOpenCalendar={() => setShowCalendarModal(true)}
              />
              <WorkspacePanel />
              <ModalDialog
                open={showCalendarModal}
                title="Google Calendar & Drive Backups"
                maxWidth="max-w-5xl"
                onClose={() => setShowCalendarModal(false)}
              >
                <GoogleCalendarDrivePanel
                  teachers={[]}
                  admissions={[]}
                  courses={courses.map((c) => ({ ...c, status: 'published' as const }))}
                  roleLabel="teacher"
                />
              </ModalDialog>
            </div>
          )}

          {(role === 'student' || role === 'parent') && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRegShell(true)}
                  className="px-4 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B]"
                >
                  Open Multi-Tenant Registration Form
                </button>
              </div>
              <RolePortals
                initialRole={role}
                displayName={userProfile?.displayName || user.displayName || 'Learner'}
                courses={courses}
                navigate={navigate}
                lang={lang}
                studentId={user.uid}
                progress={progress}
              />
              <MultiTenantRegistrationShell
                open={showRegShell}
                onClose={() => setShowRegShell(false)}
                context="public"
                defaultPersonType="student"
              />
              <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-2 text-[#0B2545] font-bold text-lg">
                  <GraduationCap className="w-5 h-5 text-[#A68432]" />
                  <span>
                    {role === 'parent'
                      ? lang === 'om'
                        ? 'Fuula Maatii / Waardiyyaa'
                        : 'Parent / Guardian Workspace'
                      : lang === 'om'
                        ? 'Fuula Barataa'
                        : 'Student Workspace'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F2F5F9] border border-gray-200/80">
                    <p className="text-xs text-[#6B7280]">
                      {lang === 'om' ? 'Barnoota Xumuraman' : 'Completed Lessons'}
                    </p>
                    <p className="text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                      {completedLessons}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F2F5F9] border border-gray-200/80">
                    <p className="text-xs text-[#6B7280]">
                      {lang === 'om' ? 'Giddu-galeessa Qormaataa' : 'Average Quiz Score'}
                    </p>
                    <p className="text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                      {avgQuiz !== null ? `${avgQuiz}%` : '—'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('elearning')}
                    className="px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{lang === 'om' ? 'Barnoota Itti Fufi' : 'Continue E-Learning'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('admission')}
                    className="px-4 py-2.5 rounded-lg border border-[#C8A44D] bg-[#F8F2E2] text-[#0B2545] text-sm font-semibold hover:bg-[#f2e8cb] cursor-pointer"
                  >
                    {lang === 'om' ? 'Haala Galmee Hordofi' : 'Admission & Status'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('library')}
                    className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-[#1F2937] hover:border-[#0B2545] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Library className="w-4 h-4" />
                    <span>{lang === 'om' ? 'Maktabaa' : 'Library'}</span>
                  </button>
                </div>
              </div>

              <CertificateGenerator
                lang={lang}
                studentUid={user.uid}
                defaultStudentName={userProfile?.displayName || user.displayName || user.email || 'Student'}
                courses={courses}
                progress={progress}
                navigate={navigate}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Signed-out Role-Based Sign In / Sign Up
  return (
    <div>
      <PageBanner
        lang={lang}
        title={lang === 'om' ? 'Seensa Akkaawuntii' : 'Role-Based Sign In'}
        subtitle={
          lang === 'om'
            ? 'Barattoota, maatii, barsiisotaa fi bulchiinsa Markaza Qur’aanaaf seensa nageenya qabu.'
            : 'Secure access for students, parents, teachers, and administrators of Markaza Qur’aanaa.'
        }
        crumbLabel={lang === 'om' ? 'Seeni' : 'Sign In'}
        arabicAccent="تسجيل الدخول"
        navigate={navigate}
      />

      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-lg bg-[#F2F5F9] p-1 border border-gray-200">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setMessage('');
              }}
              className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              {lang === 'om' ? 'Seeni' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setMessage('');
              }}
              className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'signup' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              {lang === 'om' ? 'Akkaawuntii Uumi' : 'Create Account'}
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-[#B42318]/25 text-xs text-[#B42318] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {message && (
            <div className="p-3 rounded-lg bg-[#16803C]/10 border border-[#16803C]/30 text-xs text-[#16803C] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#374151] mb-1">
                  {lang === 'om' ? 'Imeelii' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-3.5" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="text-xs font-medium text-[#374151]">
                    {lang === 'om' ? 'Jecha Iccitii' : 'Password'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                      setMessage('');
                    }}
                    className="text-xs text-[#0B2545] hover:underline cursor-pointer"
                  >
                    {lang === 'om' ? 'Iccitii dagattanii?' : 'Forgot password?'}
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6B7280] absolute left-3 top-3.5" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] disabled:opacity-60 min-h-[46px] cursor-pointer"
              >
                {busy
                  ? lang === 'om'
                    ? 'Seenaa jira...'
                    : 'Signing in...'
                  : lang === 'om'
                    ? 'Imeeliin Seeni'
                    : 'Sign In with Email'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-[#374151] mb-1">
                  {lang === 'om' ? 'Maqaa Guutuu' : 'Full Name'}
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  {lang === 'om' ? 'Gosa Akkaawuntii' : 'Account Role'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['student', 'parent'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAccountType(r)}
                      className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors min-h-[42px] cursor-pointer ${
                        accountType === r
                          ? 'border-[#0B2545] bg-[#0B2545] text-white'
                          : 'border-gray-300 bg-white text-[#374151] hover:border-[#0B2545]'
                      }`}
                    >
                      {lang === 'om' ? ROLE_LABELS[r].om : ROLE_LABELS[r].en}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#6B7280] mt-1.5 leading-relaxed">
                  {lang === 'om'
                    ? 'Gaheen Barsiisaa fi Bulchaa nageenyaaf bulchiinsaan qofa kennama.'
                    : 'Teacher and Administrator roles are assigned strictly by a verified administrator.'}
                </p>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-[#374151] mb-1">
                  {lang === 'om' ? 'Imeelii' : 'Email Address'}
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] focus:outline-none min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-[#374151] mb-1">
                  {lang === 'om' ? 'Jecha Iccitii (yoo xiqqaate 6)' : 'Password (min 6 characters)'}
                </label>
                <input
                  id="signup-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] focus:outline-none min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] disabled:opacity-60 min-h-[46px] cursor-pointer"
              >
                {busy
                  ? lang === 'om'
                    ? 'Uumaa jira...'
                    : 'Creating account...'
                  : lang === 'om'
                    ? 'Akkaawuntii Uumi'
                    : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <p className="text-xs text-[#6B7280] leading-relaxed">
                {lang === 'om'
                  ? 'Imeelii keessan galchaa; liinkii jecha iccitii haaromsuu isiniif ergina.'
                  : 'Enter your email address and we will send a password reset link.'}
              </p>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] focus:outline-none min-h-[44px]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] disabled:opacity-60 min-h-[46px] cursor-pointer"
              >
                {lang === 'om' ? 'Liinkii Ergi' : 'Send Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs text-[#0B2545] hover:underline cursor-pointer"
              >
                {lang === 'om' ? 'Gara seensaatti deebi’i' : 'Back to Sign In'}
              </button>
            </form>
          )}

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-[#6B7280]">
                {lang === 'om' ? 'yookaan' : 'or'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3 rounded-lg border border-[#C8A44D] bg-[#F8F2E2]/55 text-[#0B2545] text-sm font-semibold hover:bg-[#F8F2E2] transition-colors min-h-[46px] cursor-pointer"
          >
            {lang === 'om' ? 'Google’iin Itti Fufi' : 'Continue with Google'}
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 pb-16">
        <PortalLinksCard lang={lang} navigate={navigate} />
      </div>
    </div>
  );
};
