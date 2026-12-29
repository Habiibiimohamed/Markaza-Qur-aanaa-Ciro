import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  CloudUpload,
  Download,
  Lock,
  Printer,
  Sparkles,
} from 'lucide-react';
import { CourseItem, Language, LearnerProgress, PageRoute } from '../types';
import { COURSE_LESSONS } from '../data/defaults';
import {
  deriveCertificateId,
  downloadCourseCertificatePdf,
  generateCourseCertificatePdfBlob,
} from '../lib/certificatePdf';
import { connectGoogleWorkspace, getWorkspaceAccessToken } from '../lib/firebase';
import {
  loadDriveBackupPolicy,
  uploadBackupToGoogleDrive,
} from '../lib/googleCalendarAndDrive';
import { ConfirmModal } from './admin/AdminShared';

interface CertificateGeneratorProps {
  lang: Language;
  studentUid: string;
  defaultStudentName: string;
  courses: CourseItem[];
  progress: Record<string, LearnerProgress>;
  institutionName?: string;
  navigate: (r: PageRoute) => void;
}

export const CertificateGenerator: React.FC<CertificateGeneratorProps> = ({
  lang,
  studentUid,
  defaultStudentName,
  courses,
  progress,
  institutionName = "Markaza Qur'aanaa",
  navigate,
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id || '');
  const [studentName, setStudentName] = useState<string>(defaultStudentName || 'Student');
  const [style, setStyle] = useState<'diploma' | 'classic'>('diploma');
  const [downloadedMsg, setDownloadedMsg] = useState('');
  const [confirmDrive, setConfirmDrive] = useState(false);
  const [backingUp, setBackingUp] = useState(false);

  const courseStats = useMemo(() => {
    return courses.map((course) => {
      const lessons = COURSE_LESSONS[course.id] || [];
      const total = Math.max(lessons.length, course.lessonCount > 0 ? Math.min(lessons.length || 1, course.lessonCount) : 1);
      const completedLessons = lessons.filter((l) => progress[l.id]?.completed);
      const scores = completedLessons
        .map((l) => progress[l.id]?.quizScore)
        .filter((s): s is number => typeof s === 'number');
      const avgScore =
        scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
      const isComplete = lessons.length > 0 ? completedLessons.length >= lessons.length : false;
      return {
        course,
        completedCount: completedLessons.length,
        totalLessons: lessons.length || total,
        avgScore,
        isComplete,
      };
    });
  }, [courses, progress]);

  const active =
    courseStats.find((s) => s.course.id === selectedCourseId) || courseStats[0] || null;

  if (!active) return null;

  const certId = deriveCertificateId(studentUid, active.course.id);
  const completionDate = new Date().toISOString().slice(0, 10);
  const displayName = studentName.trim() || defaultStudentName || 'Student';
  const courseTitle = lang === 'om' ? active.course.titleOm : active.course.titleEn;

  const handleDownloadPdf = () => {
    const id = downloadCourseCertificatePdf({
      certificateId: certId,
      studentName: displayName,
      courseTitle: active.course.titleEn || active.course.titleOm,
      courseLevel: active.course.levelEn || active.course.levelOm,
      teacherName: active.course.teacherName,
      completionDate,
      completedLessons: active.completedCount,
      totalLessons: active.totalLessons,
      averageScore: active.avgScore,
      institutionName,
      certificateStyle: style,
    });
    setDownloadedMsg(
      lang === 'om'
        ? `Waraqaan ragaa PDF (${id}) buufameera.`
        : `Certified PDF diploma (${id}) downloaded.`
    );
    const policy = loadDriveBackupPolicy();
    if (policy.promptBackupOnCertificate && getWorkspaceAccessToken()) {
      setConfirmDrive(true);
    }
    setTimeout(() => setDownloadedMsg(''), 4000);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0B2545] font-bold text-lg">
            <Award className="w-5 h-5 text-[#A68432]" />
            <span>
              {lang === 'om'
                ? 'Waraqaa Ragaa Xumura Koorsii (Diploma)'
                : 'Course Completion & Islamic Diploma Generator'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#6B7280]">
            {lang === 'om'
              ? 'Koorsii xumurtan filadhaa; waraqaa ragaa PDF ykn kan maxxanfamu buufadhaa.'
              : 'Select a course to preview, print, or download your certified PDF Islamic diploma certificate.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#1F2937] hover:border-[#0B2545] inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{lang === 'om' ? 'Maxxansi' : 'Print Diploma'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#E5C97B]" />
            <span>{lang === 'om' ? 'PDF Buufadhu' : 'Download Certified PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmDrive(true)}
            className="px-4 py-2 rounded-lg bg-[#C8A44D]/20 border border-[#C8A44D]/50 text-[#0B2545] text-xs font-semibold hover:bg-[#C8A44D]/30 inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <CloudUpload className="w-3.5 h-3.5 text-[#8A6D23]" />
            <span>{lang === 'om' ? 'Drive irratti kuusi' : 'Backup to Drive'}</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmDrive}
        title="Backup Diploma PDF to Google Drive?"
        description={`Upload "${displayName}" (${courseTitle}) certificate PDF to "Markaza Quraanaa Backups / Diploma Certificates" in your Google Drive?`}
        confirmLabel="Upload Backup"
        busy={backingUp}
        onCancel={() => setConfirmDrive(false)}
        onConfirm={async () => {
          setBackingUp(true);
          try {
            let token = getWorkspaceAccessToken();
            if (!token) {
              const res = await connectGoogleWorkspace();
              token = res.accessToken;
            }
            const { blob, fileName } = generateCourseCertificatePdfBlob({
              certificateId: certId,
              studentName: displayName,
              courseTitle: active.course.titleEn || active.course.titleOm,
              courseLevel: active.course.levelEn || active.course.levelOm,
              teacherName: active.course.teacherName,
              completionDate,
              completedLessons: active.completedCount,
              totalLessons: active.totalLessons,
              averageScore: active.avgScore,
              institutionName,
              certificateStyle: style,
            });
            const uploaded = await uploadBackupToGoogleDrive(token, {
              fileName,
              mimeType: 'application/pdf',
              blob,
              category: 'Diploma Certificates',
            });
            setDownloadedMsg(`Backed up to Google Drive: ${uploaded.name}`);
            setConfirmDrive(false);
          } catch (err) {
            setDownloadedMsg(err instanceof Error ? err.message : 'Drive backup failed.');
            setConfirmDrive(false);
          } finally {
            setBackingUp(false);
          }
        }}
      />

      {downloadedMsg && (
        <div className="p-3 rounded-lg bg-[#16803C]/10 border border-[#16803C]/30 text-xs text-[#16803C] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{downloadedMsg}</span>
        </div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#374151] mb-1">
            {lang === 'om' ? 'Koorsii Filadhu' : 'Select Course'}
          </label>
          <select
            value={active.course.id}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-[42px]"
          >
            {courseStats.map((s) => (
              <option key={s.course.id} value={s.course.id}>
                {lang === 'om' ? s.course.titleOm : s.course.titleEn} ({s.completedCount}/
                {s.totalLessons})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#374151] mb-1">
            {lang === 'om' ? 'Maqaa Waraqaa Irratti Mul’atu' : 'Name on Certificate'}
          </label>
          <input
            type="text"
            maxLength={80}
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-[42px]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#374151] mb-1">
            {lang === 'om' ? 'Bifa Waraqaa Ragaa' : 'Certificate Style'}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['diploma', 'classic'] as const).map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => setStyle(variant)}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold min-h-[42px] cursor-pointer ${
                  style === variant
                    ? 'border-[#0B2545] bg-[#0B2545] text-white'
                    : 'border-gray-300 bg-white text-[#374151] hover:border-[#0B2545]'
                }`}
              >
                {variant === 'diploma'
                  ? lang === 'om'
                    ? 'Diipiloomaa'
                    : 'Islamic Diploma'
                  : lang === 'om'
                    ? 'Kilaasiik'
                    : 'Classic'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Status Notice */}
      <div
        className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
          active.isComplete
            ? 'bg-[#16803C]/10 border-[#16803C]/25 text-[#16803C]'
            : 'bg-[#F8F2E2]/65 border-[#C8A44D]/40 text-[#0B2545]'
        }`}
      >
        <span className="inline-flex items-center gap-2 font-medium">
          {active.isComplete ? (
            <>
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'om'
                  ? `Baga gammadde! Barnoota ${active.completedCount}/${active.totalLessons} xumurteerta — waraqaan ragaa kee qophii dha.`
                  : `Certified! You completed ${active.completedCount}/${active.totalLessons} lessons for this course.`}
              </span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 shrink-0 text-[#A68432]" />
              <span>
                {lang === 'om'
                  ? `Guddina: ${active.completedCount}/${active.totalLessons} xumurame. Waraqaa ragaa guutuuf barnoota hafan xumuraa (ammaaf dursee ilaaluu fi PDF yaalii buufachuu dandeessu).`
                  : `Progress: ${active.completedCount}/${active.totalLessons} lessons completed. Finish remaining lessons to earn full certification — preview available below.`}
              </span>
            </>
          )}
        </span>
        {!active.isComplete && (
          <button
            type="button"
            onClick={() => navigate('elearning')}
            className="underline font-semibold hover:text-[#071A33] cursor-pointer"
          >
            {lang === 'om' ? 'Barnoota Itti Fufi' : 'Continue Lessons'}
          </button>
        )}
      </div>

      {/* Live Printable Diploma Preview */}
      <div className="overflow-x-auto">
        <div
          className={`printable-diploma min-w-[680px] relative rounded-xl p-8 sm:p-12 text-center border-[6px] border-[#0B2545] shadow-inner ${
            style === 'diploma' ? 'bg-[#F8F2E2]/65' : 'bg-white'
          }`}
        >
          <div className="border-2 border-[#C8A44D] bg-white p-8 sm:p-10 space-y-5 relative">
            <div className="inline-block px-6 py-1.5 bg-[#0B2545] text-[#E5C97B] text-xs font-bold tracking-[0.18em] uppercase border border-[#C8A44D]">
              {institutionName}
            </div>

            <p dir="rtl" lang="ar" className="font-arabic text-xl text-[#A68432]">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <h3 className="font-serif text-2xl sm:text-4xl font-bold tracking-wide text-[#0B2545]">
              {style === 'diploma'
                ? 'ISLAMIC DIPLOMA CERTIFICATE'
                : 'CERTIFICATE OF COMPLETION'}
            </h3>

            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-24 bg-[#C8A44D]" />
              <Award className="w-5 h-5 text-[#C8A44D]" />
              <span className="h-px w-24 bg-[#C8A44D]" />
            </div>

            <p className="text-xs uppercase tracking-[0.14em] text-[#6B7280]">
              {lang === 'om'
                ? 'Kuni ragaa kabajaa ta’ee kan kennamuuf'
                : 'This certifies with honor that'}
            </p>

            <p className="font-serif italic font-bold text-3xl sm:text-4xl text-[#071A33] border-b border-[#C8A44D]/70 inline-block px-8 pb-1.5">
              {displayName}
            </p>

            <p className="text-sm text-[#4B5563] max-w-xl mx-auto leading-relaxed">
              {lang === 'om'
                ? 'ulaagaalee barnootaa hunda milkaa’inaan xumuruun koorsii:'
                : 'has successfully completed the prescribed curriculum and Islamic studies course:'}
            </p>

            <p className="text-xl sm:text-2xl font-bold text-[#0B2545]">{courseTitle}</p>

            <p className="text-xs text-[#6B7280] tabular-nums">
              {lang === 'om' ? active.course.levelOm : active.course.levelEn} ·{' '}
              {active.completedCount}/{active.totalLessons}{' '}
              {lang === 'om' ? 'Barnoota' : 'Lessons'}
              {active.avgScore !== null ? ` · Score: ${active.avgScore}%` : ''}
            </p>

            <div className="pt-8 grid grid-cols-3 items-end gap-4">
              <div className="space-y-1">
                <div className="h-px bg-[#0B2545]/70 mx-4" />
                <p className="text-xs font-bold text-[#1F2937]">
                  {active.course.teacherName || 'Academic Director'}
                </p>
                <p className="text-[11px] text-[#6B7280]">Authorized Instructor</p>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-[#0B2545] border-2 border-[#C8A44D] flex flex-col items-center justify-center text-[#E5C97B] shadow-md">
                  <span className="text-[8px] font-bold tracking-wider">CERTIFIED</span>
                  <span className="text-[7px] opacity-85">SEAL</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-px bg-[#0B2545]/70 mx-4" />
                <p className="text-xs font-bold text-[#1F2937] tabular-nums">
                  {completionDate}
                </p>
                <p className="text-[11px] text-[#6B7280]">Date Issued</p>
              </div>
            </div>

            <p className="pt-4 text-[10px] text-[#6B7280] tabular-nums tracking-wide">
              Certificate ID: {certId} · {institutionName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
