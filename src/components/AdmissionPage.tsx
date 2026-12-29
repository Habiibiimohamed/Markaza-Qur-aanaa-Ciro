import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Search,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AdmissionStatusPublic,
  Language,
  PageRoute,
  ProgramItem,
  SiteSettings,
} from '../types';
import { t, UI_COPY } from '../data/translations';
import {
  lookupAdmissionStatus,
  submitAdmissionApplication,
} from '../lib/portalService';
import { PageBanner } from './Layout';

interface AdmissionPageProps {
  lang: Language;
  settings: SiteSettings;
  programs: ProgramItem[];
  preselectedProgramId?: string;
  navigate: (r: PageRoute, param?: string) => void;
}

export const AdmissionPage: React.FC<AdmissionPageProps> = ({
  lang,
  settings,
  programs,
  preselectedProgramId,
  navigate,
}) => {
  const [mode, setMode] = useState<'apply' | 'track'>('apply');
  const [step, setStep] = useState<number>(0);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [programId, setProgramId] = useState(
    preselectedProgramId && programs.some((p) => p.id === preselectedProgramId)
      ? preselectedProgramId
      : programs[0]?.id || 'hifz'
  );
  const [educationLevel, setEducationLevel] = useState('Primary / Sadarkaa 1ffaa');
  const [quranLevel, setQuranLevel] = useState('Arabic Alphabet / Qubee Arabaa');
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoFileMeta, setPhotoFileMeta] = useState('');
  const [documentFileName, setDocumentFileName] = useState('');
  const [documentFileMeta, setDocumentFileMeta] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    applicationNumber: string;
    submittedDateLabel: string;
    parentPhoneSaved: string;
  } | null>(null);

  // Status tracking
  const [trackAppNumber, setTrackAppNumber] = useState('');
  const [trackParentPhone, setTrackParentPhone] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackResult, setTrackResult] = useState<AdmissionStatusPublic | null>(null);

  const selectedProgram = programs.find((p) => p.id === programId) || programs[0];

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'doc'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError(
        lang === 'om'
          ? 'Faayilli filattan 5MB caaluu hin qabu.'
          : 'Selected file must not exceed 5MB.'
      );
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setFormError(
        lang === 'om'
          ? 'JPG, PNG yookaan PDF qofa filadhaa.'
          : 'Please select a JPG, PNG, or PDF file.'
      );
      return;
    }
    setFormError('');
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const meta = `${file.type} · ${sizeKb} KB`;
    if (kind === 'photo') {
      setPhotoFileName(file.name);
      setPhotoFileMeta(meta);
    } else {
      setDocumentFileName(file.name);
      setDocumentFileMeta(meta);
    }
  };

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (fullName.trim().length < 2)
        return lang === 'om' ? 'Maqaa guutuu galchaa.' : 'Please enter full name.';
      if (!dateOfBirth)
        return lang === 'om' ? 'Guyyaa dhalootaa galchaa.' : 'Please select date of birth.';
      if (phone.trim().length < 5)
        return lang === 'om' ? 'Lakkoofsa bilbilaa sirrii galchaa.' : 'Please enter a valid phone number.';
      if (address.trim().length < 2)
        return lang === 'om' ? 'Teessoo galchaa.' : 'Please enter address.';
    } else if (s === 1) {
      if (parentName.trim().length < 2)
        return lang === 'om'
          ? 'Maqaa maatii / waardiyyaa galchaa.'
          : 'Please enter parent or guardian name.';
      if (parentPhone.trim().length < 5)
        return lang === 'om'
          ? 'Bilbila maatii / waardiyyaa sirrii galchaa.'
          : 'Please enter a valid parent/guardian phone number.';
    } else if (s === 2) {
      if (!programId)
        return lang === 'om' ? 'Sagantaa filadhaa.' : 'Please select a program.';
    } else if (s === 4) {
      if (!privacyConsent)
        return lang === 'om'
          ? 'Iyyannoo erguun dura imaammata dhuunfaa mirkaneessaa.'
          : 'Please confirm privacy consent before submitting.';
    }
    return '';
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStep(4);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const res = await submitAdmissionApplication({
        fullName,
        gender,
        dateOfBirth,
        phone,
        address,
        parentName,
        parentPhone,
        programId: selectedProgram.id,
        programTitle: lang === 'om' ? selectedProgram.titleOm : selectedProgram.titleEn,
        educationLevel,
        quranLevel,
        photoFileName,
        photoFileMeta,
        documentFileName,
        documentFileMeta,
        additionalNotes,
        privacyConsent,
      });
      setConfirmation({
        ...res,
        parentPhoneSaved: parentPhone,
      });
    } catch (error) {
      console.error('Admission submission failed:', error);
      setFormError(
        lang === 'om'
          ? 'Iyyannoo erguun hin milkoofne. Odeeffannoo keessan ilaalaa irra deebi’aa yaalaa.'
          : 'Could not submit application. Please verify all fields and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    if (!trackAppNumber.trim() || !trackParentPhone.trim()) {
      setTrackError(
        lang === 'om'
          ? 'Lakkoofsa galmee fi bilbila maatii lamaanuu galchaa.'
          : 'Enter both your application number and guardian phone number.'
      );
      return;
    }
    setTrackLoading(true);
    try {
      const found = await lookupAdmissionStatus(trackAppNumber, trackParentPhone);
      if (!found) {
        setTrackError(t(UI_COPY.admission.notFoundStatus, lang));
      } else {
        setTrackResult(found);
      }
    } catch (error) {
      console.error('Status lookup failed:', error);
      setTrackError(t(UI_COPY.common.error, lang));
    } finally {
      setTrackLoading(false);
    }
  };

  const resetWizard = () => {
    setConfirmation(null);
    setStep(0);
    setFullName('');
    setDateOfBirth('');
    setPhone('');
    setAddress('');
    setParentName('');
    setParentPhone('');
    setPhotoFileName('');
    setPhotoFileMeta('');
    setDocumentFileName('');
    setDocumentFileMeta('');
    setAdditionalNotes('');
    setPrivacyConsent(false);
  };

  return (
    <div>
      <PageBanner
        lang={lang}
        title={t(UI_COPY.admission.title, lang)}
        subtitle={t(UI_COPY.admission.subtitle, lang)}
        crumbLabel={t(UI_COPY.admission.title, lang)}
        arabicAccent="التسجيل والقبول"
        navigate={navigate}
      />

      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="p-4 rounded-xl bg-[#F2F5F9] border border-gray-200 text-sm text-[#374151]">
          {lang === 'om' ? settings.enrollmentNoticeOm : settings.enrollmentNoticeEn}
        </div>

        {/* Segmented Mode Switch */}
        <div className="inline-flex rounded-lg bg-[#F2F5F9] p-1 border border-gray-200">
          <button
            type="button"
            onClick={() => setMode('apply')}
            className={`px-5 py-2.5 rounded-md text-sm font-semibold transition-colors min-h-[42px] cursor-pointer ${
              mode === 'apply'
                ? 'bg-[#0B2545] text-white'
                : 'text-[#374151] hover:text-[#0B2545]'
            }`}
          >
            {t(UI_COPY.admission.tabApply, lang)}
          </button>
          <button
            type="button"
            onClick={() => setMode('track')}
            className={`px-5 py-2.5 rounded-md text-sm font-semibold transition-colors min-h-[42px] cursor-pointer ${
              mode === 'track'
                ? 'bg-[#0B2545] text-white'
                : 'text-[#374151] hover:text-[#0B2545]'
            }`}
          >
            {t(UI_COPY.admission.tabTrack, lang)}
          </button>
        </div>

        {mode === 'apply' ? (
          confirmation ? (
            <div className="bg-white border border-[#16803C]/30 rounded-xl p-8 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-[#16803C] mx-auto" />
              <h2 className="text-2xl font-bold text-[#0B2545]">
                {t(UI_COPY.admission.successTitle, lang)}
              </h2>
              <div className="max-w-sm mx-auto p-5 rounded-xl bg-[#F2F5F9] border border-gray-200 space-y-1">
                <p className="text-xs text-[#6B7280]">
                  {t(UI_COPY.admission.appNumberLabel, lang)}
                </p>
                <p className="text-2xl font-bold tracking-wider text-[#0B2545] tabular-nums select-all">
                  {confirmation.applicationNumber}
                </p>
                <p className="text-xs text-[#6B7280] pt-1">
                  {confirmation.submittedDateLabel} · {t(UI_COPY.admission.statusPending, lang)}
                </p>
              </div>
              <p className="text-sm text-[#4B5563] max-w-lg mx-auto leading-relaxed">
                {t(UI_COPY.admission.keepSafeNote, lang)}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setTrackAppNumber(confirmation.applicationNumber);
                    setTrackParentPhone(confirmation.parentPhoneSaved);
                    setMode('track');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] min-h-[44px] cursor-pointer"
                >
                  {t(UI_COPY.admission.tabTrack, lang)}
                </button>
                <button
                  type="button"
                  onClick={resetWizard}
                  className="px-5 py-2.5 rounded-lg border border-gray-300 text-[#1F2937] text-sm font-medium hover:bg-[#F2F5F9] min-h-[44px] cursor-pointer"
                >
                  {t(UI_COPY.admission.newApplication, lang)}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-8"
            >
              {/* Step Indicator */}
              <div className="grid grid-cols-5 gap-2">
                {UI_COPY.admission.steps.map((s, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        idx <= step ? 'bg-[#0B2545]' : 'bg-gray-200'
                      }`}
                    />
                    <p
                      className={`text-[11px] sm:text-xs font-medium truncate ${
                        idx === step ? 'text-[#0B2545] font-semibold' : 'text-[#6B7280]'
                      }`}
                    >
                      {idx + 1}. {t(s, lang)}
                    </p>
                  </div>
                ))}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-[#B42318]/30 text-sm text-[#B42318]"
                >
                  {formError}
                </div>
              )}

              {/* Step 1: Student Info */}
              {step === 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.fullName, lang)} *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#0B2545] min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.gender, lang)} *
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-[44px]"
                    >
                      <option value="male">{t(UI_COPY.admission.male, lang)}</option>
                      <option value="female">{t(UI_COPY.admission.female, lang)}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.dob, lang)} *
                    </label>
                    <input
                      type="date"
                      required
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.phone, lang)} *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={40}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+251..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.address, lang)} *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={300}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Guardian Info */}
              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.parentName, lang)} *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.parentPhone, lang)} *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={40}
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+251..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                    />
                  </div>
                  <p className="sm:col-span-2 text-xs text-[#6B7280] flex items-start gap-2 pt-1">
                    <Lock className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
                    <span>
                      {lang === 'om'
                        ? 'Bilbilli maatii haala iyyannoo keessanii hordofuuf akka mallattoo mirkaneessaa (verification key) tajaajila.'
                        : 'The guardian phone number is used together with your application number as a private verification key for status tracking.'}
                    </span>
                  </p>
                </div>
              )}

              {/* Step 3: Program & Level */}
              {step === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.program, lang)} *
                    </label>
                    <select
                      value={programId}
                      onChange={(e) => setProgramId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-[44px]"
                    >
                      {programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {lang === 'om' ? p.titleOm : p.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.educationLevel, lang)} *
                    </label>
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-[44px]"
                    >
                      <option value="Primary / Sadarkaa 1ffaa">Primary / Sadarkaa 1ffaa</option>
                      <option value="Secondary / Sadarkaa 2ffaa">Secondary / Sadarkaa 2ffaa</option>
                      <option value="University / College">University / College</option>
                      <option value="Adult Learner / Ga’eessota">Adult Learner / Ga’eessota</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.quranLevel, lang)} *
                    </label>
                    <select
                      value={quranLevel}
                      onChange={(e) => setQuranLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-[44px]"
                    >
                      <option value="Beginner / Jalqaba">Beginner / Jalqaba</option>
                      <option value="Arabic Alphabet / Qubee Arabaa">Arabic Alphabet / Qubee Arabaa</option>
                      <option value="Can Read Quran / Qur’aana Dubbisuu">Can Read Quran / Qur’aana Dubbisuu</option>
                      <option value="Partial Hifz / Hifzii Gartokkee">Partial Hifz / Hifzii Gartokkee</option>
                      <option value="Completed Hifz / Hafiz">Completed Hifz / Hafiz</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Step 4: Documents Upload (validated metadata) */}
              {step === 3 && (
                <div className="space-y-5">
                  <p className="text-xs text-[#6B7280] leading-relaxed">
                    {t(UI_COPY.admission.uploadHint, lang)}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <label className="block p-5 rounded-xl border border-dashed border-gray-300 hover:border-[#0B2545] transition-colors cursor-pointer bg-[#F2F5F9]/50">
                      <Upload className="w-5 h-5 text-[#0B2545] mb-2" />
                      <span className="block text-sm font-medium text-[#1F2937]">
                        {t(UI_COPY.admission.photoUpload, lang)}
                      </span>
                      <span className="block text-xs text-[#6B7280] mt-1">
                        {photoFileName ? `${photoFileName} (${photoFileMeta})` : 'JPG / PNG (max 5MB)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(e) => handleFileChange(e, 'photo')}
                        className="sr-only"
                      />
                    </label>
                    <label className="block p-5 rounded-xl border border-dashed border-gray-300 hover:border-[#0B2545] transition-colors cursor-pointer bg-[#F2F5F9]/50">
                      <FileText className="w-5 h-5 text-[#0B2545] mb-2" />
                      <span className="block text-sm font-medium text-[#1F2937]">
                        {t(UI_COPY.admission.documentUpload, lang)}
                      </span>
                      <span className="block text-xs text-[#6B7280] mt-1">
                        {documentFileName
                          ? `${documentFileName} (${documentFileMeta})`
                          : 'PDF / JPG / PNG (max 5MB)'}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png"
                        onChange={(e) => handleFileChange(e, 'doc')}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {t(UI_COPY.admission.additionalNotes, lang)}
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Step 5: Review & Submit */}
              {step === 4 && (
                <div className="space-y-6">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm bg-[#F2F5F9] p-5 rounded-xl border border-gray-200">
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.fullName, lang)}</dt>
                      <dd className="font-medium text-[#1F2937]">{fullName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.gender, lang)}</dt>
                      <dd className="font-medium text-[#1F2937]">
                        {gender === 'male' ? t(UI_COPY.admission.male, lang) : t(UI_COPY.admission.female, lang)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.dob, lang)}</dt>
                      <dd className="font-medium text-[#1F2937] tabular-nums">{dateOfBirth}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.phone, lang)}</dt>
                      <dd className="font-medium text-[#1F2937] tabular-nums">{phone}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.parentName, lang)}</dt>
                      <dd className="font-medium text-[#1F2937]">{parentName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.parentPhone, lang)}</dt>
                      <dd className="font-medium text-[#1F2937] tabular-nums">{parentPhone}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.program, lang)}</dt>
                      <dd className="font-medium text-[#0B2545]">
                        {lang === 'om' ? selectedProgram.titleOm : selectedProgram.titleEn}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B7280]">{t(UI_COPY.admission.quranLevel, lang)}</dt>
                      <dd className="font-medium text-[#1F2937]">{quranLevel}</dd>
                    </div>
                  </dl>

                  <label className="flex items-start gap-3 text-sm text-[#374151] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacyConsent}
                      onChange={(e) => setPrivacyConsent(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#0B2545]"
                    />
                    <span>{t(UI_COPY.admission.privacyConsent, lang)}</span>
                  </label>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => {
                    setFormError('');
                    setStep((s) => Math.max(0, s - 1));
                  }}
                  className="px-5 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-[#374151] hover:bg-[#F2F5F9] disabled:opacity-40 inline-flex items-center gap-1.5 min-h-[44px] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t(UI_COPY.admission.back, lang)}</span>
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className="px-6 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] inline-flex items-center gap-1.5 min-h-[44px] cursor-pointer"
                  >
                    <span>{t(UI_COPY.admission.next, lang)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] disabled:opacity-60 inline-flex items-center gap-2 min-h-[44px] cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submitting
                        ? t(UI_COPY.admission.submitting, lang)
                        : t(UI_COPY.admission.submit, lang)}
                    </span>
                  </button>
                )}
              </div>
            </form>
          )
        ) : (
          /* Secure Status Lookup */
          <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[#0B2545]">
                {t(UI_COPY.admission.trackTitle, lang)}
              </h2>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                {t(UI_COPY.admission.trackSubtitle, lang)}
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  {t(UI_COPY.admission.appNumberLabel, lang)}
                </label>
                <input
                  type="text"
                  value={trackAppNumber}
                  onChange={(e) => setTrackAppNumber(e.target.value)}
                  placeholder="MQ-2026-XXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm uppercase min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  {t(UI_COPY.admission.parentPhone, lang)}
                </label>
                <input
                  type="tel"
                  value={trackParentPhone}
                  onChange={(e) => setTrackParentPhone(e.target.value)}
                  placeholder="+251..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={trackLoading}
                className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] disabled:opacity-60 inline-flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{t(UI_COPY.admission.checkStatus, lang)}</span>
              </button>
            </form>

            {trackError && (
              <div className="p-4 rounded-lg bg-red-50 border border-[#B42318]/30 text-sm text-[#B42318]">
                {trackError}
              </div>
            )}

            {trackResult && (
              <div className="p-6 rounded-xl bg-[#F2F5F9] border border-gray-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold text-[#0B2545] tabular-nums">
                    {trackResult.applicationNumber}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    {trackResult.status === 'approved' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#16803C]" />
                        <span className="text-[#16803C]">
                          {t(UI_COPY.admission.statusApproved, lang)}
                        </span>
                      </>
                    ) : trackResult.status === 'rejected' ? (
                      <>
                        <XCircle className="w-4 h-4 text-[#B42318]" />
                        <span className="text-[#B42318]">
                          {t(UI_COPY.admission.statusRejected, lang)}
                        </span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4 text-[#A68432]" />
                        <span className="text-[#A68432]">
                          {t(UI_COPY.admission.statusPending, lang)}
                        </span>
                      </>
                    )}
                  </span>
                </div>
                <p className="text-sm text-[#374151]">
                  {t(UI_COPY.admission.program, lang)}: <strong>{trackResult.programTitle}</strong>
                </p>
                <p className="text-xs text-[#6B7280] tabular-nums">
                  {trackResult.submittedDateLabel} · {lang === 'om' ? 'Haaromfame' : 'Updated'}: {trackResult.updatedDateLabel}
                </p>
                <p className="text-sm text-[#4B5563] border-t border-gray-200 pt-3">
                  {trackResult.publicNote}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
