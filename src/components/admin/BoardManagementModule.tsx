import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Presentation,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  BOARD_ROLES,
  BoardMemberRecord,
  INITIAL_BOARD_MEMBERS,
  loadStore,
  saveStore,
  STORE_KEYS,
} from '../../data/orgStore';
import { TENANT_BRANCHES } from '../../data/multiTenantData';
import { Language } from '../../types';
import { exportReport, ReportFormat } from '../../lib/reportExporter';
import { SectionHeader } from './AdminShared';

interface BoardManagementModuleProps {
  lang?: Language;
  mode?: 'admin' | 'public-registration';
  onNotify?: (msg: string, tone?: 'success' | 'error') => void;
}

export const BoardManagementModule: React.FC<BoardManagementModuleProps> = ({
  lang = 'om',
  mode = 'admin',
  onNotify,
}) => {
  const isOm = lang === 'om';
  const [members, setMembers] = useState<BoardMemberRecord[]>(() =>
    loadStore<BoardMemberRecord[]>(STORE_KEYS.board, INITIAL_BOARD_MEMBERS)
  );
  const [roleFilter, setRoleFilter] = useState('all');
  const [submittedCode, setSubmittedCode] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    arabicName: '',
    roleTitle: BOARD_ROLES[0] as string,
    branchScope: 'All 6 Branches',
    email: '',
    phone: '',
    termStart: new Date().toISOString().slice(0, 10),
    termEnd: `${new Date().getFullYear() + 3}-12-31`,
    photoDataUrl: '',
    bio: '',
  });

  const persist = (next: BoardMemberRecord[]) => {
    setMembers(next);
    saveStore(STORE_KEYS.board, next);
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify?.('Image must be under 5MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photoDataUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) {
      onNotify?.('Full name and email are required.', 'error');
      return;
    }
    const memberCode = `MQB-${new Date().getFullYear()}-${String(members.length + 1).padStart(3, '0')}`;
    const item: BoardMemberRecord = {
      id: `brd-${Date.now()}`,
      memberCode,
      fullName: form.fullName.trim(),
      arabicName: form.arabicName.trim() || undefined,
      roleTitle: form.roleTitle,
      branchScope: form.branchScope,
      email: form.email.trim(),
      phone: form.phone.trim(),
      termStart: form.termStart,
      termEnd: form.termEnd,
      status: mode === 'admin' ? 'Active' : 'Pending',
      photoDataUrl: form.photoDataUrl || undefined,
      bio: form.bio.trim() || undefined,
    };
    persist([item, ...members]);
    setSubmittedCode(memberCode);
    setForm({
      ...form,
      fullName: '',
      arabicName: '',
      email: '',
      phone: '',
      photoDataUrl: '',
      bio: '',
    });
    onNotify?.(`Registered ${item.fullName} as ${item.roleTitle} (${memberCode}).`, 'success');
  };

  const handleExport = async (format: ReportFormat) => {
    await exportReport(
      {
        title: 'School Board & Management Directory',
        subtitle: `Total registered governance & management members: ${members.length}`,
        fileName: 'Markaza-Board-Management-Report',
        kpis: [
          { label: 'Total Members', value: String(members.length) },
          { label: 'Active Members', value: String(members.filter((m) => m.status === 'Active').length) },
          { label: 'Pending Review', value: String(members.filter((m) => m.status === 'Pending').length) },
        ],
        sheets: [
          {
            name: 'Board & Management',
            headers: ['Code', 'Full Name', 'Role', 'Branch Scope', 'Email', 'Phone', 'Term End', 'Status'],
            rows: members.map((m) => [
              m.memberCode,
              m.fullName,
              m.roleTitle,
              m.branchScope,
              m.email,
              m.phone,
              m.termEnd,
              m.status,
            ]),
          },
        ],
      },
      format
    );
    onNotify?.(`Board directory exported as ${format.toUpperCase()}.`, 'success');
  };

  const visible =
    roleFilter === 'all' ? members : members.filter((m) => m.roleTitle === roleFilter);

  return (
    <div className="space-y-6">
      {mode === 'admin' && (
        <SectionHeader
          title="School Board & Management"
          subtitle="Register board members, directors, and executive management with their official organizational roles."
          actions={
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { f: 'xlsx', label: 'Excel', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
                  { f: 'csv', label: 'CSV', icon: <Download className="w-3.5 h-3.5" /> },
                  { f: 'pptx', label: 'PPT', icon: <Presentation className="w-3.5 h-3.5" /> },
                  { f: 'pdf', label: 'PDF', icon: <FileText className="w-3.5 h-3.5" /> },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.f}
                  type="button"
                  onClick={() => handleExport(btn.f)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 text-[#0B2545] rounded-lg hover:border-[#0B2545] cursor-pointer"
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>
          }
        />
      )}

      {submittedCode && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-sm text-emerald-800">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>
            Registration saved with official code <strong className="font-mono">{submittedCode}</strong>.
            {mode === 'public-registration' ? ' Status: Pending Admin Approval.' : ''}
          </span>
        </div>
      )}

      {/* Registration Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
          <Users className="w-4 h-4 text-[#A68432]" />
          <span>
            {mode === 'public-registration'
              ? isOm
                ? 'Miseensa Boordii ykn Bulchiinsaa Ta’aa Galmaa’aa'
                : 'Register as School Board or Management Member'
              : isOm
                ? 'Miseensa Boordii / Bulchiinsaa Dabali'
                : 'Add Board / Management Member'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">
              {isOm ? 'Maqaa Guutuu *' : 'Full Name *'}
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">
              {isOm ? 'Maqaa Afaan Arabaa (filannoo)' : 'Arabic Name (optional)'}
            </label>
            <input
              type="text"
              dir="rtl"
              value={form.arabicName}
              onChange={(e) => setForm({ ...form, arabicName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-arabic"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">
              {isOm ? 'Gahee Dhaabbata Keessaa *' : 'Role in Organization *'}
            </label>
            <select
              value={form.roleTitle}
              onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {BOARD_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Branch / Scope</label>
            <select
              value={form.branchScope}
              onChange={(e) => setForm({ ...form, branchScope: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="All 6 Branches">All 6 Branches</option>
              {TENANT_BRANCHES.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Phone / WhatsApp</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Term Start</label>
            <input
              type="date"
              value={form.termStart}
              onChange={(e) => setForm({ ...form, termStart: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Term End</label>
            <input
              type="date"
              value={form.termEnd}
              onChange={(e) => setForm({ ...form, termEnd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-end">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#F2F5F9] border border-slate-300 rounded-lg font-semibold text-[#0B2545] hover:bg-slate-200 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{form.photoDataUrl ? 'Photo Attached' : 'Upload Photo'}</span>
            </button>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="font-semibold text-slate-600 block mb-1">Responsibilities / Bio</label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E5C97B]" />
            <span>
              {mode === 'public-registration'
                ? isOm ? 'Galmee Ergi' : 'Submit Registration'
                : isOm ? 'Miseensa Galmeessi' : 'Register Board Member'}
            </span>
          </button>
        </div>
      </form>

      {/* Admin Directory List */}
      {mode === 'admin' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[#0B2545]">
              Registered Members ({visible.length})
            </h4>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="all">All Roles</option>
              {BOARD_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  {m.photoDataUrl ? (
                    <img
                      src={m.photoDataUrl}
                      alt={m.fullName}
                      className="w-12 h-12 rounded-full object-cover border border-[#C8A44D] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#0B2545] text-[#E5C97B] font-bold text-sm flex items-center justify-center shrink-0">
                      {m.fullName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-mono text-slate-500">{m.memberCode}</p>
                    <h5 className="font-bold text-[#0B2545] truncate">{m.fullName}</h5>
                    <p className="text-xs font-semibold text-[#A68432]">{m.roleTitle}</p>
                  </div>
                </div>
                {m.bio && <p className="text-xs text-slate-600 line-clamp-2">{m.bio}</p>}
                <div className="text-[11px] text-slate-500 space-y-0.5 pt-2 border-t border-slate-100">
                  <p>{m.branchScope} · {m.status}</p>
                  <p className="truncate">{m.email} {m.phone ? `· ${m.phone}` : ''}</p>
                  <p className="font-mono">Term: {m.termStart} → {m.termEnd}</p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      persist(
                        members.map((x) =>
                          x.id === m.id
                            ? { ...x, status: x.status === 'Active' ? 'Pending' : 'Active' }
                            : x
                        )
                      )
                    }
                    className="text-xs font-semibold text-[#0B2545] underline cursor-pointer"
                  >
                    {m.status === 'Active' ? 'Set Pending' : 'Approve Active'}
                  </button>
                  <button
                    type="button"
                    onClick={() => persist(members.filter((x) => x.id !== m.id))}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    aria-label="Remove member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
