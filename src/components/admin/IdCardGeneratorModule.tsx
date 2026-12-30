import React, { useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  Download,
  FileImage,
  FileText,
  RotateCw,
  Upload,
} from 'lucide-react';
import { AdmissionApplication, Language, TeacherItem, UserProfile } from '../../types';
import { TENANT_BRANCHES } from '../../data/multiTenantData';
import {
  BoardMemberRecord,
  INITIAL_BOARD_MEMBERS,
  loadStore,
  RegisteredPerson,
  STORE_KEYS,
} from '../../data/orgStore';
import {
  downloadIdCardPdf,
  downloadIdCardPng,
  IdCardData,
  IdCardKind,
  renderIdCardCanvas,
} from '../../lib/idCardExport';
import { SectionHeader } from './AdminShared';

interface IdCardGeneratorModuleProps {
  lang?: Language;
  brandName: string;
  address?: string;
  centerPhone?: string;
  students?: UserProfile[];
  admissions?: AdmissionApplication[];
  teachers?: TeacherItem[];
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const IdCardGeneratorModule: React.FC<IdCardGeneratorModuleProps> = ({
  lang = 'om',
  brandName,
  address,
  centerPhone,
  students = [],
  admissions = [],
  teachers = [],
  onNotify,
}) => {
  const isOm = lang === 'om';
  const [kind, setKind] = useState<IdCardKind>('student');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [busy, setBusy] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const registered = loadStore<RegisteredPerson[]>(STORE_KEYS.registered, []);
  const boardMembers = loadStore<BoardMemberRecord[]>(STORE_KEYS.board, INITIAL_BOARD_MEMBERS);

  const [card, setCard] = useState<IdCardData>({
    kind: 'student',
    fullName: 'Abdurahman Kemal',
    arabicName: 'عبد الرحمن كمال',
    idCode: 'MQS-2026-101',
    roleOrProgram: 'HIFZII QURAANAA',
    branchName: TENANT_BRANCHES[0].name,
    phone: '+251 91 123 4567',
    email: 'student@alfurqan.edu.et',
    guardianOrDept: 'Kemal Ibrahim (+251 91 000 1122)',
    issueDate: new Date().toISOString().slice(0, 10),
    expiryDate: `${new Date().getFullYear() + 1}-12-31`,
    photoDataUrl: '',
    brandName: brandName || "Al-Furqan / Markaza Qur'aanaa",
    address: address || 'Chiro, Ethiopia',
    centerPhone: centerPhone || '+251 91 000 0000',
  });

  // Render live canvas preview whenever card or side changes
  useEffect(() => {
    let active = true;
    renderIdCardCanvas({ ...card, kind }, side).then((rendered) => {
      if (!active || !previewCanvasRef.current) return;
      const ctx = previewCanvasRef.current.getContext('2d');
      if (!ctx) return;
      previewCanvasRef.current.width = rendered.width;
      previewCanvasRef.current.height = rendered.height;
      ctx.clearRect(0, 0, rendered.width, rendered.height);
      ctx.drawImage(rendered, 0, 0);
    });
    return () => {
      active = false;
    };
  }, [card, kind, side]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify('Photo must be smaller than 5MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCard((prev) => ({ ...prev, photoDataUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const applyPreset = (id: string) => {
    if (!id) return;
    if (kind === 'student') {
      const reg = registered.find((r) => r.kind === 'student' && r.id === id);
      if (reg) {
        setCard((c) => ({
          ...c,
          fullName: reg.fullName,
          arabicName: reg.arabicName || '',
          idCode: reg.code,
          roleOrProgram: reg.roleOrProgram,
          branchName: reg.branchName,
          phone: reg.phone,
          email: reg.email,
          guardianOrDept: reg.guardianOrDept || reg.phone,
          photoDataUrl: reg.photoDataUrl || '',
        }));
        return;
      }
      const adm = admissions.find((a) => a.id === id);
      if (adm) {
        setCard((c) => ({
          ...c,
          fullName: adm.fullName,
          arabicName: '',
          idCode: `MQS-${adm.applicationNumber.replace(/^MQ-/, '')}`,
          roleOrProgram: adm.programTitle,
          branchName: TENANT_BRANCHES[0].name,
          phone: adm.phone,
          email: '',
          guardianOrDept: `${adm.parentName} (${adm.parentPhone})`,
        }));
        return;
      }
      const st = students.find((u) => u.uid === id);
      if (st) {
        setCard((c) => ({
          ...c,
          fullName: st.displayName,
          idCode: `MQS-${st.uid.slice(0, 8).toUpperCase()}`,
          roleOrProgram: st.courseInterest || 'Quran Studies',
          email: st.email,
          phone: st.phone || '',
        }));
      }
    } else if (kind === 'teacher') {
      const reg = registered.find((r) => r.kind === 'teacher' && r.id === id);
      if (reg) {
        setCard((c) => ({
          ...c,
          fullName: reg.fullName,
          arabicName: reg.arabicName || '',
          idCode: reg.code,
          roleOrProgram: reg.roleOrProgram,
          branchName: reg.branchName,
          phone: reg.phone,
          email: reg.email,
          photoDataUrl: reg.photoDataUrl || '',
        }));
        return;
      }
      const t = teachers.find((x) => x.id === id);
      if (t) {
        setCard((c) => ({
          ...c,
          fullName: t.fullName,
          idCode: `MQT-${t.id.slice(0, 8).toUpperCase()}`,
          roleOrProgram: t.roleEn || t.subjects || 'Quran Instructor',
          email: '',
          phone: '',
        }));
      }
    } else {
      const b = boardMembers.find((x) => x.id === id);
      if (b) {
        setCard((c) => ({
          ...c,
          fullName: b.fullName,
          arabicName: b.arabicName || '',
          idCode: b.memberCode,
          roleOrProgram: b.roleTitle,
          branchName: b.branchScope,
          phone: b.phone,
          email: b.email,
          photoDataUrl: b.photoDataUrl || '',
        }));
      }
    }
  };

  const handleDownloadPng = async (targetSide: 'front' | 'back') => {
    setBusy(true);
    try {
      await downloadIdCardPng({ ...card, kind }, targetSide);
      onNotify(`ID Card PNG (${targetSide}) downloaded.`, 'success');
    } catch {
      onNotify('Could not export PNG.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    setBusy(true);
    try {
      await downloadIdCardPdf({ ...card, kind }, true);
      onNotify('ID Card PDF (Front & Back) downloaded.', 'success');
    } catch {
      onNotify('Could not export PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isOm ? 'Kaardii ID Barataa, Barsiisaa & Boordii' : 'Student, Teacher & Board ID Card Generator'}
        subtitle={
          isOm
            ? 'Kaardii ID CR80 suuraa, koodii mirkaneessaa fi PDF / PNG buufamuun qopheessi.'
            : 'Generate official CR80 identification cards with photo, verification code, and instant PDF or PNG download.'
        }
      />

      {/* Kind Switcher */}
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
        {(
          [
            { id: 'student', label: isOm ? 'ID Barataa' : 'Student ID' },
            { id: 'teacher', label: isOm ? 'ID Barsiisaa' : 'Teacher ID' },
            { id: 'board', label: isOm ? 'ID Boordii' : 'Board & Management ID' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setKind(t.id);
              setCard((c) => ({
                ...c,
                kind: t.id,
                idCode:
                  t.id === 'teacher'
                    ? 'MQT-2026-001'
                    : t.id === 'board'
                      ? 'MQB-2026-001'
                      : 'MQS-2026-101',
                roleOrProgram:
                  t.id === 'teacher'
                    ? 'Hifz & Tajweed Faculty'
                    : t.id === 'board'
                      ? 'Board Chairperson'
                      : 'HIFZII QURAANAA',
              }));
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
              kind === t.id ? 'bg-[#0B2545] text-[#E5C97B]' : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0B2545] block">
              Load from Directory
            </label>
            <select
              defaultValue=""
              onChange={(e) => applyPreset(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">— Select existing {kind} record —</option>
              {kind === 'student' && (
                <>
                  {registered
                    .filter((r) => r.kind === 'student')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.fullName} ({r.code})
                      </option>
                    ))}
                  {admissions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName} — {a.applicationNumber}
                    </option>
                  ))}
                  {students.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.displayName} ({s.email})
                    </option>
                  ))}
                </>
              )}
              {kind === 'teacher' && (
                <>
                  {registered
                    .filter((r) => r.kind === 'teacher')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.fullName} ({r.code})
                      </option>
                    ))}
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} — {t.roleEn}
                    </option>
                  ))}
                </>
              )}
              {kind === 'board' &&
                boardMembers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.fullName} — {b.roleTitle}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-600 block mb-1">Full Name</label>
              <input
                type="text"
                value={card.fullName}
                onChange={(e) => setCard({ ...card, fullName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Arabic Name (opt)</label>
              <input
                type="text"
                dir="rtl"
                value={card.arabicName || ''}
                onChange={(e) => setCard({ ...card, arabicName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-arabic"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">ID Code</label>
              <input
                type="text"
                value={card.idCode}
                onChange={(e) => setCard({ ...card, idCode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-600 block mb-1">
                {kind === 'student' ? 'Program / Course' : kind === 'teacher' ? 'Department / Subjects' : 'Organization Role'}
              </label>
              <input
                type="text"
                value={card.roleOrProgram}
                onChange={(e) => setCard({ ...card, roleOrProgram: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-600 block mb-1">Branch / Scope</label>
              <select
                value={card.branchName}
                onChange={(e) => setCard({ ...card, branchName: e.target.value })}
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
              <label className="font-semibold text-slate-600 block mb-1">Phone</label>
              <input
                type="text"
                value={card.phone || ''}
                onChange={(e) => setCard({ ...card, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Email</label>
              <input
                type="email"
                value={card.email || ''}
                onChange={(e) => setCard({ ...card, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Issue Date</label>
              <input
                type="date"
                value={card.issueDate}
                onChange={(e) => setCard({ ...card, issueDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Expiry Date</label>
              <input
                type="date"
                value={card.expiryDate}
                onChange={(e) => setCard({ ...card, expiryDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F2F5F9] border border-slate-300 rounded-lg text-[#0B2545] hover:bg-slate-200 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{card.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}</span>
            </button>
            {card.photoDataUrl && (
              <button
                type="button"
                onClick={() => setCard({ ...card, photoDataUrl: '' })}
                className="text-xs text-rose-600 underline cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        {/* Live Preview & Export */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
              <CreditCard className="w-4 h-4 text-[#A68432]" />
              <span>Live CR80 Card Preview ({side === 'front' ? 'Front' : 'Back'})</span>
            </div>
            <button
              type="button"
              onClick={() => setSide((s) => (s === 'front' ? 'back' : 'front'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Flip to {side === 'front' ? 'Back' : 'Front'}
            </button>
          </div>

          <div className="bg-[#F2F5F9] rounded-xl p-4 flex items-center justify-center border border-slate-200">
            <canvas
              ref={previewCanvasRef}
              className="w-full max-w-[600px] h-auto rounded-xl shadow-lg"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] disabled:opacity-50 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#E5C97B]" />
              <span>{isOm ? 'PDF Buufadhu (Fuuldura & Duuba)' : 'Download PDF (Front & Back)'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDownloadPng('front')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#d8b762] disabled:opacity-50 cursor-pointer"
            >
              <FileImage className="w-4 h-4" />
              <span>{isOm ? 'PNG Buufadhu (Fuuldura)' : 'Download PNG (Front)'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDownloadPng('back')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-[#0B2545] text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isOm ? 'PNG Buufadhu (Duuba)' : 'Download PNG (Back)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
