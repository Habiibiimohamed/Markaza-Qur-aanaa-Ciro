import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { DIAL_CODES, TenantBranch } from '../../data/multiTenantData';
import { AvatarUploader, AvatarUploadResult } from './AvatarUploader';

export interface StudentRegistrationFormData {
  fullName: string;
  arabicName: string;
  dob: string;
  age: string;
  dialCode: string;
  phone: string;
  email: string;
  avatar_url: string;
  profile_photo_id: string;
  branchId: string;
  programs: string[];
  levelTrack: string;
  learningMode: 'In-Person' | 'Live Online' | 'Hybrid' | 'Flexible Timing';
  initialStatus: 'Pending Review' | 'Active' | 'Waitlisted';
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  guardianEmail: string;
  linkParentPortal: boolean;
  emergencyContact: string;
  medicalNotes: string;
  consentTerms: boolean;
  consentMedia: boolean;
  consentAlerts: boolean;
}

const PROGRAM_TAGS = ['Hifz', 'Quran', 'Tafsir', 'Tajwid', 'Group Classes', 'Arabic', 'Hadith', 'Fiqh'];

interface StudentIdentitySectionProps {
  data: StudentRegistrationFormData;
  branches: TenantBranch[];
  onChange: (next: StudentRegistrationFormData) => void;
  duplicateWarning?: string;
}

export const StudentIdentitySection: React.FC<StudentIdentitySectionProps> = ({
  data,
  branches,
  onChange,
  duplicateWarning,
}) => {
  const [showEmergency, setShowEmergency] = useState(false);

  const toggleProgram = (tag: string) => {
    const next = data.programs.includes(tag)
      ? data.programs.filter((p) => p !== tag)
      : [...data.programs, tag];
    onChange({ ...data, programs: next });
  };

  const handleDobChange = (dob: string) => {
    let computedAge = data.age;
    if (dob) {
      const birth = new Date(dob);
      if (!Number.isNaN(birth.getTime())) {
        const diffMs = Date.now() - birth.getTime();
        const ageYears = Math.max(0, Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000)));
        computedAge = String(ageYears);
      }
    }
    onChange({ ...data, dob, age: computedAge });
  };

  const handleAvatar = (res: AvatarUploadResult | null) => {
    onChange({
      ...data,
      avatar_url: res?.avatar_url || '',
      profile_photo_id: res?.profile_photo_id || '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Core Identity & Contact */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-[#0B2545] border-b border-slate-200 pb-2">
          1. Core Identity &amp; Contact
        </h4>
        <AvatarUploader value={data.avatar_url} label="Student Profile Photo (Optional)" onChange={handleAvatar} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={data.fullName}
              onChange={(e) => onChange({ ...data, fullName: e.target.value })}
              placeholder="e.g., Abdullah Mohammed"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Arabic / Certificate Name (Optional, RTL)
            </label>
            <input
              type="text"
              dir="rtl"
              value={data.arabicName}
              onChange={(e) => onChange({ ...data, arabicName: e.target.value })}
              placeholder="عبد الله محمد"
              className="w-full px-3 py-2 text-sm font-arabic border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
            <input
              type="date"
              value={data.dob}
              onChange={(e) => handleDobChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Age (auto-synced with DOB)</label>
            <input
              type="number"
              min={3}
              max={100}
              value={data.age}
              onChange={(e) => onChange({ ...data, age: e.target.value })}
              placeholder="e.g., 12"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Phone *</label>
            <div className="flex gap-2">
              <select
                value={data.dialCode}
                onChange={(e) => onChange({ ...data, dialCode: e.target.value })}
                className="w-28 px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {DIAL_CODES.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                value={data.phone}
                onChange={(e) => onChange({ ...data, phone: e.target.value })}
                placeholder="911 000 000"
                className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              value={data.email}
              onChange={(e) => onChange({ ...data, email: e.target.value })}
              placeholder="student@example.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        {duplicateWarning && (
          <div className="flex items-center gap-2 p-2.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{duplicateWarning}</span>
          </div>
        )}
      </div>

      {/* Academic & Branch Placement */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-[#0B2545] border-b border-slate-200 pb-2">
          2. Academic &amp; Branch Placement
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Branch *</label>
            <select
              value={data.branchId}
              onChange={(e) => onChange({ ...data, branchId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.timezone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Learning Mode</label>
            <select
              value={data.learningMode}
              onChange={(e) =>
                onChange({
                  ...data,
                  learningMode: e.target.value as StudentRegistrationFormData['learningMode'],
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="In-Person">In-Person</option>
              <option value="Live Online">Live Online</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Flexible Timing">Flexible Timing</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Level / Track</label>
            <input
              type="text"
              value={data.levelTrack}
              onChange={(e) => onChange({ ...data, levelTrack: e.target.value })}
              placeholder="e.g., Qa'idah / Juz Amma / Full Hifz"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Enrollment Status</label>
            <select
              value={data.initialStatus}
              onChange={(e) =>
                onChange({
                  ...data,
                  initialStatus: e.target.value as StudentRegistrationFormData['initialStatus'],
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Pending Review">Pending Review</option>
              <option value="Active">Active</option>
              <option value="Waitlisted">Waitlisted</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Program / Course Interest (select all that apply)
          </label>
          <div className="flex flex-wrap gap-2">
            {PROGRAM_TAGS.map((tag) => {
              const selected = data.programs.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleProgram(tag)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    selected
                      ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#0B2545]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Guardian & Consent */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-[#0B2545] border-b border-slate-200 pb-2">
          3. Guardian &amp; Consent
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={data.guardianName}
            onChange={(e) => onChange({ ...data, guardianName: e.target.value })}
            placeholder="Guardian / Parent Full Name"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            value={data.guardianRelation}
            onChange={(e) => onChange({ ...data, guardianRelation: e.target.value })}
            placeholder="Relationship (Father, Mother, Uncle...)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="tel"
            value={data.guardianPhone}
            onChange={(e) => onChange({ ...data, guardianPhone: e.target.value })}
            placeholder="Guardian Phone"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="email"
            value={data.guardianEmail}
            onChange={(e) => onChange({ ...data, guardianEmail: e.target.value })}
            placeholder="Guardian Email"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B2545] cursor-pointer">
          <input
            type="checkbox"
            checked={data.linkParentPortal}
            onChange={(e) => onChange({ ...data, linkParentPortal: e.target.checked })}
            className="rounded border-slate-300"
          />
          Send Parent Portal link invite for attendance &amp; Hifz alerts
        </label>

        {/* Collapsible Emergency / Medical Notes */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowEmergency((v) => !v)}
            className="w-full px-4 py-2.5 bg-[#F2F5F9] flex items-center justify-between text-xs font-semibold text-[#0B2545]"
          >
            <span>Emergency Contact &amp; Medical / Dietary Notes (Campus Students)</span>
            {showEmergency ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showEmergency && (
            <div className="p-4 space-y-3 bg-white">
              <input
                type="text"
                value={data.emergencyContact}
                onChange={(e) => onChange({ ...data, emergencyContact: e.target.value })}
                placeholder="Emergency contact name & phone"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                value={data.medicalNotes}
                onChange={(e) => onChange({ ...data, medicalNotes: e.target.value })}
                placeholder="Allergies, dietary restrictions, or medical notes (optional)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}
        </div>

        <div className="space-y-2 text-xs text-slate-700">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.consentTerms}
              onChange={(e) => onChange({ ...data, consentTerms: e.target.checked })}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>I agree to the Center Terms, Privacy Policy &amp; Code of Conduct. *</span>
          </label>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.consentMedia}
              onChange={(e) => onChange({ ...data, consentMedia: e.target.checked })}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>Media / graduation gallery permission (optional).</span>
          </label>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.consentAlerts}
              onChange={(e) => onChange({ ...data, consentAlerts: e.target.checked })}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>Opt in to SMS, Email, and Hifz progress notifications.</span>
          </label>
        </div>
      </div>
    </div>
  );
};
