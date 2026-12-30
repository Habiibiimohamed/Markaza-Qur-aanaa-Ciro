import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  CloudUpload,
  Download,
  GraduationCap,
  Lock,
  Printer,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { CourseItem, Language, LearnerProgress, PageRoute } from '../types';
import { COURSE_LESSONS } from '../data/defaults';
import { TENANT_BRANCHES } from '../data/multiTenantData';
import {
  CertificateKind,
  CertificateStyle,
  deriveCertificateId,
  deriveTypedCertificateId,
  downloadAchievementCertificatePdf,
  downloadCourseCertificatePdf,
  generateAchievementCertificatePdfBlob,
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
  defaultKind?: CertificateKind;
}

const HIFZ_PRESETS = [
  { id: 'full-30', juz: 30, title: 'Complete Quran Memorization (30 Juz · Hafiz / Hafizah)', subtitle: 'Recited from memory with full Tajweed verification' },
  { id: '20-juz', juz: 20, title: 'Twenty Juz Memorization Milestone (20 / 30 Juz)', subtitle: 'Sustained Manzil retention & oral assessment passed' },
  { id: 'half-15', juz: 15, title: 'Half Quran Memorization Milestone (15 / 30 Juz)', subtitle: 'Completed half of the Noble Quran with Tajweed' },
  { id: '10-juz', juz: 10, title: 'Ten Juz Memorization Milestone (10 / 30 Juz)', subtitle: 'Verified consistency in Sabaq, Sabqi, and Manzil' },
  { id: 'last-5', juz: 5, title: 'Last Five Juz Mastery (Juz 26–30)', subtitle: 'Completed five Juz with fluent articulation' },
  { id: 'juz-amma', juz: 1, title: 'Juz Amma Completion (Juz 30)', subtitle: 'Completed Surah An-Naba through Surah An-Nas' },
] as const;

const EXAM_PRESETS = [
  { id: 'tajweed-final', title: 'Tajweed & Makharij Final Examination', gradeDefault: 'Distinction (Mumtaz)' },
  { id: 'hifz-final', title: 'Annual Hifz Oral & Written Final Exam', gradeDefault: 'Distinction (Mumtaz)' },
  { id: 'fiqh-aqeedah', title: 'Aqeedah & Fiqh Comprehensive Final Exam', gradeDefault: 'Merit (Jayyid Jiddan)' },
  { id: 'seerah-final', title: 'Seerah & Islamic Studies Final Exam', gradeDefault: 'Merit (Jayyid Jiddan)' },
] as const;

export const CertificateGenerator: React.FC<CertificateGeneratorProps> = ({
  lang,
  studentUid,
  defaultStudentName,
  courses,
  progress,
  institutionName = "Markaza Qur'aanaa",
  navigate,
  defaultKind = 'hifz',
}) => {
  const isOm = lang === 'om';
  const [kind, setKind] = useState<CertificateKind>(defaultKind);
  const [studentName, setStudentName] = useState<string>(defaultStudentName || 'Student');
  const [teacherName, setTeacherName] = useState<string>('Ustaz Mohammed');
  const [branchName, setBranchName] = useState<string>(TENANT_BRANCHES[0]?.name || 'Main Branch');
  const [completionDate, setCompletionDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [style, setStyle] = useState<CertificateStyle>('hifz-gold');
  const [downloadedMsg, setDownloadedMsg] = useState('');
  const [confirmDrive, setConfirmDrive] = useState(false);
  const [backingUp, setBackingUp] = useState(false);

  // Hifz Milestone fields
  const [hifzPresetId, setHifzPresetId] = useState<string>(HIFZ_PRESETS[0].id);
  const [customJuz, setCustomJuz] = useState<number>(30);
  const [customHifzTitle, setCustomHifzTitle] = useState<string>(HIFZ_PRESETS[0].title);
  const [riwayah, setRiwayah] = useState<string>("Hafs 'an 'Asim");
  const [hifzGrade, setHifzGrade] = useState<string>('Mumtaz (Excellent)');

  // Final Exam fields
  const [examPresetId, setExamPresetId] = useState<string>(EXAM_PRESETS[0].id);
  const [examTitle, setExamTitle] = useState<string>(EXAM_PRESETS[0].title);
  const bestQuizScore = useMemo(() => {
    const scores = Object.values(progress)
      .map((p) => p.quizScore)
      .filter((s): s is number => typeof s === 'number');
    return scores.length > 0 ? Math.max(...scores) : 92;
  }, [progress]);
  const [examScore, setExamScore] = useState<number>(bestQuizScore);
  const [examGrade, setExamGrade] = useState<string>('Distinction (Mumtaz)');

  // Course completion stats
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id || '');
  const courseStats = useMemo(() => {
    return courses.map((course) => {
      const lessons = COURSE_LESSONS[course.id] || [];
      const total = Math.max(
        lessons.length,
        course.lessonCount > 0 ? Math.min(lessons.length || 1, course.lessonCount) : 1
      );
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

  const activeCourseStat =
    courseStats.find((s) => s.course.id === selectedCourseId) || courseStats[0] || null;

  const displayName = studentName.trim() || defaultStudentName || 'Student';

  const certId = useMemo(() => {
    if (kind === 'hifz') return deriveTypedCertificateId('MQH', studentUid, `${hifzPresetId}-${customJuz}`);
    if (kind === 'exam') return deriveTypedCertificateId('MQE', studentUid, `${examPresetId}-${examScore}`);
    return deriveCertificateId(studentUid, activeCourseStat?.course.id || 'course');
  }, [kind, studentUid, hifzPresetId, customJuz, examPresetId, examScore, activeCourseStat]);

  const activeHeading =
    kind === 'hifz'
      ? 'QURAN MEMORIZATION CERTIFICATE'
      : kind === 'exam'
        ? 'FINAL EXAM EXCELLENCE CERTIFICATE'
        : style === 'diploma' || style === 'hifz-gold'
          ? 'ISLAMIC DIPLOMA CERTIFICATE'
          : 'CERTIFICATE OF COMPLETION';

  const activeTitleText =
    kind === 'hifz'
      ? customHifzTitle.trim() || `Completed ${customJuz} Juz of the Noble Quran`
      : kind === 'exam'
        ? examTitle.trim() || 'Final Examination'
        : activeCourseStat
          ? isOm
            ? activeCourseStat.course.titleOm
            : activeCourseStat.course.titleEn
          : 'Islamic Studies Course';

  const activeSubtitleLine =
    kind === 'hifz'
      ? `${customJuz} / 30 Juz  ·  Riwayah: ${riwayah}  ·  ${hifzGrade}  ·  ${branchName}`
      : kind === 'exam'
        ? `Final Score: ${examScore}%  ·  ${examGrade}  ·  ${branchName}`
        : activeCourseStat
          ? `${isOm ? activeCourseStat.course.levelOm : activeCourseStat.course.levelEn}  ·  ${activeCourseStat.completedCount}/${activeCourseStat.totalLessons} Lessons${
              activeCourseStat.avgScore !== null ? `  ·  Score: ${activeCourseStat.avgScore}%` : ''
            }`
          : '';

  const buildPdfBlob = () => {
    if (kind === 'course' && activeCourseStat) {
      return generateCourseCertificatePdfBlob({
        certificateId: certId,
        studentName: displayName,
        courseTitle: activeCourseStat.course.titleEn || activeCourseStat.course.titleOm,
        courseLevel: activeCourseStat.course.levelEn || activeCourseStat.course.levelOm,
        teacherName: activeCourseStat.course.teacherName || teacherName,
        completionDate,
        completedLessons: activeCourseStat.completedCount,
        totalLessons: activeCourseStat.totalLessons,
        averageScore: activeCourseStat.avgScore,
        institutionName,
        certificateStyle: style,
      });
    }
    const presetSub =
      kind === 'hifz' ? HIFZ_PRESETS.find((p) => p.id === hifzPresetId)?.subtitle : undefined;
    return generateAchievementCertificatePdfBlob({
      kind: kind === 'hifz' ? 'hifz' : 'exam',
      certificateId: certId,
      studentName: displayName,
      achievementTitle: activeTitleText,
      subtitle: presetSub,
      juzCompleted: kind === 'hifz' ? customJuz : undefined,
      riwayah: kind === 'hifz' ? riwayah : undefined,
      examScore: kind === 'exam' ? examScore : null,
      gradeLabel: kind === 'hifz' ? hifzGrade : examGrade,
      branchName,
      teacherName,
      completionDate,
      institutionName,
      certificateStyle: style,
    });
  };

  const handleDownloadPdf = () => {
    let issuedId = certId;
    if (kind === 'course' && activeCourseStat) {
      issuedId = downloadCourseCertificatePdf({
        certificateId: certId,
        studentName: displayName,
        courseTitle: activeCourseStat.course.titleEn || activeCourseStat.course.titleOm,
        courseLevel: activeCourseStat.course.levelEn || activeCourseStat.course.levelOm,
        teacherName: activeCourseStat.course.teacherName || teacherName,
        completionDate,
        completedLessons: activeCourseStat.completedCount,
        totalLessons: activeCourseStat.totalLessons,
        averageScore: activeCourseStat.avgScore,
        institutionName,
        certificateStyle: style,
      });
    } else {
      const presetSub =
        kind === 'hifz' ? HIFZ_PRESETS.find((p) => p.id === hifzPresetId)?.subtitle : undefined;
      issuedId = downloadAchievementCertificatePdf({
        kind: kind === 'hifz' ? 'hifz' : 'exam',
        certificateId: certId,
        studentName: displayName,
        achievementTitle: activeTitleText,
        subtitle: presetSub,
        juzCompleted: kind === 'hifz' ? customJuz : undefined,
        riwayah: kind === 'hifz' ? riwayah : undefined,
        examScore: kind === 'exam' ? examScore : null,
        gradeLabel: kind === 'hifz' ? hifzGrade : examGrade,
        branchName,
        teacherName,
        completionDate,
        institutionName,
        certificateStyle: style,
      });
    }

    setDownloadedMsg(
      isOm
        ? `Waraqaan ragaa PDF (${issuedId}) buufameera.`
        : `Certified PDF (${issuedId}) downloaded.`
    );
    const policy = loadDriveBackupPolicy();
    if (policy.promptBackupOnCertificate && getWorkspaceAccessToken()) {
      setConfirmDrive(true);
    }
    setTimeout(() => setDownloadedMsg(''), 4000);
  };

  const handlePresetHifz = (id: string) => {
    setHifzPresetId(id);
    const preset = HIFZ_PRESETS.find((p) => p.id === id);
    if (preset) {
      setCustomJuz(preset.juz);
      setCustomHifzTitle(preset.title);
    }
  };

  const handlePresetExam = (id: string) => {
    setExamPresetId(id);
    const preset = EXAM_PRESETS.find((p) => p.id === id);
    if (preset) {
      setExamTitle(preset.title);
      setExamGrade(preset.gradeDefault);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
      {/* Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0B2545] font-bold text-lg sm:text-xl">
            <Award className="w-5 h-5 text-[#A68432]" />
            <span>
              {isOm
                ? 'Uumaa Waraqaa Ragaa PDF (Hifzii, Qormaata & Koorsii)'
                : 'Downloadable PDF Certificate Generator'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {isOm
              ? 'Barattoota Hifzii xumuraniif, qormaata xumuraa darbaniif fi koorsii xumuraniif PDF mirkanaa’e buufadhaa.'
              : 'Generate verified landscape A4 PDF certificates for Quran memorization milestones, final exams, or courses.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-[#0B2545] inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isOm ? 'Maxxansi' : 'Print'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#E5C97B]" />
            <span>{isOm ? 'PDF Buufadhu' : 'Download PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmDrive(true)}
            className="px-3.5 py-2 rounded-lg bg-[#C8A44D]/20 border border-[#C8A44D]/50 text-[#0B2545] text-xs font-semibold hover:bg-[#C8A44D]/30 inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap cursor-pointer"
          >
            <CloudUpload className="w-3.5 h-3.5 text-[#8A6D23]" />
            <span>{isOm ? 'Drive irra kuusi' : 'Backup to Drive'}</span>
          </button>
        </div>
      </div>

      {/* Certificate Type Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-[#F2F5F9] border border-slate-200 rounded-xl">
        {(
          [
            {
              id: 'hifz',
              om: 'Milkaa’ina Hifzii (Qur’aana)',
              en: 'Quran Memorization (Hifz)',
              icon: <BookOpenCheck className="w-4 h-4" />,
            },
            {
              id: 'exam',
              om: 'Qormaata Xumuraa',
              en: 'Final Exam Certificate',
              icon: <ScrollText className="w-4 h-4" />,
            },
            {
              id: 'course',
              om: 'Diipiloomaa Koorsii',
              en: 'Course Completion Diploma',
              icon: <GraduationCap className="w-4 h-4" />,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setKind(tab.id);
              if (tab.id === 'hifz') setStyle('hifz-gold');
              if (tab.id === 'exam') setStyle('diploma');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
              kind === tab.id
                ? 'bg-[#0B2545] text-[#E5C97B]'
                : 'text-slate-700 hover:bg-white hover:text-[#0B2545]'
            }`}
          >
            {tab.icon}
            <span>{isOm ? tab.om : tab.en}</span>
          </button>
        ))}
      </div>

      <ConfirmModal
        open={confirmDrive}
        title="Backup Certificate PDF to Google Drive?"
        description={`Upload "${displayName}" (${activeTitleText}) PDF to "Markaza Quraanaa Backups / Diploma Certificates" in your Google Drive?`}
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
            const { blob, fileName } = buildPdfBlob();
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

      {/* Common Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isOm ? 'Maqaa Barataa' : 'Student Full Name'}
          </label>
          <input
            type="text"
            maxLength={80}
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[40px]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {kind === 'exam'
              ? isOm
                ? 'Qormaataa / Barsiisaa'
                : 'Examiner / Instructor'
              : isOm
                ? 'Sheeka / Barsiisaa'
                : 'Supervising Teacher'}
          </label>
          <input
            type="text"
            maxLength={80}
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[40px]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isOm ? 'Damee' : 'Branch'}
          </label>
          <select
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[40px]"
          >
            {TENANT_BRANCHES.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isOm ? 'Guyyaa Kenniinsaa' : 'Issue Date'}
          </label>
          <input
            type="date"
            value={completionDate}
            onChange={(e) => setCompletionDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono min-h-[40px]"
          />
        </div>
      </div>

      {/* Mode-specific Controls */}
      {kind === 'hifz' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-xl bg-[#F2F5F9]/70 border border-slate-200">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Sadarkaa Milkaa’ina Hifzii' : 'Memorization Milestone'}
            </label>
            <select
              value={hifzPresetId}
              onChange={(e) => handlePresetHifz(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold min-h-[40px]"
            >
              {HIFZ_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.juz} Juz — {p.title.split('(')[0].trim()}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Juz’ii (1–30)' : 'Juz (1–30)'}
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={customJuz}
              onChange={(e) => setCustomJuz(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono min-h-[40px]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Riwaayaa' : 'Riwayah'}
            </label>
            <select
              value={riwayah}
              onChange={(e) => setRiwayah(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold min-h-[40px]"
            >
              <option value="Hafs 'an 'Asim">Hafs 'an 'Asim</option>
              <option value="Warsh 'an Nafi'">Warsh 'an Nafi'</option>
              <option value="Qaloon 'an Nafi'">Qaloon 'an Nafi'</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Qabxii Afaanii' : 'Oral Grade'}
            </label>
            <select
              value={hifzGrade}
              onChange={(e) => setHifzGrade(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold min-h-[40px]"
            >
              <option value="Mumtaz (Excellent)">Mumtaz (Excellent)</option>
              <option value="Jayyid Jiddan (Very Good)">Jayyid Jiddan (Very Good)</option>
              <option value="Jayyid (Good)">Jayyid (Good)</option>
            </select>
          </div>
          <div className="md:col-span-12">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Mata-duree Waraqaa Irratti Mul’atu' : 'Certificate Milestone Title'}
            </label>
            <input
              type="text"
              maxLength={100}
              value={customHifzTitle}
              onChange={(e) => setCustomHifzTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[40px]"
            />
          </div>
        </div>
      )}

      {kind === 'exam' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-xl bg-[#F2F5F9]/70 border border-slate-200">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Gosa Qormaata Xumuraa' : 'Final Exam Preset'}
            </label>
            <select
              value={examPresetId}
              onChange={(e) => handlePresetExam(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold min-h-[40px]"
            >
              {EXAM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Qabxii (%)' : 'Final Score (%)'}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={examScore}
              onChange={(e) => setExamScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono min-h-[40px]"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Sadarkaa Darbiinsaa' : 'Standing / Grade'}
            </label>
            <select
              value={examGrade}
              onChange={(e) => setExamGrade(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold min-h-[40px]"
            >
              <option value="Distinction (Mumtaz)">Distinction (Mumtaz)</option>
              <option value="Merit (Jayyid Jiddan)">Merit (Jayyid Jiddan)</option>
              <option value="Pass (Maqbul)">Pass (Maqbul)</option>
            </select>
          </div>
          <div className="md:col-span-12">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isOm ? 'Mata-duree Qormaataa' : 'Custom Exam Title'}
            </label>
            <input
              type="text"
              maxLength={100}
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[40px]"
            />
          </div>
        </div>
      )}

      {kind === 'course' && activeCourseStat && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F2F5F9]/70 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isOm ? 'Koorsii Filadhu' : 'Select Course'}
              </label>
              <select
                value={activeCourseStat.course.id}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[40px]"
              >
                {courseStats.map((s) => (
                  <option key={s.course.id} value={s.course.id}>
                    {isOm ? s.course.titleOm : s.course.titleEn} ({s.completedCount}/{s.totalLessons})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <div
                className={`w-full p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                  activeCourseStat.isComplete
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-[#F8F2E2]/80 border-[#C8A44D]/50 text-[#0B2545]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {activeCourseStat.isComplete ? (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 shrink-0 text-[#A68432]" />
                  )}
                  <span>
                    {activeCourseStat.completedCount}/{activeCourseStat.totalLessons}{' '}
                    {isOm ? 'barnoota xumurame' : 'lessons completed'}
                  </span>
                </span>
                {!activeCourseStat.isComplete && (
                  <button
                    type="button"
                    onClick={() => navigate('elearning')}
                    className="underline font-semibold cursor-pointer shrink-0"
                  >
                    {isOm ? 'Itti fufi' : 'Continue'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Design Style Picker */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-600 mr-1">
          {isOm ? 'Bifa Waraqaa:' : 'Template Style:'}
        </span>
        {(
          [
            { id: 'hifz-gold', label: isOm ? 'Warqee Hifzii' : 'Royal Navy & Gold' },
            { id: 'diploma', label: isOm ? 'Diipiloomaa' : 'Warm Diploma' },
            { id: 'classic', label: isOm ? 'Kilaasiik' : 'Classic White' },
          ] as const
        ).map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStyle(st.id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              style === st.id
                ? 'border-[#0B2545] bg-[#0B2545] text-[#E5C97B]'
                : 'border-slate-200 bg-white text-slate-600 hover:border-[#0B2545]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Live Printable Preview */}
      <div className="overflow-x-auto">
        <div
          className={`printable-diploma min-w-[680px] relative rounded-xl p-7 sm:p-10 text-center shadow-inner ${
            style === 'hifz-gold'
              ? 'bg-[#071A33] border-[4px] border-[#C8A44D]'
              : style === 'diploma'
                ? 'bg-[#F8F2E2] border-[6px] border-[#0B2545]'
                : 'bg-white border-[6px] border-[#0B2545]'
          }`}
        >
          <div
            className={`border-2 border-[#C8A44D] p-7 sm:p-9 space-y-4 relative ${
              style === 'hifz-gold' ? 'bg-[#FFFCF5]' : 'bg-white'
            }`}
          >
            <div className="inline-block px-6 py-1.5 bg-[#0B2545] text-[#E5C97B] text-xs font-bold tracking-[0.18em] uppercase border border-[#C8A44D]">
              {institutionName}
            </div>

            <p dir="rtl" lang="ar" className="font-mushaf text-2xl text-[#A68432]">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#0B2545]">
              {activeHeading}
            </h3>

            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-24 bg-[#C8A44D]" />
              <Award className="w-5 h-5 text-[#C8A44D]" />
              <span className="h-px w-24 bg-[#C8A44D]" />
            </div>

            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
              {kind === 'hifz'
                ? isOm
                  ? 'Kabajaa fi ragaan kun kan kennamuuf'
                  : 'This is proudly awarded to certify that'
                : isOm
                  ? 'Kuni ragaa kabajaa ta’ee kan kennamuuf'
                  : 'This certifies with distinction that'}
            </p>

            <p className="font-display italic font-bold text-3xl sm:text-4xl text-[#071A33] border-b-2 border-[#C8A44D]/70 inline-block px-8 pb-1.5">
              {displayName}
            </p>

            <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              {kind === 'hifz'
                ? isOm
                  ? 'Qur’aana Kabajamaa Tajwiida sirrii waliin qomatti qabachuun qormaata afaanii milkaa’inaan darbuu isaanii:'
                  : 'has memorized, recited with proper Tajweed, and passed oral verification for:'
                : kind === 'exam'
                  ? isOm
                    ? 'qormaata xumuraa armaan gadii qabxii ol’aanaan xumuruu isaanii:'
                    : 'has successfully completed and passed the official final assessment for:'
                  : isOm
                    ? 'ulaagaalee barnootaa hunda milkaa’inaan xumuruun koorsii:'
                    : 'has successfully completed the prescribed curriculum and course:'}
            </p>

            <p className="text-xl sm:text-2xl font-bold text-[#0B2545]">{activeTitleText}</p>

            {activeSubtitleLine && (
              <p className="inline-block px-4 py-1.5 rounded-lg bg-[#F2F5F9] border border-[#C8A44D]/60 text-xs font-bold text-[#0B2545] tabular-nums">
                {activeSubtitleLine}
              </p>
            )}

            <div className="pt-6 grid grid-cols-3 items-end gap-4">
              <div className="space-y-1">
                <div className="h-px bg-[#0B2545]/70 mx-4" />
                <p className="text-xs font-bold text-slate-800">{teacherName || 'Academic Office'}</p>
                <p className="text-[11px] text-slate-500">
                  {kind === 'hifz'
                    ? 'Supervising Hafiz / Teacher'
                    : kind === 'exam'
                      ? 'Examination Board'
                      : 'Authorized Instructor'}
                </p>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-[#0B2545] border-2 border-[#C8A44D] flex flex-col items-center justify-center text-[#E5C97B] shadow-md">
                  <span className="text-[8px] font-bold tracking-wider">
                    {kind === 'hifz' ? 'HIFZ' : kind === 'exam' ? 'EXAM' : 'CERTIFIED'}
                  </span>
                  <span className="text-[7px] opacity-85">VERIFIED</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-px bg-[#0B2545]/70 mx-4" />
                <p className="text-xs font-bold text-slate-800 tabular-nums">{completionDate}</p>
                <p className="text-[11px] text-slate-500">Date Issued</p>
              </div>
            </div>

            <p className="pt-3 text-[10px] text-slate-500 font-mono tabular-nums tracking-wide">
              Certificate ID: {certId} · {institutionName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
