export type DailyQuizCategory = 'tajweed' | 'makharij' | 'madd' | 'quran';

export interface DailyQuizQuestion {
  id: string;
  category: DailyQuizCategory;
  difficulty: 'easy' | 'medium' | 'hard';
  arabicExample?: string;
  audioRef?: { surah: number; ayah: number };
  questionOm: string;
  questionEn: string;
  optionsOm: [string, string, string, string];
  optionsEn: [string, string, string, string];
  correctIndex: number;
  explanationOm: string;
  explanationEn: string;
}

export const DAILY_QUIZ_CATEGORY_LABELS: Record<
  DailyQuizCategory,
  { om: string; en: string }
> = {
  tajweed: { om: 'Seera Tajwiidaa', en: 'Tajweed Rules' },
  makharij: { om: 'Makharija & Sifaat', en: 'Makharij & Sifaat' },
  madd: { om: 'Seera Maddii', en: 'Madd & Elongation' },
  quran: { om: 'Qur’aana & Hifzii', en: 'Quran & Hifz' },
};

export const DAILY_QUIZ_BANK: DailyQuizQuestion[] = [
  {
    id: 'dq-tj-1',
    category: 'tajweed',
    difficulty: 'easy',
    arabicExample: 'مِنْ بَعْدِ',
    audioRef: { surah: 2, ayah: 27 },
    questionOm: 'Nuuniin Sakinah (نْ) qubee Ba (ب) yeroo hordoftu seerri Tajwiidaa maal jedhama?',
    questionEn: 'What is the Tajweed ruling when Noon Sakinah (نْ) is followed by Ba (ب)?',
    optionsOm: ['Izhaar', 'Idghaam', 'Iqlaab', 'Ikhfaa'],
    optionsEn: ['Izhar', 'Idgham', 'Iqlab', 'Ikhfa'],
    correctIndex: 2,
    explanationOm: 'Iqlaab jechuun Nuunii Sakinah ykn Tanwiin gara Miimii dhokataatti Ghunnaa waliin jijjiiruu dha.',
    explanationEn: 'Iqlab turns Noon Sakinah or Tanween into a soft hidden Meem sound accompanied by Ghunnah before Ba.',
  },
  {
    id: 'dq-tj-2',
    category: 'tajweed',
    difficulty: 'easy',
    arabicExample: 'قُطْبُ جَدٍّ',
    audioRef: { surah: 112, ayah: 1 },
    questionOm: 'Qubeewwan Qalqalah (sagalee deebitee dhageessifamtu) meeqa?',
    questionEn: 'How many letters belong to Qalqalah (echoing articulation)?',
    optionsOm: ['Qubee 4', 'Qubee 5', 'Qubee 6', 'Qubee 7'],
    optionsEn: ['4 letters', '5 letters', '6 letters', '7 letters'],
    correctIndex: 1,
    explanationOm: 'Qubeewwan Qalqalah shan: ق ط ب ج د (Qutbu Jaddin).',
    explanationEn: 'The 5 Qalqalah letters are Qaf, Taa, Baa, Jeem, and Daal (قُطْبُ جَدٍّ).',
  },
  {
    id: 'dq-tj-3',
    category: 'tajweed',
    difficulty: 'medium',
    arabicExample: 'مِنْ يَعْمَلْ',
    audioRef: { surah: 99, ayah: 7 },
    questionOm: 'Nuuniin Sakinah qubeewwan “يَرْمَلُونَ” keessaa tokko yeroo hordoftu seerri maal jedhama?',
    questionEn: 'Which rule applies when Noon Sakinah is followed by any letter in يَرْمَلُونَ?',
    optionsOm: ['Izhaar Halqii', 'Idghaam', 'Iqlaab', 'Ikhfaa Shafawii'],
    optionsEn: ['Izhar Halqi', 'Idgham', 'Iqlab', 'Ikhfa Shafawi'],
    correctIndex: 1,
    explanationOm: 'Idghaam jechuun qubee duraa isa itti aanu waliin makuu dha (Ghunnaa waliin: ي ن م و, Ghunnaa malee: ل ر).',
    explanationEn: 'Idgham merges Noon Sakinah/Tanween into the following letter: with Ghunnah for ي ن م و, and without Ghunnah for ل ر.',
  },
  {
    id: 'dq-tj-4',
    category: 'tajweed',
    difficulty: 'easy',
    arabicExample: 'لَهُمْ بِهِ',
    questionOm: 'Miimiin Sakinah (مْ) qubee Ba (ب) yeroo hordoftu maal hojjenna?',
    questionEn: 'What is the ruling when Meem Sakinah (مْ) is followed by Ba (ب)?',
    optionsOm: ['Izhaar Shafawii', 'Idghaam Shafawii', 'Ikhfaa Shafawii', 'Iqlaab'],
    optionsEn: ['Izhar Shafawi', 'Idgham Shafawi', 'Ikhfa Shafawi', 'Iqlab'],
    correctIndex: 2,
    explanationOm: 'Ikhfaa Shafawii keessatti Miimii hidhii irratti dhoksinee Ghunnaa harakaat 2 dubbifna.',
    explanationEn: 'Ikhfa Shafawi lightly conceals the Meem at the lips with 2 counts of Ghunnah before Ba.',
  },
  {
    id: 'dq-tj-5',
    category: 'tajweed',
    difficulty: 'medium',
    arabicExample: 'إِنَّا أَعْطَيْنَاكَ',
    audioRef: { surah: 108, ayah: 1 },
    questionOm: 'Nuun ykn Miim Shaddaa qabdu (نّ / مّ) yeroo arginu Ghunnaa meeqa turra?',
    questionEn: 'For how many counts is Ghunnah held on Noon or Meem with Shaddah (نّ / مّ)?',
    optionsOm: ['Harakaat 1', 'Harakaat 2', 'Harakaat 4', 'Harakaat 6'],
    optionsEn: ['1 count', '2 counts', '4 counts', '6 counts'],
    correctIndex: 1,
    explanationOm: 'Noon fi Miim Mushaddadah yeroo hundaa Ghunnaa guutuu harakaat 2 turuutu dirqama.',
    explanationEn: 'Noon and Meem with a Shaddah always carry the fullest level of Ghunnah held for approximately 2 counts.',
  },
  {
    id: 'dq-tj-6',
    category: 'tajweed',
    difficulty: 'hard',
    arabicExample: 'مِنْ رَبِّهِمْ',
    audioRef: { surah: 2, ayah: 5 },
    questionOm: '“مِنْ رَبِّهِمْ” keessatti seerri kamtu argama?',
    questionEn: 'Which Tajweed rule occurs in “مِنْ رَبِّهِمْ”?',
    optionsOm: ['Idghaam Ghunnaa waliin', 'Idghaam Ghunnaa malee', 'Ikhfaa Haqiiqii', 'Izhaar'],
    optionsEn: ['Idgham with Ghunnah', 'Idgham without Ghunnah', 'Ikhfa Haqiqi', 'Izhar'],
    correctIndex: 1,
    explanationOm: 'Qubeewwan Lam (ل) fi Ra (ر) Idghaam Bila Ghunnah (Ghunnaa malee) ta’u.',
    explanationEn: 'Lam (ل) and Ra (ر) trigger Idgham Bila Ghunnah — merging completely without nasalization.',
  },
  {
    id: 'dq-mk-1',
    category: 'makharij',
    difficulty: 'easy',
    arabicExample: 'ء هـ ع ح غ خ',
    questionOm: 'Qubeewwan Izhaar Halqii (ء هـ ع ح غ خ) eessaa bahu?',
    questionEn: 'From which articulation area do the 6 Izhar Halqi letters originate?',
    optionsOm: ['Hidhii (Ash-Shafataan)', 'Qoonqoo (Al-Halq)', 'Arraba (Al-Lisaan)', 'Funyaan (Al-Khayshoom)'],
    optionsEn: ['The lips (Ash-Shafatan)', 'The throat (Al-Halq)', 'The tongue (Al-Lisan)', 'The nasal passage (Al-Khayshum)'],
    correctIndex: 1,
    explanationOm: 'Qubeewwan jahan kun hundi qoonqoo (Al-Halq) irraa qulqullinaan bahu.',
    explanationEn: 'All six Izhar letters are articulated distinctly from the three regions of the throat (Al-Halq).',
  },
  {
    id: 'dq-mk-2',
    category: 'makharij',
    difficulty: 'medium',
    arabicExample: 'خُصَّ ضَغْطٍ قِظْ',
    questionOm: 'Qubeewwan yeroo hundaa ulfaatanii (Tafkhiim / Isti’laa) dubbifaman meeqa?',
    questionEn: 'How many letters of Isti’la (always pronounced heavy/thick) exist?',
    optionsOm: ['Qubee 5', 'Qubee 6', 'Qubee 7', 'Qubee 8'],
    optionsEn: ['5 letters', '6 letters', '7 letters', '8 letters'],
    correctIndex: 2,
    explanationOm: 'Qubeewwan torban: خ ص ض غ ط ق ظ (Khussa Daghtin Qidh).',
    explanationEn: 'The 7 heavy letters are gathered in the phrase خُصَّ ضَغْطٍ قِظْ.',
  },
  {
    id: 'dq-mk-3',
    category: 'makharij',
    difficulty: 'easy',
    arabicExample: 'ب م و ف',
    questionOm: 'Qubeewwan arfan ب م و ف bakka kam irraa bahu?',
    questionEn: 'Which articulation area produces the letters ب م و ف?',
    optionsOm: ['Qoonqoo', 'Hidhii (Ash-Shafataan)', 'Funyaan', 'Fiixee arrabaa'],
    optionsEn: ['The throat', 'The lips (Ash-Shafatan)', 'The nasal passage', 'The back of the tongue'],
    correctIndex: 1,
    explanationOm: 'Qubeewwan kun Ash-Shafataan (hidhii) irraa bahu.',
    explanationEn: 'These letters belong to Ash-Shafatan (the lips).',
  },
  {
    id: 'dq-mk-4',
    category: 'makharij',
    difficulty: 'medium',
    arabicExample: 'أَلْـ',
    questionOm: 'Ghunnaan (sagaleen funyaan keessaa baatu) Makharija ishee eessa?',
    questionEn: 'Where is the articulation point (Makhraj) of Ghunnah?',
    optionsOm: ['Al-Jawf (qaawa afaanii)', 'Al-Khayshoom (funyaan keessa)', 'Al-Halq (qoonqoo)', 'Ash-Shafataan (hidhii)'],
    optionsEn: ['Al-Jawf (oral cavity)', 'Al-Khayshum (nasal passage)', 'Al-Halq (throat)', 'Ash-Shafatan (lips)'],
    correctIndex: 1,
    explanationOm: 'Ghunnaan sagalee funyaan keessaa (Al-Khayshoom) irraa baatu qofa.',
    explanationEn: 'Ghunnah originates exclusively from Al-Khayshum, the upper nasal cavity.',
  },
  {
    id: 'dq-mk-5',
    category: 'makharij',
    difficulty: 'hard',
    arabicExample: 'وَلَا الضَّالِّينَ',
    audioRef: { surah: 1, ayah: 7 },
    questionOm: 'Qubeen “ض” (Daad) yeroo dubbifamtu cinaa arrabaa irratti maal qabdi?',
    questionEn: 'Which unique Tajweed attribute (Sifah) belongs only to the letter Daad (ض)?',
    optionsOm: ['Qalqalah', 'Istitaalah (dheeressuu)', 'Safeer', 'Takriir'],
    optionsEn: ['Qalqalah', 'Istitalah (elongation of sound along tongue edge)', 'Safir', 'Takrir'],
    correctIndex: 1,
    explanationOm: 'Istitaalah jechuun sagalee Daad cinaa arrabaa duubaa gara duraatti diriirsuu dha.',
    explanationEn: 'Istitalah is the distinctive lengthening of the sound of Daad along the edge of the tongue touching the upper molars.',
  },
  {
    id: 'dq-md-1',
    category: 'madd',
    difficulty: 'easy',
    arabicExample: 'نُوحِيهَا',
    questionOm: 'Maddiin Tabii’ii (Madd uumamaa) harakaat meeqa dheerata?',
    questionEn: 'For how many counts (harakaat) is Madd Tabee’i (natural elongation) held?',
    optionsOm: ['Harakaat 1', 'Harakaat 2', 'Harakaat 4', 'Harakaat 6'],
    optionsEn: ['1 count', '2 counts', '4 counts', '6 counts'],
    correctIndex: 1,
    explanationOm: 'Qubeewwan Madd (ا و ي) yoo Hamzah ykn Sukuun hin hordofin harakaat 2 qofa dheeratu.',
    explanationEn: 'Natural Madd (Madd Tabee’i) is always elongated for exactly 2 counts when not followed by Hamzah or Sukun.',
  },
  {
    id: 'dq-md-2',
    category: 'madd',
    difficulty: 'medium',
    arabicExample: 'جَاءَ · السَّمَاءُ',
    questionOm: 'Qubeen Madd fi Hamzah jecha tokko keessatti yeroo walitti dhufan maal jedhama?',
    questionEn: 'What is it called when a Madd letter is followed by a Hamzah in the SAME word?',
    optionsOm: ['Madd Munfasil', 'Madd Muttasil (Waajib)', 'Madd Tabii’ii', 'Madd Badal'],
    optionsEn: ['Madd Munfasil', 'Madd Muttasil (Obligatory)', 'Madd Tabee’i', 'Madd Badal'],
    correctIndex: 1,
    explanationOm: 'Madd Muttasil jecha tokko keessatti waan ta’eef harakaat 4–5 (riwaayaa Hafs) dheerata.',
    explanationEn: 'Madd Muttasil (connected obligatory Madd) occurs in one word and is elongated 4 to 5 counts in Hafs.',
  },
  {
    id: 'dq-md-3',
    category: 'madd',
    difficulty: 'hard',
    arabicExample: 'الضَّالِّينَ',
    audioRef: { surah: 1, ayah: 7 },
    questionOm: '“الضَّالِّينَ” keessatti Maddiin “آ” harakaat meeqa dheerata?',
    questionEn: 'For how many counts is the Madd in “الضَّالِّينَ” (Madd Lazim) held?',
    optionsOm: ['Harakaat 2', 'Harakaat 3', 'Harakaat 4', 'Harakaat 6'],
    optionsEn: ['2 counts', '3 counts', '4 counts', '6 counts'],
    correctIndex: 3,
    explanationOm: 'Madd Laazim (Madd booda Shaddaa) dirqama harakaat 6 dheerata.',
    explanationEn: 'Madd Lazim Kalimi Muthaqqal occurs when a Madd letter precedes a Shaddah and must be held for 6 counts.',
  },
  {
    id: 'dq-md-4',
    category: 'madd',
    difficulty: 'easy',
    arabicExample: 'يَا أَيُّهَا',
    questionOm: 'Qubeewwan Madd fi Hamzah jechoota lama adda addaa gidduutti yeroo dhufan maal jedhama?',
    questionEn: 'What is the ruling when a Madd letter ends one word and Hamzah begins the next word?',
    optionsOm: ['Madd Munfasil', 'Madd Muttasil', 'Madd Liin', 'Madd Iwad'],
    optionsEn: ['Madd Munfasil', 'Madd Muttasil', 'Madd Leen', 'Madd Iwad'],
    correctIndex: 0,
    explanationOm: 'Madd Munfasil jechoota adda addaa keessatti argama; Hafs keessatti harakaat 4–5 dheerachuun beekamaa dha.',
    explanationEn: 'Madd Munfasil (separated Madd) spans two words and is typically held for 4–5 counts in Hafs ‘an ‘Asim.',
  },
  {
    id: 'dq-md-5',
    category: 'madd',
    difficulty: 'medium',
    arabicExample: 'إِيمَانًا · آمَنُوا',
    questionOm: 'Hamzaan qubee Madd dura yeroo dhufu seerri maal jedhama?',
    questionEn: 'Which Madd occurs when a Hamzah precedes a Madd letter (as in آمَنُوا)?',
    optionsOm: ['Madd Badal', 'Madd Laazim', 'Madd Iwad', 'Madd Silah Kubraa'],
    optionsEn: ['Madd Badal', 'Madd Lazim', 'Madd Iwad', 'Madd Silah Kubra'],
    correctIndex: 0,
    explanationOm: 'Madd Badal riwaayaa Hafs keessatti harakaat 2 dheerata.',
    explanationEn: 'In Madd Badal, the Hamzah precedes the Madd letter and is elongated for 2 counts in Hafs.',
  },
  {
    id: 'dq-qr-1',
    category: 'quran',
    difficulty: 'easy',
    arabicExample: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    audioRef: { surah: 1, ayah: 1 },
    questionOm: 'Suuraa Al-Faatihaa aayata meeqa qabdi?',
    questionEn: 'How many ayahs (verses) are in Surah Al-Fatihah?',
    optionsOm: ['Aayata 5', 'Aayata 6', 'Aayata 7', 'Aayata 8'],
    optionsEn: ['5 ayahs', '6 ayahs', '7 ayahs', '8 ayahs'],
    correctIndex: 2,
    explanationOm: 'Suuraan Al-Faatihaa “As-Sab’ al-Mathaanii” jedhamti; aayata 7 qabdi.',
    explanationEn: 'Surah Al-Fatihah is called As-Sab’ al-Mathani and consists of 7 ayahs.',
  },
  {
    id: 'dq-qr-2',
    category: 'quran',
    difficulty: 'easy',
    arabicExample: 'يس',
    audioRef: { surah: 36, ayah: 1 },
    questionOm: 'Suuraa kamtu “Onnee Qur’aanaa” jedhamuun beekama (aayata 83)?',
    questionEn: 'Which Surah with 83 ayahs is often referred to as “The Heart of the Quran”?',
    optionsOm: ['Suuraa Al-Mulk', 'Suuraa Yaasiin', 'Suuraa Al-Kahf', 'Suuraa Ar-Rahmaan'],
    optionsEn: ['Surah Al-Mulk', 'Surah Ya-Sin', 'Surah Al-Kahf', 'Surah Ar-Rahman'],
    correctIndex: 1,
    explanationOm: 'Suuraa Yaasiin (lakkoofsa 36) aayata 83 qabdi.',
    explanationEn: 'Surah Ya-Sin is Surah 36 in the Mushaf and contains 83 ayahs.',
  },
  {
    id: 'dq-qr-3',
    category: 'quran',
    difficulty: 'easy',
    arabicExample: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
    audioRef: { surah: 96, ayah: 1 },
    questionOm: 'Suuraan jalqaba Nabii Muhammad (ﷺ) irratti buute kam?',
    questionEn: 'Which Surah contains the very first verses revealed to Prophet Muhammad (ﷺ)?',
    optionsOm: ['Suuraa Al-Faatihaa', 'Suuraa Al-‘Alaq', 'Suuraa Al-Muzzammil', 'Suuraa Al-Ikhlaas'],
    optionsEn: ['Surah Al-Fatihah', 'Surah Al-‘Alaq', 'Surah Al-Muzzammil', 'Surah Al-Ikhlas'],
    correctIndex: 1,
    explanationOm: 'Aayatoonni shanan jalqabaa Suuraa Al-‘Alaq (96:1–5) holqa Hiraa keessatti bu’an.',
    explanationEn: 'The first five verses of Surah Al-‘Alaq (96:1–5) were the earliest revelation in the cave of Hira.',
  },
  {
    id: 'dq-qr-4',
    category: 'quran',
    difficulty: 'medium',
    arabicExample: 'بَرَاءَةٌ مِنَ اللَّهِ',
    questionOm: 'Suuraa kamtu jalqaba ishee irratti Bismillah hin qabne?',
    questionEn: 'Which Surah in the Quran does NOT begin with Bismillah?',
    optionsOm: ['Suuraa Al-Anfaal', 'Suuraa At-Tawbah', 'Suuraa An-Nahl', 'Suuraa Al-Mulk'],
    optionsEn: ['Surah Al-Anfal', 'Surah At-Tawbah', 'Surah An-Nahl', 'Surah Al-Mulk'],
    correctIndex: 1,
    explanationOm: 'Suuraa At-Tawbah (9ffaa) qofa jalqaba ishee Bismillah hin qabdu.',
    explanationEn: 'Surah At-Tawbah (Surah 9) is the only Surah in the Quran that begins without Bismillah.',
  },
  {
    id: 'dq-qr-5',
    category: 'quran',
    difficulty: 'medium',
    arabicExample: 'وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ',
    audioRef: { surah: 54, ayah: 17 },
    questionOm: 'Sirna Hifzii keessatti “Sabqii” jechuun maal jechuu dha?',
    questionEn: 'In traditional Hifz circles, what does “Sabqi” refer to?',
    optionsOm: [
      'Barnoota haaraa har’a qabatan',
      'Irra deebii barnoota dhiyeenyaa (torban kanaa)',
      'Qormaata xumura waggaa',
      'Seerluga Afaan Arabaa',
    ],
    optionsEn: [
      'Today’s brand-new memorization',
      'Recent revision (last few days / week)',
      'Annual final exam',
      'Arabic grammar exercise',
    ],
    correctIndex: 1,
    explanationOm: 'Sabaq = haaraa har’aa, Sabqii = irra deebii dhiyoo, Manzil = irra deebii durii (Juz’oota darban).',
    explanationEn: 'Sabaq is the new lesson, Sabqi is recent revision, and Manzil is long-term revision of older Juz.',
  },
  {
    id: 'dq-qr-6',
    category: 'quran',
    difficulty: 'easy',
    arabicExample: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    audioRef: { surah: 112, ayah: 1 },
    questionOm: 'Suuraa kamtu mindaa isaanii keessatti “tokko sadaffaa (1/3) Qur’aanaa” waliin wal qixxaata?',
    questionEn: 'Which Surah equals one-third of the Quran in reward?',
    optionsOm: ['Suuraa Al-Falaq', 'Suuraa An-Naas', 'Suuraa Al-Ikhlaas', 'Suuraa Al-Kawsar'],
    optionsEn: ['Surah Al-Falaq', 'Surah An-Nas', 'Surah Al-Ikhlas', 'Surah Al-Kawthar'],
    correctIndex: 2,
    explanationOm: 'Hadiisa sahiiha keessatti Suuraan Al-Ikhlaas tokkoon sadaffaa Qur’aanaatiin wal qixxaatti.',
    explanationEn: 'Authentic Hadith narrations confirm that Surah Al-Ikhlas is equivalent to one-third of the Quran.',
  },
  {
    id: 'dq-qr-7',
    category: 'quran',
    difficulty: 'medium',
    questionOm: 'Qur’aanni Kariimni Suuraa meeqa fi Juz’ii meeqa qaba?',
    questionEn: 'How many Surahs and Juz does the Noble Quran contain?',
    optionsOm: ['Suuraa 110 fi Juz’ii 30', 'Suuraa 114 fi Juz’ii 30', 'Suuraa 114 fi Juz’ii 28', 'Suuraa 120 fi Juz’ii 30'],
    optionsEn: ['110 Surahs and 30 Juz', '114 Surahs and 30 Juz', '114 Surahs and 28 Juz', '120 Surahs and 30 Juz'],
    correctIndex: 1,
    explanationOm: 'Qur’aanni Suuraawwan 114 fi Juz’ii 30 of keessaa qaba.',
    explanationEn: 'The Noble Quran consists of 114 Surahs organized across 30 Juz.',
  },
  {
    id: 'dq-qr-8',
    category: 'quran',
    difficulty: 'easy',
    arabicExample: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    audioRef: { surah: 94, ayah: 6 },
    questionOm: 'Aayaan “إِنَّ مَعَ الْعُسْرِ يُسْرًا” Suuraa kam keessatti argamti?',
    questionEn: 'In which Surah does the verse “Indeed, with hardship comes ease” appear?',
    optionsOm: ['Suuraa Ad-Duhaa', 'Suuraa Ash-Sharh', 'Suuraa Al-Qadr', 'Suuraa Al-Asr'],
    optionsEn: ['Surah Ad-Duhaa', 'Surah Ash-Sharh', 'Surah Al-Qadr', 'Surah Al-Asr'],
    correctIndex: 1,
    explanationOm: 'Suuraa Ash-Sharh (94:6) abdii fi jajjabina mu’uminootaaf laatti.',
    explanationEn: 'It appears in Surah Ash-Sharh (94:5–6), reminding believers of ease alongside hardship.',
  },
  {
    id: 'dq-tj-7',
    category: 'tajweed',
    difficulty: 'hard',
    arabicExample: 'قَالَ · طَبْعٌ',
    questionOm: 'Qubeen “ر” (Ra) yeroo Fathah ykn Dammah qabaattu akkamitti dubbifamti?',
    questionEn: 'How is the letter Ra (ر) pronounced when it carries a Fathah or Dammah?',
    optionsOm: ['Qallinaan (Tarqiiq)', 'Ulfaatee (Tafkhiim)', 'Qalqalah waliin', 'Ghunnaa waliin'],
    optionsEn: ['Light (Tarqeeq)', 'Heavy/Thick (Tafkheem)', 'With Qalqalah', 'With Ghunnah'],
    correctIndex: 1,
    explanationOm: 'Ra yoo Fathah (رَ) ykn Dammah (رُ) qabaatte ulfaatee (Tafkhiim), yoo Kasrah (رِ) qabaatte qallinaan (Tarqiiq) dubbifamti.',
    explanationEn: 'Ra is heavy (Tafkheem) with Fathah or Dammah, and light (Tarqeeq) when carrying a Kasrah.',
  },
  {
    id: 'dq-qr-9',
    category: 'quran',
    difficulty: 'medium',
    arabicExample: 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
    audioRef: { surah: 73, ayah: 4 },
    questionOm: 'Aayaan “وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا” maal ajajji?',
    questionEn: 'What does the command “وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا” (73:4) instruct us to do?',
    optionsOm: [
      'Qur’aana saffisaan dubbisuu',
      'Qur’aana suuta, qulqullinaa fi Tajwiidaan dubbisuu',
      'Qur’aana halkan qofa dubbisuu',
      'Barreeffama qofa ilaaluu',
    ],
    optionsEn: [
      'Recite the Quran as fast as possible',
      'Recite the Quran with measured, clear, proper articulation',
      'Read only at night',
      'Only look at the text silently',
    ],
    correctIndex: 1,
    explanationOm: 'Tartiil jechuun qubee hunda haqa isheetiin qulqullinaan fi tasgabbiin dubbisuu dha.',
    explanationEn: 'Tarteel means slow, clear, measured recitation that gives every letter its rightful Tajweed characteristics.',
  },
];

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyQuizSet(dateKey: string, count = 5): DailyQuizQuestion[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const pool = [...DAILY_QUIZ_BANK];
  const chosen: DailyQuizQuestion[] = [];
  let s = seed || 42;
  while (chosen.length < Math.min(count, pool.length) && pool.length > 0) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const idx = s % pool.length;
    chosen.push(pool.splice(idx, 1)[0]);
  }
  return chosen;
}

export function getPracticeQuizSet(
  category: 'all' | DailyQuizCategory,
  count = 5
): DailyQuizQuestion[] {
  const filtered =
    category === 'all'
      ? [...DAILY_QUIZ_BANK]
      : DAILY_QUIZ_BANK.filter((q) => q.category === category);
  for (let i = filtered.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [filtered[i], filtered[j]] = [filtered[j], filtered[i]];
  }
  return filtered.slice(0, Math.min(count, filtered.length));
}
