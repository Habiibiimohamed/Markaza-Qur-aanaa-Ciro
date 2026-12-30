import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  KeyRound,
  Save,
  Send,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  TENANT_BRANCHES,
  TENANT_ORGANIZATIONS,
} from '../../data/multiTenantData';
import {
  loadStore,
  RegisteredPerson,
  saveStore,
  STORE_KEYS,
} from '../../data/orgStore';
import {
  StudentIdentitySection,
  StudentRegistrationFormData,
} from './StudentIdentitySection';
import {
  TeacherIdentitySection,
  TeacherRegistrationFormData,
} from './TeacherIdentitySection';

interface MultiTenantRegistrationShellProps {
  open: boolean;
  onClose: () => void;
  context: 'admin' | 'public';
  defaultPersonType?: 'student' | 'teacher';
  inline?: boolean;
  lockPersonType?: boolean;
  lang?: 'om' | 'en';
  lockedOrgId?: string;
  existingEmails?: string[];
  existingPhones?: string[];
  onCompleted?: (summary: string) => void;
}

function generateSecurePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export const MultiTenantRegistrationShell: React.FC<MultiTenantRegistrationShellProps> = ({
  open,
  onClose,
  context,
  defaultPersonType = 'student',
  inline = false,
  lockPersonType = false,
  lang = 'om',
  lockedOrgId,
  existingEmails = [],
  existingPhones = [],
  onCompleted,
}) => {
  const [personType, setPersonType] = useState<'student' | 'teacher'>(defaultPersonType);
  useEffect(() => {
    setPersonType(defaultPersonType);
  }, [defaultPersonType]);
  const [orgId, setOrgId] = useState<string>(lockedOrgId || TENANT_ORGANIZATIONS[0].id);
  const orgBranches = useMemo(
    () => TENANT_BRANCHES.filter((b) => b.organizationId === orgId),
    [orgId]
  );
  const [branchId, setBranchId] = useState<string>(orgBranches[0]?.id || TENANT_BRANCHES[0].id);
  const [mode, setMode] = useState<'create' | 'inquiry'>(
    context === 'admin' ? 'create' : 'inquiry'
  );
  const [authMethod, setAuthMethod] = useState<'auto' | 'user_set'>('auto');
  const [userPassword, setUserPassword] = useState('');
  const [uiLang, setUiLang] = useState<'om' | 'en' | 'ar'>(lang);
  useEffect(() => {
    setUiLang(lang);
  }, [lang]);
  const isOm = uiLang === 'om';
  const [error, setError] = useState('');
  const [issuedCreds, setIssuedCreds] = useState<{
    name: string;
    email: string;
    tempPassword: string;
    branch: string;
    type: string;
    mode: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [student, setStudent] = useState<StudentRegistrationFormData>({
    fullName: '',
    arabicName: '',
    dob: '',
    age: '',
    dialCode: '+251',
    phone: '',
    email: '',
    avatar_url: '',
    profile_photo_id: '',
    branchId: branchId,
    programs: ['Hifz'],
    levelTrack: 'Beginner',
    learningMode: 'Hybrid',
    initialStatus: context === 'admin' ? 'Active' : 'Pending Review',
    guardianName: '',
    guardianRelation: '',
    guardianPhone: '',
    guardianEmail: '',
    linkParentPortal: false,
    emergencyContact: '',
    medicalNotes: '',
    consentTerms: false,
    consentMedia: false,
    consentAlerts: true,
  });

  const [teacher, setTeacher] = useState<TeacherRegistrationFormData>({
    title: 'Ustaz',
    fullName: '',
    email: '',
    phone: '',
    avatar_url: '',
    profile_photo_id: '',
    bioOm: '',
    bioEn: '',
    qualifications: '',
    primaryBranchId: branchId,
    additionalBranchIds: [],
    specializations: ['Hifz', 'Tajwid'],
    supportedLevels: 'Beginner - Advanced',
    employmentType: 'Full-Time',
    weeklyCapacityHours: '20',
    teachingTimezone: 'Africa/Addis_Ababa',
    approvalStatus: context === 'admin' ? 'Approved' : 'Pending Approval',
    forcePasswordReset: true,
    staffId: '',
    payoutCurrency: 'ETB',
    payoutNotes: '',
  });

  if (!open) return null;

  const activeBranch =
    orgBranches.find((b) => b.id === branchId) || orgBranches[0] || TENANT_BRANCHES[0];

  const activeEmail = personType === 'student' ? student.email : teacher.email;
  const activePhone =
    personType === 'student' ? `${student.dialCode}${student.phone}` : teacher.phone;

  const duplicateWarning =
    (activeEmail && existingEmails.some((e) => e.toLowerCase() === activeEmail.trim().toLowerCase()))
      ? 'An account with this email already exists in the directory.'
      : (activePhone.length > 6 && existingPhones.some((p) => p && activePhone.includes(p.replace(/\s+/g, ''))))
      ? 'A record with a matching phone number was found.'
      : undefined;

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        'markaza_registration_draft',
        JSON.stringify({ personType, orgId, branchId, mode, uiLang, student, teacher })
      );
      onCompleted?.('Registration draft saved locally.');
    } catch {
      setError('Could not save draft in browser storage.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (personType === 'student') {
      if (!student.fullName.trim()) {
        setError('Student full name is required.');
        return;
      }
      if (!student.consentTerms) {
        setError('Please accept the Terms & Code of Conduct before proceeding.');
        return;
      }
      if (mode === 'create' && authMethod === 'user_set' && userPassword.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      const tempPw = authMethod === 'auto' ? generateSecurePassword() : userPassword;
      const emailVal =
        student.email.trim() ||
        `${student.fullName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@markaza.local`;
      const regCode = `MQS-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      const existingReg = loadStore<RegisteredPerson[]>(STORE_KEYS.registered, []);
      saveStore(STORE_KEYS.registered, [
        {
          id: `reg-${Date.now()}`,
          code: regCode,
          kind: 'student',
          fullName: student.fullName.trim(),
          arabicName: student.arabicName?.trim() || undefined,
          roleOrProgram: student.programs.join(', ') || 'Hifz & Quran',
          branchName: activeBranch.name,
          email: emailVal,
          phone: `${student.dialCode}${student.phone}`,
          guardianOrDept: student.guardianName
            ? `${student.guardianName} (${student.guardianPhone})`
            : undefined,
          photoDataUrl: student.avatar_url || undefined,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...existingReg,
      ]);
      setIssuedCreds({
        name: student.fullName.trim(),
        email: emailVal,
        tempPassword: mode === 'create' ? tempPw : `Inquiry Ref: ${regCode}`,
        branch: activeBranch.name,
        type: 'Student',
        mode: mode === 'create' ? 'Account Created' : 'Admission Inquiry Submitted',
      });
    } else {
      if (!teacher.fullName.trim() || !teacher.email.trim()) {
        setError('Teacher full name and email are required.');
        return;
      }
      const tempPw = authMethod === 'auto' ? generateSecurePassword() : userPassword || generateSecurePassword();
      const regCode = `MQT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      const existingReg = loadStore<RegisteredPerson[]>(STORE_KEYS.registered, []);
      saveStore(STORE_KEYS.registered, [
        {
          id: `reg-${Date.now()}`,
          code: regCode,
          kind: 'teacher',
          fullName: `${teacher.title} ${teacher.fullName.trim()}`,
          roleOrProgram: teacher.specializations.join(', ') || 'Quran Instructor',
          branchName: activeBranch.name,
          email: teacher.email.trim(),
          phone: teacher.phone,
          photoDataUrl: teacher.avatar_url || undefined,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...existingReg,
      ]);
      setIssuedCreds({
        name: `${teacher.title} ${teacher.fullName.trim()}`,
        email: teacher.email.trim(),
        tempPassword: tempPw,
        branch: activeBranch.name,
        type: 'Teacher',
        mode: mode === 'create' ? 'Teacher Provisioned' : 'Faculty Application Submitted',
      });
    }
  };

  const handleCopyCreds = () => {
    if (!issuedCreds) return;
    navigator.clipboard?.writeText(
      `Name: ${issuedCreds.name}\nEmail: ${issuedCreds.email}\nBranch: ${issuedCreds.branch}\nTemp Password: ${issuedCreds.tempPassword}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCreds = () => {
    if (!issuedCreds) return;
    const text = [
      "Al-Furqan / Markaza Qur'aanaa — One-Time Credentials",
      '------------------------------------------------------',
      `Role: ${issuedCreds.type}`,
      `Status: ${issuedCreds.mode}`,
      `Name: ${issuedCreds.name}`,
      `Branch: ${issuedCreds.branch}`,
      `Login Email: ${issuedCreds.email}`,
      `Temporary Password: ${issuedCreds.tempPassword}`,
      '',
      'Note: Please change this password immediately upon first login.',
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Credentials-${issuedCreds.type}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={
        inline
          ? 'w-full'
          : 'fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-[#071A33]/65 backdrop-blur-xs'
      }
    >
      <div
        className={`w-full flex flex-col bg-white rounded-2xl border border-[#C8A44D]/40 overflow-hidden ${
          inline ? 'shadow-sm' : 'max-w-4xl max-h-[94vh] shadow-2xl'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between gap-4 border-b border-[#C8A44D]/40">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/loog_6003b99d.jpg"
              alt="Al-Furqan"
              className="w-10 h-10 rounded-full object-cover ring-2 ring-[#C8A44D] shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold truncate">
                {lockPersonType
                  ? personType === 'teacher'
                    ? isOm ? 'Foormii Galmee Barsiisotaa' : 'Teacher Registration Form'
                    : isOm ? 'Foormii Galmee Barattootaa' : 'Student Registration Form'
                  : isOm ? 'Galmee Waliigalaa Dameelee' : 'Shared Multi-Tenant Registration Shell'}
              </h2>
              <p className="text-xs text-[#E5C97B] truncate">
                {context === 'admin'
                  ? isOm ? 'Galmee Bulchiinsaan Deeggaramu' : 'Staff-Assisted Onboarding'
                  : isOm ? 'Galmee Ofii fi Gaaffii Iyyannoo' : 'Self-Service & Inquiry Onboarding'}
              </p>
            </div>
          </div>
          {!inline && (
            <button
              type="button"
              onClick={() => {
                setIssuedCreds(null);
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close registration"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className={inline ? 'p-5 sm:p-6' : 'flex-1 overflow-y-auto p-5 sm:p-6'}>
          {issuedCreds ? (
            <div className="max-w-lg mx-auto py-8 space-y-5 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#0B2545]">{issuedCreds.mode}</h3>
                <p className="text-sm text-slate-600 mt-1">
                  One-time onboarding card for <strong>{issuedCreds.name}</strong> ({issuedCreds.branch}).
                </p>
              </div>
              <div className="text-left bg-[#0B2545] text-white rounded-xl p-5 space-y-2 text-sm border border-[#C8A44D]/50">
                <p>
                  <span className="text-[#E5C97B] text-xs uppercase block">Login Email</span>
                  <span className="font-mono">{issuedCreds.email}</span>
                </p>
                <p>
                  <span className="text-[#E5C97B] text-xs uppercase block">One-Time Credential</span>
                  <span className="font-mono text-base font-bold">{issuedCreds.tempPassword}</span>
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyCreds}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B2545] bg-[#C8A44D]/20 border border-[#C8A44D]/50 rounded-lg"
                >
                  <Copy className="w-4 h-4" />
                  {copied ? 'Copied!' : 'Copy Credentials'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCreds}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
                >
                  <Download className="w-4 h-4 text-[#E5C97B]" />
                  Download Card (.txt)
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCompleted?.(`${issuedCreds.type} registration completed for ${issuedCreds.name}.`);
                  setIssuedCreds(null);
                  onClose();
                }}
                className="text-xs font-semibold text-slate-600 underline hover:text-[#0B2545]"
              >
                Done &amp; Return
              </button>
            </div>
          ) : (
            <form id="mt-reg-form" onSubmit={handleSubmit} className="space-y-6">
              {/* Context & Scope Header */}
              <div className="p-4 rounded-xl bg-[#F2F5F9] border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!lockPersonType ? (
                    <div className="inline-flex p-1 bg-white rounded-lg border border-slate-200 gap-1">
                      <button
                        type="button"
                        onClick={() => setPersonType('student')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md ${
                          personType === 'student'
                            ? 'bg-[#0B2545] text-[#E5C97B]'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {isOm ? 'Galmee Barataa' : 'Student Registration'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPersonType('teacher')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md ${
                          personType === 'teacher'
                            ? 'bg-[#0B2545] text-[#E5C97B]'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {isOm ? 'Galmee Barsiisaa' : 'Teacher Registration'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-[#0B2545]">
                      {personType === 'teacher'
                        ? isOm ? 'Foormii Addaa Galmee Barsiisotaa' : 'Dedicated Teacher Registration Form'
                        : isOm ? 'Foormii Addaa Galmee Barattootaa' : 'Dedicated Student Registration Form'}
                    </span>
                  )}

                  <div className="inline-flex p-1 bg-white rounded-lg border border-slate-200 gap-1">
                    <button
                      type="button"
                      onClick={() => setMode('create')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                        mode === 'create'
                          ? 'bg-[#C8A44D] text-[#071A33]'
                          : 'text-slate-600'
                      }`}
                    >
                      {isOm ? 'Akkaawuntii Uumi' : 'Create Account Now'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('inquiry')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                        mode === 'inquiry'
                          ? 'bg-[#C8A44D] text-[#071A33]'
                          : 'text-slate-600'
                      }`}
                    >
                      {isOm ? 'Iyyannoo Ergi' : 'Submit Inquiry'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-semibold uppercase text-slate-500 mb-1">
                      <Building2 className="w-3.5 h-3.5" />
                      Organization {lockedOrgId ? '(Locked by Subdomain)' : ''}
                    </label>
                    <select
                      disabled={Boolean(lockedOrgId)}
                      value={orgId}
                      onChange={(e) => {
                        const nextOrg = e.target.value;
                        setOrgId(nextOrg);
                        const firstBranch = TENANT_BRANCHES.find((b) => b.organizationId === nextOrg);
                        if (firstBranch) setBranchId(firstBranch.id);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                    >
                      {TENANT_ORGANIZATIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.domain})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-semibold uppercase text-slate-500 mb-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Branch / Campus
                    </label>
                    <select
                      value={branchId}
                      onChange={(e) => {
                        setBranchId(e.target.value);
                        setStudent((prev) => ({ ...prev, branchId: e.target.value }));
                        setTeacher((prev) => ({ ...prev, primaryBranchId: e.target.value }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {orgBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.timezone}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-[#0B2545]">
                  <span className="px-2 py-0.5 bg-white border border-slate-200 rounded-md font-medium">
                    Timezone: {activeBranch.timezone}
                  </span>
                  <span className="px-2 py-0.5 bg-white border border-slate-200 rounded-md font-medium">
                    Calendars: {activeBranch.calendarSystem}
                  </span>
                  <span className="px-2 py-0.5 bg-white border border-slate-200 rounded-md font-medium">
                    Currency: {activeBranch.currency}
                  </span>
                </div>
              </div>

              {/* Account & Security Block */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border border-slate-200 rounded-xl bg-white">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0B2545] mb-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#C8A44D]" />
                    Auth &amp; Credential Method
                  </label>
                  <select
                    value={authMethod}
                    onChange={(e) => setAuthMethod(e.target.value as 'auto' | 'user_set')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="auto">Auto-generate secure temporary credentials</option>
                    <option value="user_set">User-set password + email/SMS OTP</option>
                  </select>
                  {mode === 'create' && authMethod === 'user_set' && (
                    <input
                      type="password"
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      placeholder="Set password (min 8 chars)"
                      className="mt-2 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  )}
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0B2545] mb-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#C8A44D]" />
                    Preferred UI &amp; Communication Language
                  </label>
                  <div className="flex gap-2">
                    {(
                      [
                        { id: 'om', label: 'Afaan Oromoo (LTR)' },
                        { id: 'en', label: 'English (LTR)' },
                        { id: 'ar', label: 'العربية (RTL)' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setUiLang(l.id)}
                        className={`flex-1 px-2 py-2 text-[11px] font-semibold rounded-lg border ${
                          uiLang === l.id
                            ? 'bg-[#0B2545] text-white border-[#0B2545]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-medium text-rose-700 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {personType === 'student' ? (
                <StudentIdentitySection
                  data={student}
                  branches={orgBranches}
                  onChange={setStudent}
                  duplicateWarning={duplicateWarning}
                />
              ) : (
                <TeacherIdentitySection
                  data={teacher}
                  branches={orgBranches}
                  onChange={setTeacher}
                  showPayrollSection={context === 'admin'}
                  duplicateWarning={duplicateWarning}
                />
              )}
            </form>
          )}
        </div>

        {/* Footer Actions */}
        {!issuedCreds && (
          <div className="px-5 py-3.5 bg-[#F2F5F9] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {isOm ? 'Haqi' : 'Cancel'}
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B2545] bg-white border border-[#0B2545] rounded-lg hover:bg-slate-50"
              >
                <Save className="w-4 h-4" />
                {isOm ? 'Qixxa’ina Olkaa’i' : 'Save as Draft'}
              </button>
              <button
                type="submit"
                form="mt-reg-form"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
              >
                {mode === 'create' ? (
                  <>
                    <UserPlus className="w-4 h-4 text-[#E5C97B]" />
                    {isOm ? 'Galmeessi & Ergi' : 'Register & Send Invite'}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#E5C97B]" />
                    {isOm ? 'Iyyannoo Ergi' : 'Submit Inquiry'}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
