import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Flag,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Language } from '../types';

export interface ExamQuestion {
  id: string;
  category: 'Tajweed' | 'Hifz' | 'Tafsir' | 'Fiqh' | 'Aqeedah' | 'Seerah';
  question: string;
  arabicPrompt?: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation?: string;
}

const DEFAULT_QUESTION_BANK: ExamQuestion[] = [
  {
    id: 'q-tj-1',
    category: 'Tajweed',
    question: 'What is the ruling when Noon Sakinah (نْ) is followed by the letter Ba (ب)?',
    arabicPrompt: 'مِنْ بَعْدِ',
    options: ['Izhar', 'Idgham', 'Iqlab', 'Ikhfa'],
    correctIndex: 2,
    explanation: 'Iqlab converts Noon Sakinah or Tanween into a hidden Meem sound with Ghunnah before Ba.',
  },
  {
    id: 'q-tj-2',
    category: 'Tajweed',
    question: 'How many letters belong to Qalqalah (echoing articulation)?',
    arabicPrompt: 'قُطْبُ جَدٍّ',
    options: ['4 letters', '5 letters', '6 letters', '7 letters'],
    correctIndex: 1,
    explanation: 'The 5 Qalqalah letters are Qaf, Taa, Baa, Jeem, and Daal (قطب جد).',
  },
  {
    id: 'q-tj-3',
    category: 'Tajweed',
    question: 'Which letters are known as the Throat Letters (Huruf al-Halq) for Izhar?',
    arabicPrompt: 'ء هـ ع ح غ خ',
    options: ['6 letters', '4 letters', '15 letters', '5 letters'],
    correctIndex: 0,
    explanation: 'Izhar Halqi applies when Noon Sakinah or Tanween precedes any of the 6 throat letters.',
  },
  {
    id: 'q-hz-1',
    category: 'Hifz',
    question: 'In traditional Hifz methodology, what does "Sabaq" refer to?',
    options: [
      'New daily memorization lesson',
      'Long-term revision from older Juz',
      'Weekly exam score',
      'Arabic grammar homework',
    ],
    correctIndex: 0,
    explanation: 'Sabaq is the new portion memorized today; Sabqi is recent revision; Manzil is older revision.',
  },
  {
    id: 'q-hz-2',
    category: 'Hifz',
    question: 'Which Surah is commonly called "The Heart of the Quran" in Islamic tradition and has 83 ayahs?',
    arabicPrompt: 'يس',
    options: ['Surah Al-Mulk', 'Surah Ya-Sin', 'Surah Al-Kahf', 'Surah Ar-Rahman'],
    correctIndex: 1,
    explanation: 'Surah Ya-Sin (Surah 36) contains 83 ayahs.',
  },
  {
    id: 'q-hz-3',
    category: 'Hifz',
    question: 'How many ayahs are in Surah Al-Fatihah?',
    arabicPrompt: 'سورة الفاتحة',
    options: ['5 ayahs', '6 ayahs', '7 ayahs', '8 ayahs'],
    correctIndex: 2,
    explanation: 'Surah Al-Fatihah has 7 ayahs (As-Sab’ al-Mathani).',
  },
  {
    id: 'q-fq-1',
    category: 'Fiqh',
    question: 'How many obligatory acts (fard) are mentioned in Surah Al-Ma’idah 5:6 for Wudu?',
    options: ['3 obligatory acts', '4 obligatory acts', '6 obligatory acts', '2 obligatory acts'],
    correctIndex: 1,
    explanation: 'Washing the face, arms to elbows, wiping the head, and washing feet to ankles.',
  },
  {
    id: 'q-sr-1',
    category: 'Seerah',
    question: 'In which city was Prophet Muhammad (ﷺ) born?',
    options: ['Madinah', 'Taif', 'Makkah', 'Jerusalem'],
    correctIndex: 2,
    explanation: 'Prophet Muhammad (ﷺ) was born in Makkah in the Year of the Elephant.',
  },
];

const BANK_KEY = 'markaza_exam_question_bank_v1';
const CATEGORIES: ExamQuestion['category'][] = [
  'Tajweed',
  'Hifz',
  'Tafsir',
  'Fiqh',
  'Aqeedah',
  'Seerah',
];

function parseBulkQuestions(raw: string): { valid: ExamQuestion[]; errors: string[] } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: [], errors: ['No content provided.'] };

  const valid: ExamQuestion[] = [];
  const errors: string[] = [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      list.forEach((item, i) => {
        if (!item?.question || !Array.isArray(item?.options) || item.options.length < 4) {
          errors.push(`Row ${i + 1}: Needs question and 4 options.`);
          return;
        }
        const cat = CATEGORIES.includes(item.category) ? item.category : 'Tajweed';
        const correctIndex = Math.min(3, Math.max(0, Number(item.correctIndex) || 0));
        valid.push({
          id: `imp-${Date.now()}-${i}`,
          category: cat,
          question: String(item.question).trim(),
          arabicPrompt: item.arabicPrompt ? String(item.arabicPrompt).trim() : undefined,
          options: [
            String(item.options[0]),
            String(item.options[1]),
            String(item.options[2]),
            String(item.options[3]),
          ],
          correctIndex,
          explanation: item.explanation ? String(item.explanation).trim() : undefined,
        });
      });
      return { valid, errors };
    } catch {
      errors.push('Invalid JSON format.');
      return { valid: [], errors };
    }
  }

  // CSV format: category,question,optA,optB,optC,optD,correctIndex(0-3 or A-D),explanation
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  lines.forEach((line, idx) => {
    if (idx === 0 && line.toLowerCase().startsWith('category,')) return;
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 7) {
      errors.push(`Line ${idx + 1}: Expected at least 7 comma-separated columns.`);
      return;
    }
    const rawCat = cols[0];
    const cat = CATEGORIES.find((c) => c.toLowerCase() === rawCat.toLowerCase()) || 'Tajweed';
    const rawCorrect = cols[6].toUpperCase();
    const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
    const correctIndex =
      rawCorrect in letterMap
        ? letterMap[rawCorrect]
        : Math.min(3, Math.max(0, Number(rawCorrect) || 0));
    valid.push({
      id: `csv-${Date.now()}-${idx}`,
      category: cat,
      question: cols[1],
      options: [cols[2], cols[3], cols[4], cols[5]],
      correctIndex,
      explanation: cols[7] || undefined,
    });
  });

  return { valid, errors };
}

export const ExamAndQuizSuite: React.FC<{
  lang: Language;
  onScoreSaved?: (scorePct: number) => void;
}> = ({ lang, onScoreSaved }) => {
  const [subTab, setSubTab] = useState<'quiz' | 'runner' | 'bank' | 'settings'>('quiz');
  const [questions, setQuestions] = useState<ExamQuestion[]>(() => {
    try {
      const saved = localStorage.getItem(BANK_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ExamQuestion[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_QUESTION_BANK;
  });

  // Assessment & Anti-Phish config
  const [antiPhishOn, setAntiPhishOn] = useState(true);
  const [durationMin, setDurationMin] = useState(10);
  const [passMark, setPassMark] = useState(70);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [verificationCode, setVerificationCode] = useState('AFQ-2026-VERIFY');

  // Quick Quiz state
  const [quizFilter, setQuizFilter] = useState<'All' | 'Tajweed' | 'Hifz'>('All');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Exam Runner state
  const [examState, setExamState] = useState<'ready' | 'running' | 'finished'>('ready');
  const [runnerQuestions, setRunnerQuestions] = useState<ExamQuestion[]>([]);
  const [runnerIdx, setRunnerIdx] = useState(0);
  const [runnerAnswers, setRunnerAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [timeLeftSec, setTimeLeftSec] = useState(600);
  const [violationCount, setViolationCount] = useState(0);
  const [violationMsg, setViolationMsg] = useState('');

  // Question Bank & Bulk Import
  const [bankFilter, setBankFilter] = useState<'All' | ExamQuestion['category']>('All');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState<{ count: number; errors: string[] } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newQ, setNewQ] = useState({
    category: 'Tajweed' as ExamQuestion['category'],
    question: '',
    arabicPrompt: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    explanation: '',
  });

  const examAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BANK_KEY, JSON.stringify(questions));
    } catch {
      // ignore storage errors
    }
  }, [questions]);

  // Exam countdown timer
  useEffect(() => {
    if (examState !== 'running') return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setExamState('finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [examState]);

  // Anti-Phish / Integrity Shield tab-switch detection
  useEffect(() => {
    if (examState !== 'running' || !antiPhishOn) return;
    const handleVisibility = () => {
      if (document.hidden) {
        setViolationCount((c) => c + 1);
        setViolationMsg('Window switch detected while Anti-Phish Integrity Shield is active.');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [examState, antiPhishOn]);

  const quizPool = useMemo(() => {
    if (quizFilter === 'All') return questions.filter((q) => q.category === 'Tajweed' || q.category === 'Hifz');
    return questions.filter((q) => q.category === quizFilter);
  }, [questions, quizFilter]);

  const quizCorrect = quizPool.filter((q) => quizAnswers[q.id] === q.correctIndex).length;
  const quizPct = quizPool.length > 0 ? Math.round((quizCorrect / quizPool.length) * 100) : 0;

  const filteredBank = useMemo(() => {
    if (bankFilter === 'All') return questions;
    return questions.filter((q) => q.category === bankFilter);
  }, [questions, bankFilter]);

  const startExam = () => {
    const pool = [...questions];
    if (shuffleQuestions) {
      pool.sort(() => Math.random() - 0.5);
    }
    setRunnerQuestions(pool);
    setRunnerIdx(0);
    setRunnerAnswers({});
    setFlaggedIds(new Set());
    setViolationCount(0);
    setViolationMsg('');
    setTimeLeftSec(durationMin * 60);
    setExamState('running');
  };

  const runnerCorrect = runnerQuestions.filter((q) => runnerAnswers[q.id] === q.correctIndex).length;
  const runnerPct =
    runnerQuestions.length > 0 ? Math.round((runnerCorrect / runnerQuestions.length) * 100) : 0;

  const handleBulkImport = () => {
    const result = parseBulkQuestions(bulkText);
    if (result.valid.length > 0) {
      setQuestions((prev) => [...prev, ...result.valid]);
    }
    setBulkFeedback({ count: result.valid.length, errors: result.errors });
  };

  const handleBulkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBulkText(String(reader.result || ''));
      setBulkFeedback(null);
    };
    reader.readAsText(file);
  };

  const downloadCsvTemplate = () => {
    const sample = [
      'category,question,optA,optB,optC,optD,correctIndex,explanation',
      'Tajweed,"How many letters are in Idgham with Ghunnah?",2,4,5,6,1,"The letters of Yanmu (ي ن م و)"',
      'Hifz,"Which Surah contains Ayat al-Kursi?",Al-Fatihah,Al-Baqarah,Al-Imran,An-Nisa,1,"Surah Al-Baqarah verse 255"',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exam_questions_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportBankJson = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'markaza_question_bank.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddManualQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.question.trim() || !newQ.opt0.trim() || !newQ.opt1.trim()) return;
    const item: ExamQuestion = {
      id: `q-${Date.now()}`,
      category: newQ.category,
      question: newQ.question.trim(),
      arabicPrompt: newQ.arabicPrompt.trim() || undefined,
      options: [newQ.opt0.trim(), newQ.opt1.trim(), newQ.opt2.trim() || 'Option C', newQ.opt3.trim() || 'Option D'],
      correctIndex: newQ.correctIndex,
      explanation: newQ.explanation.trim() || undefined,
    };
    setQuestions((prev) => [item, ...prev]);
    setNewQ({
      category: 'Tajweed',
      question: '',
      arabicPrompt: '',
      opt0: '',
      opt1: '',
      opt2: '',
      opt3: '',
      correctIndex: 0,
      explanation: '',
    });
    setShowAddForm(false);
  };

  const currentQ = runnerQuestions[runnerIdx];
  const minsLeft = String(Math.floor(timeLeftSec / 60)).padStart(2, '0');
  const secsLeft = String(timeLeftSec % 60).padStart(2, '0');

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Header bar */}
      <div className="p-5 sm:p-6 bg-[#0B2545] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C8A44D]/40">
        <div>
          <p className="text-xs font-semibold text-[#E5C97B]">
            {lang === 'om' ? 'Qormaata Online fi Madaallii' : 'Assessment & Online Exam Suite'}
          </p>
          <h2 className="font-display text-2xl font-bold text-white mt-0.5">
            {lang === 'om' ? 'Tajwiida, Hifzii fi Bankii Gaaffilee' : 'Tajweed, Hifz Quiz & Exam Runner'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAntiPhishOn((v) => !v)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
              antiPhishOn
                ? 'bg-emerald-600/90 border-emerald-400 text-white'
                : 'bg-white/10 border-white/25 text-blue-100 hover:bg-white/20'
            }`}
          >
            {antiPhishOn ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            <span>Anti-Phish Shield: {antiPhishOn ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBulkFeedback(null);
              setShowBulkModal(true);
            }}
            className="px-3.5 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E5C97B] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Bulk Import Questions</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="px-5 pt-4 border-b border-slate-200 bg-[#F2F5F9]/70 flex flex-wrap gap-1">
        {(
          [
            { id: 'quiz', label: 'Tajweed & Hifz Quiz' },
            { id: 'runner', label: 'Exam Runner' },
            { id: 'bank', label: `Question Bank (${questions.length})` },
            { id: 'settings', label: 'Assessment & Anti-Phish' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'border-[#0B2545] text-[#0B2545] bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-[#0B2545]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-6">
        {/* 1. Interactive Tajweed & Hifz Quick Quiz */}
        {subTab === 'quiz' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-[#F2F5F9] rounded-lg gap-1">
                {(['All', 'Tajweed', 'Hifz'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setQuizFilter(f);
                      setQuizSubmitted(false);
                      setQuizAnswers({});
                    }}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      quizFilter === f ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              {quizSubmitted && (
                <p className="text-sm font-bold text-[#0B2545] tabular-nums">
                  Instant Score: {quizCorrect}/{quizPool.length} ({quizPct}%)
                </p>
              )}
            </div>

            <div className="space-y-4">
              {quizPool.map((q, idx) => {
                const picked = quizAnswers[q.id];
                return (
                  <div key={q.id} className="p-5 rounded-xl border border-slate-200 bg-[#F2F5F9]/40 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#0B2545]">
                        <span className="font-mono text-[#A68432] mr-2 tabular-nums">
                          {idx + 1}.
                        </span>
                        {q.question}
                      </p>
                      <span className="text-xs text-slate-500">{q.category}</span>
                    </div>
                    {q.arabicPrompt && (
                      <p dir="rtl" lang="ar" className="font-arabic text-2xl text-[#0B2545] text-right">
                        {q.arabicPrompt}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oi) => {
                        const isPicked = picked === oi;
                        const isCorrect = q.correctIndex === oi;
                        let style = 'border-slate-200 bg-white text-slate-800 hover:border-[#0B2545]';
                        if (quizSubmitted) {
                          if (isCorrect) style = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                          else if (isPicked) style = 'border-rose-500 bg-rose-50 text-rose-900';
                        } else if (isPicked) {
                          style = 'border-[#0B2545] bg-[#0B2545] text-white';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${style}`}
                          >
                            <span className="font-mono text-xs mr-2 opacity-70">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && q.explanation && (
                      <p className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                        <strong className="text-[#0B2545]">Explanation:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!quizSubmitted ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuizSubmitted(true);
                    onScoreSaved?.(quizPct);
                  }}
                  className="px-6 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#071A33] cursor-pointer"
                >
                  Check Answers &amp; Score
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuizSubmitted(false);
                    setQuizAnswers({});
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake Quiz</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 2. Timed Exam Runner */}
        {subTab === 'runner' && (
          <div
            ref={examAreaRef}
            onCopy={(e) => {
              if (antiPhishOn && examState === 'running') {
                e.preventDefault();
                setViolationCount((c) => c + 1);
                setViolationMsg('Copy blocked by Anti-Phish Integrity Shield.');
              }
            }}
            onContextMenu={(e) => {
              if (antiPhishOn && examState === 'running') {
                e.preventDefault();
              }
            }}
          >
            {examState === 'ready' && (
              <div className="max-w-2xl mx-auto text-center space-y-5 py-6">
                <div className="w-14 h-14 rounded-2xl bg-[#0B2545] text-[#E5C97B] flex items-center justify-center mx-auto">
                  <ClipboardList className="w-7 h-7" />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#0B2545]">
                  Official Online Exam Runner
                </h3>
                <p className="text-sm text-slate-600">
                  {questions.length} questions · {durationMin} minutes · Pass mark: {passMark}%
                </p>
                {antiPhishOn && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 text-left space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      Anti-Phish Verification Active — Code: <span className="font-mono">{verificationCode}</span>
                    </p>
                    <p>
                      Always verify you are on the official Markaza portal URL before entering answers.
                      Tab switching and copy actions are monitored during the exam.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={startExam}
                  disabled={questions.length === 0}
                  className="px-7 py-3 rounded-xl bg-[#0B2545] text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-[#071A33] cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Start Timed Exam</span>
                </button>
              </div>
            )}

            {examState === 'running' && currentQ && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#F2F5F9] border border-slate-200">
                    <span className="text-xs font-semibold text-[#0B2545] tabular-nums">
                      Question {runnerIdx + 1} of {runnerQuestions.length} · {currentQ.category}
                    </span>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#0B2545] inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#A68432]" />
                      {minsLeft}:{secsLeft}
                    </span>
                  </div>

                  {antiPhishOn && violationCount > 0 && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        <strong>Integrity Alert ({violationCount}):</strong> {violationMsg}
                      </span>
                    </div>
                  )}

                  <div className="p-6 rounded-xl border border-slate-200 bg-white space-y-4">
                    <p className="text-base font-semibold text-[#0B2545] leading-relaxed">
                      {currentQ.question}
                    </p>
                    {currentQ.arabicPrompt && (
                      <p dir="rtl" lang="ar" className="font-arabic text-3xl text-[#0B2545] text-right">
                        {currentQ.arabicPrompt}
                      </p>
                    )}
                    <div className="space-y-2.5">
                      {currentQ.options.map((opt, oi) => {
                        const selected = runnerAnswers[currentQ.id] === oi;
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() =>
                              setRunnerAnswers((prev) => ({ ...prev, [currentQ.id]: oi }))
                            }
                            className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#0B2545] border-[#0B2545] text-white'
                                : 'bg-[#F2F5F9]/60 border-slate-200 text-slate-800 hover:border-[#0B2545]'
                            }`}
                          >
                            <span className="font-mono text-xs mr-2 opacity-75">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(currentQ.id)) next.delete(currentQ.id);
                          else next.add(currentQ.id);
                          return next;
                        })
                      }
                      className={`px-3.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        flaggedIds.has(currentQ.id)
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>{flaggedIds.has(currentQ.id) ? 'Flagged' : 'Flag for Review'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={runnerIdx <= 0}
                        onClick={() => setRunnerIdx((i) => i - 1)}
                        className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B2545] disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      {runnerIdx < runnerQuestions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setRunnerIdx((i) => i + 1)}
                          className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
                        >
                          Next
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setExamState('finished');
                            onScoreSaved?.(runnerPct);
                          }}
                          className="px-5 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold cursor-pointer"
                        >
                          Submit Exam
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Question navigator */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="p-4 rounded-xl bg-[#F2F5F9] border border-slate-200 space-y-3">
                    <h4 className="text-xs font-bold text-[#0B2545]">Question Navigator</h4>
                    <div className="grid grid-cols-5 gap-2">
                      {runnerQuestions.map((q, idx) => {
                        const answered = runnerAnswers[q.id] !== undefined;
                        const flagged = flaggedIds.has(q.id);
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => setRunnerIdx(idx)}
                            className={`h-9 rounded-lg text-xs font-mono tabular-nums font-bold border cursor-pointer ${
                              idx === runnerIdx
                                ? 'bg-[#0B2545] border-[#0B2545] text-[#E5C97B]'
                                : flagged
                                  ? 'bg-amber-100 border-amber-400 text-amber-900'
                                  : answered
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                    : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExamState('finished');
                        onScoreSaved?.(runnerPct);
                      }}
                      className="w-full py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold cursor-pointer"
                    >
                      Finish &amp; Grade Now
                    </button>
                  </div>
                </div>
              </div>
            )}

            {examState === 'finished' && (
              <div className="space-y-6">
                <div className="p-6 rounded-xl pattern-royal text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#E5C97B]">Exam Graded</p>
                    <h3 className="font-display text-3xl font-bold tabular-nums mt-1">
                      {runnerPct}% ({runnerCorrect}/{runnerQuestions.length})
                    </h3>
                    <p className="text-sm text-blue-100/85 mt-1">
                      Status: {runnerPct >= passMark ? 'Passed' : 'Needs Review'} · Pass Mark:{' '}
                      {passMark}% · Integrity Alerts: {violationCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startExam}
                    className="px-5 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Run Again</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {runnerQuestions.map((q, idx) => {
                    const correct = runnerAnswers[q.id] === q.correctIndex;
                    return (
                      <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-[#F2F5F9]/40 text-sm space-y-1">
                        <p className="font-semibold text-[#0B2545] flex items-center gap-2">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${correct ? 'text-emerald-600' : 'text-rose-600'}`}
                          />
                          <span>
                            {idx + 1}. {q.question}
                          </span>
                        </p>
                        <p className="text-xs text-slate-600 pl-6">
                          Correct Answer: <strong>{q.options[q.correctIndex]}</strong>
                          {runnerAnswers[q.id] !== undefined && !correct
                            ? ` · Your Answer: ${q.options[runnerAnswers[q.id]]}`
                            : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Question Bank */}
        {subTab === 'bank' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBankFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      bankFilter === cat
                        ? 'bg-[#0B2545] text-white'
                        : 'bg-[#F2F5F9] text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="px-3.5 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>
                <button
                  type="button"
                  onClick={exportBankJson}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-[#0B2545] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddManualQuestion}
                className="p-5 rounded-xl bg-[#F2F5F9] border border-slate-200 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={newQ.category}
                    onChange={(e) =>
                      setNewQ((p) => ({ ...p, category: e.target.value as ExamQuestion['category'] }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={newQ.question}
                    onChange={(e) => setNewQ((p) => ({ ...p, question: e.target.value }))}
                    placeholder="Question text..."
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newQ.opt0}
                    onChange={(e) => setNewQ((p) => ({ ...p, opt0: e.target.value }))}
                    placeholder="Option A"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newQ.opt1}
                    onChange={(e) => setNewQ((p) => ({ ...p, opt1: e.target.value }))}
                    placeholder="Option B"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="text"
                    value={newQ.opt2}
                    onChange={(e) => setNewQ((p) => ({ ...p, opt2: e.target.value }))}
                    placeholder="Option C"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="text"
                    value={newQ.opt3}
                    onChange={(e) => setNewQ((p) => ({ ...p, opt3: e.target.value }))}
                    placeholder="Option D"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={newQ.correctIndex}
                    onChange={(e) => setNewQ((p) => ({ ...p, correctIndex: Number(e.target.value) }))}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value={0}>Correct: A</option>
                    <option value={1}>Correct: B</option>
                    <option value={2}>Correct: C</option>
                    <option value={3}>Correct: D</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold cursor-pointer"
                  >
                    Save to Bank
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {filteredBank.map((q) => (
                <div key={q.id} className="p-4 bg-white flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#A68432] font-semibold">{q.category}</p>
                    <p className="text-sm font-semibold text-[#0B2545]">{q.question}</p>
                    <p className="text-xs text-slate-500">
                      Answer: {q.options[q.correctIndex]}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete question"
                    onClick={() => setQuestions((prev) => prev.filter((item) => item.id !== q.id))}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Assessment & Anti-Phish Settings */}
        {subTab === 'settings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-[#0B2545]">Assessment Configuration</h3>
              <div>
                <label htmlFor="exam-duration" className="block text-xs font-semibold text-slate-700 mb-1">
                  Exam Duration (minutes)
                </label>
                <input
                  id="exam-duration"
                  type="number"
                  min={1}
                  max={180}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Math.max(1, Number(e.target.value) || 10))}
                  className="w-32 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="exam-passmark" className="block text-xs font-semibold text-slate-700 mb-1">
                  Passing Score (%)
                </label>
                <input
                  id="exam-passmark"
                  type="number"
                  min={10}
                  max={100}
                  value={passMark}
                  onChange={(e) => setPassMark(Math.min(100, Math.max(10, Number(e.target.value) || 70)))}
                  className="w-32 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="accent-[#0B2545]"
                />
                <span>Shuffle question order in Exam Runner</span>
              </label>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 bg-[#F2F5F9]/60 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#0B2545]">Anti-Phish &amp; Integrity Shield</h3>
                <button
                  type="button"
                  onClick={() => setAntiPhishOn((v) => !v)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    antiPhishOn ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-800'
                  }`}
                >
                  {antiPhishOn ? 'ON' : 'OFF'}
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                When enabled, students see a verified session code before entering the exam, tab switches are logged, and copy/context-menu shortcuts are restricted during the timed run.
              </p>
              <div>
                <label htmlFor="anti-phish-code" className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Verification Code
                </label>
                <input
                  id="anti-phish-code"
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Exam Question Import Modal */}
      {showBulkModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowBulkModal(false)}
        >
          <div
            className="max-w-2xl w-full bg-white rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0B2545]">
                  Bulk Exam Question Import
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Upload or paste CSV (`category,question,optA,optB,optC,optD,correctIndex,explanation`) or JSON array.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close bulk import dialog"
                onClick={() => setShowBulkModal(false)}
                className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3.5 py-2 rounded-lg bg-[#F2F5F9] border border-slate-300 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-200">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose CSV / JSON File</span>
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={handleBulkFile}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV Template</span>
              </button>
            </div>

            <textarea
              rows={8}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setBulkFeedback(null);
              }}
              placeholder="Paste CSV lines or JSON question array here..."
              className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs focus:border-[#0B2545] focus:outline-none"
            />

            {bulkFeedback && (
              <div className="p-3 rounded-lg bg-[#F2F5F9] border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-emerald-700">
                  Imported {bulkFeedback.count} question(s) into the Question Bank.
                </p>
                {bulkFeedback.errors.map((err, i) => (
                  <p key={i} className="text-rose-700">
                    {err}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                className="px-5 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold cursor-pointer hover:bg-[#071A33]"
              >
                Import Questions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
