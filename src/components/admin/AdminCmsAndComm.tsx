import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  LayoutTemplate,
  Loader2,
  Mail,
  Megaphone,
  Plus,
  Save,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import {
  AdmissionApplication,
  AdmissionStatus,
  AnnouncementItem,
  ContactMessage,
  HomepageCmsConfig,
  SiteSettings,
} from '../../types';
import {
  deleteAnnouncement,
  saveAnnouncement,
  saveHomepageCmsConfig,
} from '../../lib/adminConsoleService';
import {
  adminDeleteAdmission,
  adminMarkMessageReviewed,
  adminReviewAdmission,
  adminUpdateSiteSettings,
} from '../../lib/portalService';
import { downloadStudentIdCardPdf } from '../../lib/studentIdPdf';
import { exportAdmissionsToGoogleSheet, ExportSheetResult } from '../../lib/googleSheetsExport';
import { createGoogleCalendarEvent } from '../../lib/googleCalendarAndDrive';
import { INTERNATIONAL_TIMEZONES } from '../../data/multiTenantData';
import { connectGoogleWorkspace, getWorkspaceAccessToken } from '../../lib/firebase';
import { sanitizeExternalUrl } from '../../lib/crypto';
import {
  ConfirmModal,
  EmptyState,
  KpiCard,
  ModalDialog,
  SearchInput,
  SectionHeader,
  SlideOverDrawer,
  StatusBadge,
} from './AdminShared';

// =========================
// 1. HOMEPAGE CMS MODULE
// =========================
interface HomepageCmsModuleProps {
  settings: SiteSettings;
  homepageCms: HomepageCmsConfig;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
  onPreviewPortal: () => void;
}

type CmsSubSection =
  | 'hero'
  | 'about'
  | 'vision'
  | 'values'
  | 'admissions'
  | 'contact'
  | 'stats';

export const HomepageCmsModule: React.FC<HomepageCmsModuleProps> = ({
  settings,
  homepageCms,
  onRefresh,
  onNotify,
  onPreviewPortal,
}) => {
  const [section, setSection] = useState<CmsSubSection>('hero');
  const [siteDraft, setSiteDraft] = useState<SiteSettings>(settings);
  const [cmsDraft, setCmsDraft] = useState<HomepageCmsConfig>(homepageCms);
  const [saving, setSaving] = useState(false);

  const subTabs: { id: CmsSubSection; label: string }[] = [
    { id: 'hero', label: 'Hero Banner' },
    { id: 'about', label: 'About & History' },
    { id: 'vision', label: 'Vision & Mission' },
    { id: 'values', label: 'Core Values' },
    { id: 'admissions', label: 'Admissions CTA' },
    { id: 'contact', label: 'Contact & Social' },
    { id: 'stats', label: 'Verified Stats' },
  ];

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        adminUpdateSiteSettings(siteDraft),
        saveHomepageCmsConfig(cmsDraft),
      ]);
      onNotify('Homepage CMS changes saved to Firestore.', 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save CMS changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Homepage CMS"
        subtitle="Manage bilingual Afaan Oromoo & English content across the 7 public homepage sections."
        actions={
          <>
            <button
              type="button"
              onClick={onPreviewPortal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Eye className="w-4 h-4" />
              Preview Portal
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-[#E5C97B]" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <nav className="bg-white border border-slate-200 rounded-xl p-2 space-y-1 self-start">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`w-full text-left px-3.5 py-2.5 text-sm rounded-lg font-medium transition-colors ${
                section === t.id
                  ? 'bg-[#0B2545] text-white'
                  : 'text-slate-700 hover:bg-[#F2F5F9]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          {section === 'hero' && (
            <>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <LayoutTemplate className="w-5 h-5 text-[#C8A44D]" />
                <h3 className="text-base font-bold text-[#0B2545]">Hero Banner &amp; Quranic Quote</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Title (Afaan Oromoo)</label>
                  <input
                    type="text"
                    value={siteDraft.heroTitleOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroTitleOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Title (English)</label>
                  <input
                    type="text"
                    value={siteDraft.heroTitleEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroTitleEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subtitle (Afaan Oromoo)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.heroSubtitleOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroSubtitleOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subtitle (English)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.heroSubtitleEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroSubtitleEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Arabic Verse Quote (RTL)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={cmsDraft.heroQuoteArabic}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroQuoteArabic: e.target.value })}
                    className="w-full px-3 py-2 text-base font-arabic border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quote Reference</label>
                  <input
                    type="text"
                    value={cmsDraft.heroQuoteRef}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroQuoteRef: e.target.value })}
                    placeholder="Surah Al-'Alaq 96:1"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Background URL (Optional)</label>
                  <input
                    type="url"
                    value={cmsDraft.heroBackgroundUrl}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroBackgroundUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'about' && (
            <>
              <h3 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
                About &amp; Established Dates
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Established (Ethiopian)</label>
                  <input
                    type="text"
                    value={cmsDraft.establishedEthiopian}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, establishedEthiopian: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Established (Gregorian)</label>
                  <input
                    type="text"
                    value={cmsDraft.establishedGregorian}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, establishedGregorian: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Established (Hijri)</label>
                  <input
                    type="text"
                    value={cmsDraft.establishedHijri}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, establishedHijri: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">History (Afaan Oromoo)</label>
                  <textarea
                    rows={5}
                    value={siteDraft.historyOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, historyOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">History (English)</label>
                  <textarea
                    rows={5}
                    value={siteDraft.historyEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, historyEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'vision' && (
            <>
              <h3 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
                Vision, Mission &amp; Director Message
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vision (Afaan Oromoo)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.visionOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, visionOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vision (English)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.visionEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, visionEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mission (Afaan Oromoo)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.missionOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, missionOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mission (English)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.missionEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, missionEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Director Message (Afaan Oromoo)</label>
                  <textarea
                    rows={4}
                    value={siteDraft.directorMessageOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, directorMessageOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Director Message (English)</label>
                  <textarea
                    rows={4}
                    value={siteDraft.directorMessageEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, directorMessageEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'values' && (
            <>
              <h3 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
                Core Institutional Values
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Values List (one per line)
                </label>
                <textarea
                  rows={5}
                  value={cmsDraft.valuesList.join('\n')}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      valuesList: e.target.value.split('\n').filter((line) => line.trim() !== ''),
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-3">
                {cmsDraft.valueFeatures.map((feat, idx) => (
                  <div key={idx} className="p-3 bg-[#F2F5F9] rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={feat.titleOm}
                      onChange={(e) => {
                        const next = [...cmsDraft.valueFeatures];
                        next[idx] = { ...feat, titleOm: e.target.value };
                        setCmsDraft({ ...cmsDraft, valueFeatures: next });
                      }}
                      placeholder="Title (Afaan Oromoo)"
                      className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      value={feat.titleEn}
                      onChange={(e) => {
                        const next = [...cmsDraft.valueFeatures];
                        next[idx] = { ...feat, titleEn: e.target.value };
                        setCmsDraft({ ...cmsDraft, valueFeatures: next });
                      }}
                      placeholder="Title (English)"
                      className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      value={feat.descOm}
                      onChange={(e) => {
                        const next = [...cmsDraft.valueFeatures];
                        next[idx] = { ...feat, descOm: e.target.value };
                        setCmsDraft({ ...cmsDraft, valueFeatures: next });
                      }}
                      placeholder="Description (Afaan Oromoo)"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      value={feat.descEn}
                      onChange={(e) => {
                        const next = [...cmsDraft.valueFeatures];
                        next[idx] = { ...feat, descEn: e.target.value };
                        setCmsDraft({ ...cmsDraft, valueFeatures: next });
                      }}
                      placeholder="Description (English)"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {section === 'admissions' && (
            <>
              <h3 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
                Admission Notice &amp; Steps
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Notice (OM)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.enrollmentNoticeOm}
                    onChange={(e) => setSiteDraft({ ...siteDraft, enrollmentNoticeOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Notice (EN)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.enrollmentNoticeEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, enrollmentNoticeEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Steps (OM)</label>
                  <textarea
                    rows={5}
                    value={cmsDraft.admissionStepsOm}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, admissionStepsOm: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Steps (EN)</label>
                  <textarea
                    rows={5}
                    value={cmsDraft.admissionStepsEn}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, admissionStepsEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'contact' && (
            <>
              <h3 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
                Contact Information &amp; Social Links
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={siteDraft.address}
                    onChange={(e) => setSiteDraft({ ...siteDraft, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Office Hours</label>
                  <input
                    type="text"
                    value={siteDraft.officeHours}
                    onChange={(e) => setSiteDraft({ ...siteDraft, officeHours: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={siteDraft.phone}
                    onChange={(e) => setSiteDraft({ ...siteDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={siteDraft.whatsapp}
                    onChange={(e) => setSiteDraft({ ...siteDraft, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={siteDraft.email}
                    onChange={(e) => setSiteDraft({ ...siteDraft, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telegram URL</label>
                  <input
                    type="url"
                    value={siteDraft.telegramUrl}
                    onChange={(e) => setSiteDraft({ ...siteDraft, telegramUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook URL</label>
                  <input
                    type="url"
                    value={siteDraft.facebookUrl}
                    onChange={(e) => setSiteDraft({ ...siteDraft, facebookUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube URL</label>
                  <input
                    type="url"
                    value={siteDraft.youtubeUrl}
                    onChange={(e) => setSiteDraft({ ...siteDraft, youtubeUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">TikTok URL</label>
                  <input
                    type="url"
                    value={cmsDraft.tiktokUrl}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, tiktokUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Play Store URL</label>
                  <input
                    type="url"
                    value={cmsDraft.playStoreUrl}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, playStoreUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'stats' && (
            <>
              <h3 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
                Verified Institutional Statistics
              </h3>
              <p className="text-xs text-slate-500">
                Only display public counters once numbers are verified by center administration.
              </p>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545]">
                <input
                  type="checkbox"
                  checked={siteDraft.statsVerified}
                  onChange={(e) => setSiteDraft({ ...siteDraft, statsVerified: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Publish verified counters on the homepage
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Students</label>
                  <input
                    type="number"
                    min={0}
                    value={siteDraft.studentsCount}
                    onChange={(e) => setSiteDraft({ ...siteDraft, studentsCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teachers</label>
                  <input
                    type="number"
                    min={0}
                    value={siteDraft.teachersCount}
                    onChange={(e) => setSiteDraft({ ...siteDraft, teachersCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Graduates</label>
                  <input
                    type="number"
                    min={0}
                    value={siteDraft.graduatesCount}
                    onChange={(e) => setSiteDraft({ ...siteDraft, graduatesCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Programs</label>
                  <input
                    type="number"
                    min={0}
                    value={siteDraft.programsCount}
                    onChange={(e) => setSiteDraft({ ...siteDraft, programsCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// =========================
// 2. ANNOUNCEMENTS MODULE
// =========================
interface AnnouncementsModuleProps {
  announcements: AnnouncementItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const AnnouncementsModule: React.FC<AnnouncementsModuleProps> = ({
  announcements,
  onRefresh,
  onNotify,
}) => {
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      await saveAnnouncement({
        ...editing,
        publishedDate: editing.publishedDate || new Date().toISOString().slice(0, 10),
      });
      onNotify(editing.id ? 'Announcement updated.' : 'Announcement published.', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save announcement.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await deleteAnnouncement(deleting.id);
      onNotify('Announcement deleted.', 'success');
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete announcement.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Announcements"
        subtitle="Publish center notices and community updates."
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                id: '',
                title: '',
                description: '',
                author: 'Administration',
                photoUrl: '',
                published: true,
                publishedDate: new Date().toISOString().slice(0, 10),
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33]"
          >
            <Plus className="w-4 h-4 text-[#E5C97B]" />
            New Announcement
          </button>
        }
      />

      {announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="w-6 h-6" />}
          title="No announcements yet"
          description="Share important exam dates, holidays, or admission updates."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {announcements.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              {a.photoUrl && sanitizeExternalUrl(a.photoUrl) !== '#' && (
                <img src={a.photoUrl} alt={a.title} className="w-full h-36 object-cover bg-slate-100" />
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <StatusBadge
                      label={a.published ? 'Published' : 'Draft'}
                      tone={a.published ? 'emerald' : 'amber'}
                      dot
                    />
                    <span className="text-xs text-slate-400">{a.publishedDate}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B2545]">{a.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-3">{a.description}</p>
                  <p className="text-[11px] text-slate-400 mt-2">By {a.author || 'Administration'}</p>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...a })}
                    className="px-3 py-1 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(a)}
                    className="px-3 py-1 text-xs font-semibold text-rose-700 bg-rose-50 rounded-md"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Announcement' : 'New Announcement'}
        maxWidth="max-w-lg"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
              <textarea
                rows={4}
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Author</label>
                <input
                  type="text"
                  value={editing.author}
                  onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={editing.publishedDate}
                  onChange={(e) => setEditing({ ...editing, publishedDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Photo URL (Optional)</label>
              <input
                type="url"
                value={editing.photoUrl}
                onChange={(e) => setEditing({ ...editing, photoUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                className="rounded border-slate-300"
              />
              Publish immediately
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Announcement?"
        description={`Remove "${deleting?.title}"?`}
        confirmLabel="Delete"
        destructive
        busy={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

// =========================
// 3. MESSAGES MODULE
// =========================
interface MessagesModuleProps {
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const MessagesModule: React.FC<MessagesModuleProps> = ({
  messages,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const unreadCount = messages.filter((m) => m.status === 'new').length;
  const readCount = messages.length - unreadCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.contactInfo.toLowerCase().includes(q) ||
        m.topic.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
    );
  }, [messages, search]);

  const toggleStatus = async (m: ContactMessage) => {
    const nextStatus = m.status === 'new' ? 'reviewed' : 'new';
    setBusyId(m.id);
    try {
      await adminMarkMessageReviewed(m.id, nextStatus);
      onNotify(`Marked message as ${nextStatus}.`, 'success');
      if (selected?.id === m.id) setSelected({ ...m, status: nextStatus });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Messages"
        subtitle="Review inquiries submitted through the public Contact page."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Total Messages" value={messages.length} icon={<Mail className="w-5 h-5" />} accent="navy" />
        <KpiCard label="Unread" value={unreadCount} icon={<Mail className="w-5 h-5" />} accent="amber" />
        <KpiCard label="Reviewed" value={readCount} icon={<CheckCircle2 className="w-5 h-5" />} accent="emerald" />
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search messages by name, contact, topic, or body..."
        className="max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Mail className="w-6 h-6" />}
          title="No messages found"
          description="Public contact inquiries will appear here in real time."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Topic</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    className={`hover:bg-[#F2F5F9]/80 ${m.status === 'new' ? 'bg-amber-50/30' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B2545]">{m.fullName}</p>
                      <p className="text-xs text-slate-500">{m.contactInfo}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{m.topic}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{m.submittedDateLabel}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={m.status === 'new' ? 'Unread' : 'Read'}
                        tone={m.status === 'new' ? 'amber' : 'emerald'}
                        dot
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelected(m)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md mr-1.5"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => toggleStatus(m)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#0B2545] border border-slate-300 rounded-md"
                      >
                        {m.status === 'new' ? 'Mark Read' : 'Mark Unread'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SlideOverDrawer
        open={Boolean(selected)}
        title={selected?.topic || 'Message'}
        subtitle={selected ? `${selected.fullName} · ${selected.submittedDateLabel}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4">
            <div className="p-4 bg-[#F2F5F9] rounded-xl text-sm space-y-1">
              <p>
                <strong className="text-[#0B2545]">From:</strong> {selected.fullName}
              </p>
              <p>
                <strong className="text-[#0B2545]">Contact:</strong> {selected.contactInfo}
              </p>
              <p>
                <strong className="text-[#0B2545]">Status:</strong>{' '}
                {selected.status === 'new' ? 'Unread' : 'Reviewed'}
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl text-sm text-slate-700 whitespace-pre-wrap">
              {selected.message}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleStatus(selected)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg"
              >
                {selected.status === 'new' ? 'Mark as Reviewed' : 'Mark as Unread'}
              </button>
              {selected.contactInfo.includes('@') && (
                <a
                  href={`mailto:${encodeURIComponent(selected.contactInfo)}?subject=${encodeURIComponent(
                    `Re: ${selected.topic}`
                  )}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B2545] border border-[#0B2545] rounded-lg hover:bg-[#F2F5F9]"
                >
                  <Mail className="w-4 h-4" />
                  Reply via Email
                </a>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
};

// =========================
// 4. ADMISSIONS MODULE
// =========================
interface AdmissionsModuleProps {
  admissions: AdmissionApplication[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const AdmissionsModule: React.FC<AdmissionsModuleProps> = ({
  admissions,
  settings,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdmissionStatus>('all');
  const [selected, setSelected] = useState<AdmissionApplication | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<AdmissionApplication | null>(null);

  // Google Sheets Export State
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportStatusFilter, setExportStatusFilter] = useState<'all' | AdmissionStatus>('all');
  const [exportTitle, setExportTitle] = useState(
    `Markaza Admissions ${new Date().toISOString().slice(0, 10)}`
  );
  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<ExportSheetResult | null>(null);

  // One-click Admission Interview scheduling (Google Calendar)
  const [interviewApp, setInterviewApp] = useState<AdmissionApplication | null>(null);
  const [interviewStart, setInterviewStart] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  });
  const [interviewTz, setInterviewTz] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa'
  );
  const [interviewDuration, setInterviewDuration] = useState(30);
  const [interviewEmail, setInterviewEmail] = useState('');
  const [interviewBusy, setInterviewBusy] = useState(false);
  const [interviewResult, setInterviewResult] = useState<{ htmlLink?: string; hangoutLink?: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admissions.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.applicationNumber.toLowerCase().includes(q) ||
        a.programTitle.toLowerCase().includes(q) ||
        a.parentName.toLowerCase().includes(q)
      );
    });
  }, [admissions, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: admissions.length,
      pending: admissions.filter((a) => a.status === 'pending').length,
      approved: admissions.filter((a) => a.status === 'approved').length,
      rejected: admissions.filter((a) => a.status === 'rejected').length,
    }),
    [admissions]
  );

  const exportRecords = useMemo(
    () =>
      exportStatusFilter === 'all'
        ? admissions
        : admissions.filter((a) => a.status === exportStatusFilter),
    [admissions, exportStatusFilter]
  );

  const handleOpenDrawer = (app: AdmissionApplication) => {
    setSelected(app);
    setReviewNote(app.publicNote || '');
  };

  const handleReview = async (newStatus: AdmissionStatus) => {
    if (!selected) return;
    setBusy(true);
    try {
      const note =
        reviewNote.trim() ||
        (newStatus === 'approved'
          ? 'Baga gammaddan! Galmeen keessan mirkanaa’eera. / Congratulations! Your application has been approved.'
          : 'Iyyannoon keessan yeroo ammaa hin mirkanoofne. / Your application was not approved at this time.');
      await adminReviewAdmission(selected, newStatus, note);

      if (newStatus === 'approved') {
        const studentCode = downloadStudentIdCardPdf(
          { ...selected, status: 'approved', publicNote: note },
          settings.brandName,
          settings.address,
          settings.phone
        );
        onNotify(`Approved! Student ID PDF (${studentCode}) downloaded.`, 'success');
      } else {
        onNotify(`Application marked as ${newStatus}.`, 'success');
      }

      setSelected({ ...selected, status: newStatus, publicNote: note });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update admission.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await adminDeleteAdmission(deleting);
      onNotify('Application deleted.', 'success');
      if (selected?.id === deleting.id) setSelected(null);
      setDeleting(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete application.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportToSheets = async () => {
    if (exportRecords.length === 0) {
      onNotify('No records match the selected filter.', 'error');
      return;
    }
    setExporting(true);
    setExportResult(null);
    try {
      let token = getWorkspaceAccessToken();
      if (!token) {
        const res = await connectGoogleWorkspace();
        token = res.accessToken;
      }
      const result = await exportAdmissionsToGoogleSheet(token, exportRecords, exportTitle);
      setExportResult(result);
      onNotify(`Exported ${result.rowCount} admission rows to Google Sheets.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed.';
      onNotify(
        msg === 'AUTH_EXPIRED'
          ? 'Google authorization expired. Click Export again to reconnect.'
          : msg,
        'error'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleScheduleInterview = async () => {
    if (!interviewApp || !interviewStart) return;
    setInterviewBusy(true);
    setInterviewResult(null);
    try {
      let token = getWorkspaceAccessToken();
      if (!token) {
        const res = await connectGoogleWorkspace();
        token = res.accessToken;
      }
      const created = await createGoogleCalendarEvent(token, {
        summary: `[Interview] ${interviewApp.fullName} (${interviewApp.applicationNumber})`,
        description: `Admission interview for ${interviewApp.fullName}\nProgram: ${interviewApp.programTitle}\nGuardian: ${interviewApp.parentName} (${interviewApp.parentPhone})\nPrior Qur'an Level: ${interviewApp.quranLevel}`,
        startIso: interviewStart,
        durationMinutes: interviewDuration,
        timeZone: interviewTz,
        attendeeEmails: interviewEmail ? interviewEmail.split(',') : undefined,
        addGoogleMeet: true,
        sourceId: interviewApp.id,
        eventKind: 'admission_interview',
        brandName: settings.brandName,
      });
      setInterviewResult({ htmlLink: created.htmlLink, hangoutLink: created.hangoutLink });
      onNotify(`Interview scheduled on Google Calendar for ${interviewApp.fullName}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to schedule interview.';
      onNotify(
        msg === 'AUTH_EXPIRED'
          ? 'Google authorization expired. Click Confirm again to reconnect.'
          : msg,
        'error'
      );
    } finally {
      setInterviewBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Admissions"
        subtitle="Review applications, download Student ID PDFs, and export directly to Google Sheets."
        actions={
          <button
            type="button"
            onClick={() => {
              setExportResult(null);
              setShowExportModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#071A33] bg-[#C8A44D] rounded-lg hover:bg-[#E5C97B] transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export to Google Sheets
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total" value={counts.total} icon={<ClipboardList className="w-5 h-5" />} accent="navy" />
        <KpiCard label="Pending" value={counts.pending} icon={<ClipboardList className="w-5 h-5" />} accent="amber" />
        <KpiCard label="Approved" value={counts.approved} icon={<CheckCircle2 className="w-5 h-5" />} accent="emerald" />
        <KpiCard label="Rejected" value={counts.rejected} icon={<XCircle className="w-5 h-5" />} accent="rose" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg gap-1 self-start flex-wrap">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                statusFilter === st ? 'bg-[#0B2545] text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search student, app no., program..."
          className="w-full sm:w-72"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-6 h-6" />}
          title="No admission applications found"
          description="Submitted applications will appear here ready for review."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">App No.</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F2F5F9]/80">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B2545]">{a.fullName}</p>
                      <p className="text-xs text-slate-500">Guardian: {a.parentName}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{a.applicationNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{a.programTitle}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{a.submittedDateLabel}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={a.status}
                        tone={
                          a.status === 'approved'
                            ? 'emerald'
                            : a.status === 'rejected'
                            ? 'rose'
                            : 'amber'
                        }
                        dot
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenDrawer(a)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-slate-100 rounded-md hover:bg-slate-200 mr-1.5"
                      >
                        Review
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInterviewResult(null);
                          setInterviewEmail('');
                          setInterviewApp(a);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-blue-50 rounded-md hover:bg-blue-100 mr-1.5"
                        title="Schedule admission interview on Google Calendar"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Interview
                      </button>
                      {a.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadStudentIdCardPdf(a, settings.brandName, settings.address, settings.phone)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#7A5E19] bg-[#C8A44D]/15 rounded-md mr-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          ID PDF
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleting(a)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md align-middle"
                        aria-label="Delete application"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Slide-Over Drawer */}
      <SlideOverDrawer
        open={Boolean(selected)}
        title={selected?.fullName || 'Application Detail'}
        subtitle={selected ? `${selected.applicationNumber} · ${selected.programTitle}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusBadge
                label={selected.status}
                tone={
                  selected.status === 'approved'
                    ? 'emerald'
                    : selected.status === 'rejected'
                    ? 'rose'
                    : 'amber'
                }
                dot
              />
              <span className="text-xs text-slate-500">Submitted {selected.submittedDateLabel}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F2F5F9] p-4 rounded-xl">
              <div>
                <p className="text-slate-500">Gender</p>
                <p className="font-semibold text-[#0B2545] capitalize">{selected.gender}</p>
              </div>
              <div>
                <p className="text-slate-500">Date of Birth</p>
                <p className="font-semibold text-[#0B2545]">{selected.dateOfBirth}</p>
              </div>
              <div>
                <p className="text-slate-500">Student Phone</p>
                <p className="font-semibold text-[#0B2545]">{selected.phone}</p>
              </div>
              <div>
                <p className="text-slate-500">Education Level</p>
                <p className="font-semibold text-[#0B2545]">{selected.educationLevel}</p>
              </div>
              <div>
                <p className="text-slate-500">Guardian</p>
                <p className="font-semibold text-[#0B2545]">{selected.parentName}</p>
              </div>
              <div>
                <p className="text-slate-500">Guardian Phone</p>
                <p className="font-semibold text-[#0B2545]">{selected.parentPhone}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Address</p>
                <p className="font-semibold text-[#0B2545]">{selected.address}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Prior Qur&apos;an Level</p>
                <p className="font-semibold text-[#0B2545]">{selected.quranLevel}</p>
              </div>
              {selected.additionalNotes && (
                <div className="col-span-2">
                  <p className="text-slate-500">Additional Notes</p>
                  <p className="text-slate-700">{selected.additionalNotes}</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Public Status Note (visible to parent during lookup)
              </label>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B2545]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleReview('approved')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve &amp; Download ID PDF
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleReview('rejected')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
              {selected.status === 'approved' && (
                <button
                  type="button"
                  onClick={() =>
                    downloadStudentIdCardPdf(selected, settings.brandName, settings.address, settings.phone)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-[#C8A44D]/20 border border-[#C8A44D]/40 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  Re-download Student ID PDF
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setInterviewResult(null);
                  setInterviewEmail('');
                  setInterviewApp(selected);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#071A33] bg-[#C8A44D]/25 border border-[#C8A44D]/50 rounded-lg hover:bg-[#C8A44D]/40"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Schedule Google Calendar Interview
              </button>
              <a
                href={`mailto:?subject=${encodeURIComponent(
                  `Markaza Admission ${selected.applicationNumber}`
                )}&body=${encodeURIComponent(
                  `Assalamu Alaikum,\n\nStatus update for ${selected.fullName} (${selected.applicationNumber}): ${selected.status.toUpperCase()}.\n\n${reviewNote}`
                )}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <Mail className="w-3.5 h-3.5" />
                Reply via Email
              </a>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Google Sheets Export Confirmation Modal */}
      <ModalDialog
        open={showExportModal}
        title="Export Admissions to Google Sheets"
        subtitle="Creates a formatted spreadsheet in your Google Drive with frozen headers and filters."
        maxWidth="max-w-lg"
        onClose={() => setShowExportModal(false)}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Spreadsheet Title</label>
            <input
              type="text"
              value={exportTitle}
              onChange={(e) => setExportTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Filter by Status</label>
            <select
              value={exportStatusFilter}
              onChange={(e) => setExportStatusFilter(e.target.value as 'all' | AdmissionStatus)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Applications ({counts.total})</option>
              <option value="pending">Pending Only ({counts.pending})</option>
              <option value="approved">Approved Only ({counts.approved})</option>
              <option value="rejected">Rejected Only ({counts.rejected})</option>
            </select>
          </div>
          <p className="text-xs text-slate-600 bg-[#F2F5F9] p-3 rounded-lg">
            <strong>{exportRecords.length}</strong> row(s) will be created in a new Google Sheet using your Google Workspace session. Values are escaped against formula injection.
          </p>

          {exportResult && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm space-y-2">
              <p className="font-semibold text-emerald-800">
                Created &ldquo;{exportResult.title}&rdquo; ({exportResult.rowCount} rows)
              </p>
              <a
                href={exportResult.spreadsheetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
              >
                Open in Google Sheets <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowExportModal(false)}
              className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
            >
              Close
            </button>
            <button
              type="button"
              disabled={exporting || exportRecords.length === 0}
              onClick={handleExportToSheets}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4 text-[#E5C97B]" />
                  Confirm &amp; Export
                </>
              )}
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={Boolean(interviewApp)}
        title="Schedule Admission Interview"
        subtitle={
          interviewApp
            ? `${interviewApp.fullName} · ${interviewApp.applicationNumber} (${interviewApp.programTitle})`
            : ''
        }
        maxWidth="max-w-lg"
        onClose={() => setInterviewApp(null)}
      >
        {interviewApp && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={interviewStart}
                  onChange={(e) => setInterviewStart(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                <select
                  value={interviewDuration}
                  onChange={(e) => setInterviewDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
                <select
                  value={interviewTz}
                  onChange={(e) => setInterviewTz(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {INTERNATIONAL_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attendee Emails (Optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={interviewEmail}
                  onChange={(e) => setInterviewEmail(e.target.value)}
                  placeholder="parent@example.com, examiner@example.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <p className="text-xs text-slate-600 bg-[#F2F5F9] p-3 rounded-lg">
              Clicking confirm will create an interview event on your primary Google Calendar with a Google Meet video link.
            </p>
            {interviewResult && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2 text-xs">
                <p className="font-semibold text-emerald-800">Interview synced to Google Calendar!</p>
                <div className="flex flex-wrap gap-2">
                  {interviewResult.hangoutLink && (
                    <a
                      href={interviewResult.hangoutLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-emerald-700 rounded-md"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Open Google Meet
                    </a>
                  )}
                  {interviewResult.htmlLink && (
                    <a
                      href={interviewResult.htmlLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#0B2545] bg-white border border-slate-300 rounded-md"
                    >
                      View Event <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setInterviewApp(null)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                disabled={interviewBusy}
                onClick={handleScheduleInterview}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#071A33] disabled:opacity-50"
              >
                {interviewBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Scheduling...
                  </>
                ) : (
                  <>
                    <CalendarPlus className="w-4 h-4 text-[#E5C97B]" />
                    Confirm &amp; Schedule
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Admission Application?"
        description={`Permanently remove ${deleting?.fullName} (${deleting?.applicationNumber})?`}
        confirmLabel="Delete"
        destructive
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
