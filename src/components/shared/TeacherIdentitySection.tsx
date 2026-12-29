import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert, Lock } from 'lucide-react';
import { INTERNATIONAL_TIMEZONES, TenantBranch } from '../../data/multiTenantData';
import { AvatarUploader, AvatarUploadResult } from './AvatarUploader';

export interface TeacherRegistrationFormData {
  title: 'Ustaz' | 'Ustaazah' | 'Sheikh' | 'Dr.';
  fullName: string;
  email: string;
  phone: string;
  avatar_url: string;
  profile_photo_id: string;
  bioOm: string;
  bioEn: string;
  qualifications: string;
  primaryBranchId: string;
  additionalBranchIds: string[];
  specializations: string[];
  supportedLevels: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Visiting';
  weeklyCapacityHours: string;
  teachingTimezone: string;
  approvalStatus: 'Pending Approval' | 'Approved' | 'Suspended';
  forcePasswordReset: boolean;
  staffId: string;
  payoutCurrency: 'ETB' | 'USD' | 'SAR' | 'EUR';
  payoutNotes: string;
}

const SPECIALIZATIONS = ['Hifz', 'Tajwid', 'Tafsir', 'Fiqh', 'Hadith', 'Aqeedah', 'Arabic', 'Qira\'at'];

interface TeacherIdentitySectionProps {
  data: TeacherRegistrationFormData;
  branches: TenantBranch[];
  onChange: (next: TeacherRegistrationFormData) => void;
  showPayrollSection?: boolean;
  duplicateWarning?: string;
}

export const TeacherIdentitySection: React.FC<TeacherIdentitySectionProps> = ({
  data,
  branches,
  onChange,
  showPayrollSection = true,
  duplicateWarning,
}) => {
  const [payrollOpen, setPayrollOpen] = useState(false);

  const toggleSpec = (spec: string) => {
    const next = data.specializations.includes(spec)
      ? data.specializations.filter((s) => s !== spec)
      : [...data.specializations, spec];
    onChange({ ...data, specializations: next });
  };

  const toggleAdditionalBranch = (branchId: string) => {
    if (branchId === data.primaryBranchId) return;
    const next = data.additionalBranchIds.includes(branchId)
      ? data.additionalBranchIds.filter((id) => id !== branchId)
      : [...data.additionalBranchIds, branchId];
    onChange({ ...data, additionalBranchIds: next });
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
      {/* Core Identity */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-[#0B2545] border-b border-slate-200 pb-2">
          1. Core Identity &amp; Contact
        </h4>
        <AvatarUploader value={data.avatar_url} label="Teacher Profile Photo (Max 5 MB)" onChange={handleAvatar} />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Display Title</label>
            <select
              value={data.title}
              onChange={(e) =>
                onChange({ ...data, title: e.target.value as TeacherRegistrationFormData['title'] })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Ustaz">Ustaz</option>
              <option value="Ustaazah">Ustaazah</option>
              <option value="Sheikh">Sheikh</option>
              <option value="Dr.">Dr.</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={data.fullName}
              onChange={(e) => onChange({ ...data, fullName: e.target.value })}
              placeholder="e.g., Ibrahim Hassan"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={data.email}
              onChange={(e) => onChange({ ...data, email: e.target.value })}
              placeholder="teacher@markaza.edu.et"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
            <input
              type="tel"
              value={data.phone}
              onChange={(e) => onChange({ ...data, phone: e.target.value })}
              placeholder="+251 911 000 000"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bio (Afaan Oromoo)</label>
            <textarea
              rows={2}
              value={data.bioOm}
              onChange={(e) => onChange({ ...data, bioOm: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bio (English)</label>
            <textarea
              rows={2}
              value={data.bioEn}
              onChange={(e) => onChange({ ...data, bioEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Qualifications / Ijazah</label>
          <input
            type="text"
            value={data.qualifications}
            onChange={(e) => onChange({ ...data, qualifications: e.target.value })}
            placeholder="e.g., Ijazah in Hafs 'an 'Asim, B.A. Islamic Studies"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* Multi-Branch Assignment */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-[#0B2545] border-b border-slate-200 pb-2">
          2. Multi-Branch &amp; Teaching Assignment
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Branch *</label>
            <select
              value={data.primaryBranchId}
              onChange={(e) => onChange({ ...data, primaryBranchId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
            <select
              value={data.employmentType}
              onChange={(e) =>
                onChange({
                  ...data,
                  employmentType: e.target.value as TeacherRegistrationFormData['employmentType'],
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Visiting">Visiting</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Teaching Timezone</label>
            <select
              value={data.teachingTimezone}
              onChange={(e) => onChange({ ...data, teachingTimezone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {INTERNATIONAL_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Additional Assigned Branches (Cross-Campus / Online)
          </label>
          <div className="flex flex-wrap gap-2">
            {branches
              .filter((b) => b.id !== data.primaryBranchId)
              .map((b) => {
                const active = data.additionalBranchIds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleAdditionalBranch(b.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                      active
                        ? 'bg-[#0B2545] text-[#E5C97B] border-[#0B2545]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">Specializations</label>
          <div className="flex flex-wrap gap-2">
            {SPECIALIZATIONS.map((s) => {
              const active = data.specializations.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSpec(s)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    active
                      ? 'bg-[#C8A44D]/20 text-[#0B2545] border-[#C8A44D]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={data.supportedLevels}
            onChange={(e) => onChange({ ...data, supportedLevels: e.target.value })}
            placeholder="Supported Levels (e.g., Beginner, Intermediate, Ijazah)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="number"
            min={1}
            max={60}
            value={data.weeklyCapacityHours}
            onChange={(e) => onChange({ ...data, weeklyCapacityHours: e.target.value })}
            placeholder="Weekly Hours Capacity (e.g., 20)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* Approval, Access & Payroll */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-[#0B2545] border-b border-slate-200 pb-2">
          3. Approval &amp; Access Provisioning
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Approval Status</label>
            <select
              value={data.approvalStatus}
              onChange={(e) =>
                onChange({
                  ...data,
                  approvalStatus: e.target.value as TeacherRegistrationFormData['approvalStatus'],
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Pending Approval">Pending Approval</option>
              <option value="Approved">Approved</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B2545] mt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={data.forcePasswordReset}
              onChange={(e) => onChange({ ...data, forcePasswordReset: e.target.checked })}
              className="rounded border-slate-300"
            />
            Force password reset on first login
          </label>
        </div>

        {showPayrollSection && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setPayrollOpen((v) => !v)}
              className="w-full px-4 py-2.5 bg-[#F2F5F9] flex items-center justify-between text-xs font-semibold text-[#0B2545]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#A68432]" />
                Payroll &amp; Compliance Metadata (RBAC-Restricted)
              </span>
              {payrollOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {payrollOpen && (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white">
                <input
                  type="text"
                  value={data.staffId}
                  onChange={(e) => onChange({ ...data, staffId: e.target.value })}
                  placeholder="Staff ID (e.g., MQ-TCH-014)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={data.payoutCurrency}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      payoutCurrency: e.target.value as TeacherRegistrationFormData['payoutCurrency'],
                    })
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ETB">ETB — Ethiopian Birr</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="SAR">SAR — Saudi Riyal</option>
                  <option value="EUR">EUR — Euro</option>
                </select>
                <textarea
                  rows={2}
                  value={data.payoutNotes}
                  onChange={(e) => onChange({ ...data, payoutNotes: e.target.value })}
                  placeholder="Bank / payout notes or certification reference"
                  className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
