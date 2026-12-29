import {
  AchievementItem,
  CourseItem,
  CourseLesson,
  FaqItem,
  GalleryItem,
  LibraryResource,
  NewsArticle,
  ProgramItem,
  SiteSettings,
  TeacherItem,
} from '../types';

export const DEFAULT_SETTINGS: SiteSettings = {
  id: 'site',
  brandName: "Markaza Qur'aanaa",
  heroTitleOm: "Barnoota Qur'aanaa fi Saayinsii Islaamaa Ammayyaa",
  heroTitleEn: 'Authentic Quranic & Islamic Education',
  heroSubtitleOm:
    'Ijaarsa dhaloota Qur’aana qomatti qabatu, Tajwiida sirriin dubbisu fi naamusa gaarii qabuuf wiirtuu barnootaa.',
  heroSubtitleEn:
    'A dedicated learning center nurturing accurate Quran recitation, memorization, understanding, and character.',
  welcomeTitleOm: 'Baga Nagaan Gara Markaza Qur’aanaa Dhuftan',
  welcomeTitleEn: "Welcome to Markaza Qur'aanaa",
  welcomeBodyOm:
    'Markaza Qur’aanaa barattoota, maatii fi hawaasaaf barnoota Qur’aanaa qulqulluu karaa ifaa fi qindaawaa ta’een kenna. [Ibsa seenaa fi haala naannoo markazaa sirrii adminiin asitti ni galcha.]',
  welcomeBodyEn:
    "Markaza Qur'aanaa delivers structured Quranic and Islamic education for students, families, and the wider community. [Verified institutional history and local context can be updated in the admin portal.]",
  directorName: '[Maqaa Hogganaa]',
  directorTitleOm: 'Hogganaa Markaza Qur’aanaa',
  directorTitleEn: "Director, Markaza Qur'aanaa",
  directorMessageOm:
    'Barnootni Qur’aanaa ifa jireenyaati. Kaayyoon keenya barattoonni keenya Qur’aana sirriitti dubbisuu, qomatti qabachuu fi hiika isaa jireenya isaanii keessatti hojiirra oolchuu akka danda’an haala mijeessuudha. [Ergaa hogganaa guutuu dashboard bulchiinsaa keessaa sirreessaa.]',
  directorMessageEn:
    'Quranic knowledge is a lasting light. Our goal is to support every learner in reciting accurately, memorizing faithfully, and living by its guidance. [Update the complete director statement from the admin dashboard.]',
  historyOm:
    'Markaza Qur’aanaa bara [Bara Hundeeffamaa] keessa kaayyoo barnoota Qur’aanaa hawaasaaf dhiyeessuutiin hundeeffame. [Seenaa fi milkaa’ina gurguddaa waggaa waggaan mirkanaa’an adminiin ni dabala.]',
  historyEn:
    "Markaza Qur'aanaa was established in [Founding Year] to provide accessible Quranic education to the community. [Add verified institutional milestones through the admin dashboard.]",
  visionOm:
    'Dhaloota Qur’aana beeku, hubatu, kabaju fi hawaasa isaatiif bu’aa buusu horachuu.',
  visionEn:
    'To cultivate generations who read, memorize, understand, and uphold the guidance of the Quran.',
  missionOm:
    'Barnoota Hifzii, Tajwiida, Qiraa’aa, Tafsiira fi saayinsii Islaamaa qulqullinaa fi ogummaatiin kennuu.',
  missionEn:
    'To deliver disciplined instruction in Hifz, Tajweed, Qira’ah, Tafsir, and foundational Islamic sciences.',
  philosophyOm:
    'Barnootni keenya obsa, tartiiba, hordoffii dhuunfaa fi wal-quunnamtii maatii irratti hundaa’a. Barataan hundinuu sadarkaa isaatiif sirriitti tajaajilama.',
  philosophyEn:
    'Our teaching philosophy combines patience, clear sequencing, individualized recitation feedback, and active partnership with parents.',
  enrollmentNoticeOm:
    'Galmeen semisteera haaraa [Guyyaa Jalqabaa – Guyyaa Xumuraa] yeroo murtaa’u adminiin asitti beeksisni ni mul’ata.',
  enrollmentNoticeEn:
    'Upcoming term enrollment dates [Start Date – End Date] are published here once confirmed by administration.',
  address: '[Teessoo Guutuu, Magaalaa, Naannoo]',
  phone: '[+251 XX XXX XXXX]',
  whatsapp: '[+251 XX XXX XXXX]',
  email: '[info@markazaquraanaa.example]',
  officeHours: '[Wiixata – Jimaata | 08:00 – 17:00]',
  mapUrl: 'https://maps.google.com',
  facebookUrl: '#',
  telegramUrl: '#',
  youtubeUrl: '#',
  statsVerified: false,
  studentsCount: 0,
  teachersCount: 0,
  graduatesCount: 0,
  programsCount: 12,
};

export const DEFAULT_PROGRAMS: ProgramItem[] = [
  {
    id: 'hifzii-quraanaa',
    slug: 'hifzii-quraanaa',
    titleOm: 'HIFZII QURAANAA',
    titleEn: 'Hifzii Quraanaa (Quran Memorization)',
    arabicTitle: 'تحفيظ القرآن الكريم',
    category: 'quran',
    summaryOm: 'Sagantaa Qur’aana guutuu tartiibaan qomatti qabachuu fi irra deebii cimsu.',
    summaryEn: 'Structured memorization of the Quran paired with daily review (Sabaq, Sabqi, Manzil).',
    descriptionOm:
      'Sagantaan Hifzii Quraanaa barattoonni Qur’aana karimaa sirriitti, tartiibaanii fi hordoffii dhuunfaatiin akka qomatti qabatan qophaa’e.',
    descriptionEn:
      'Guides learners through systematic Quran memorization, recent revision, and cumulative retention under individualized supervision.',
    objectivesOm:
      'Qur’aana tartiibaan qomatti qabachuu • Irra deebii cimaan yaadachuu cimsuu • Tajwiida sirrii eeguu',
    objectivesEn:
      'Memorize systematically • Strengthen long-term retention • Maintain accurate Tajweed during recitation',
    levelOm: 'Sadarkaa hunda',
    levelEn: 'All levels',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Qubee Arabaa sirriitti dubbisuu danda’uu fi yeroo irra deebii qabaachuu.',
    eligibilityEn: 'Ability to read Arabic script fluently and commit to daily revision.',
    teacherName: '[Barsiisaa Hifzii]',
    orderIndex: 1,
  },
  {
    id: 'barnoota-tajwiida',
    slug: 'barnoota-tajwiida',
    titleOm: 'Barnoota TAJWIIDA',
    titleEn: 'Tajweed (Applied Recitation Rules)',
    arabicTitle: 'علم التجويد',
    category: 'quran',
    summaryOm: 'Seera dubbisa Qur’aanaa, ba’a qubee (makharij) fi qulqullina sagalee barachuu.',
    summaryEn: 'Rules of articulation, letter characteristics, and accurate Quranic recitation.',
    descriptionOm:
      'Barnootni Tajwiidaa makharij, sifaat fi seera dubbisa Qur’aanaa hunda shaakalaan wajjin barsiisa.',
    descriptionEn:
      'Covers articulation points (makharij), letter qualities (sifaat), and applied recitation rules with direct teacher correction.',
    objectivesOm:
      'Qubee hunda bakka sirriirraa baasuu • Dogoggora dubbisaa hir’isuu • Seera addaa hojiirra oolchuu',
    objectivesEn:
      'Master articulation points • Eliminate recitation errors • Apply Tajweed rules fluently',
    levelOm: 'Jalqabaa – Giddu-galeessaa',
    levelEn: 'Beginner to Intermediate',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barattoota dubbisa Qur’aanaa fooyyessuu barbaadan hundaaf.',
    eligibilityEn: 'Open to learners seeking to refine Quranic recitation.',
    teacherName: '[Barsiisaa Tajwiidaa]',
    orderIndex: 2,
  },
  {
    id: 'barnoota-jazarii',
    slug: 'barnoota-jazarii',
    titleOm: 'Barnoota JAZARII',
    titleEn: 'Al-Muqaddimah Al-Jazariyyah',
    arabicTitle: 'المقدمة الجزرية',
    category: 'quran',
    summaryOm: 'Manzuumaa Tajwiidaa olaanaa Imaam Ibn al-Jazarii ibsa fi shaakalaan barachuu.',
    summaryEn: 'In-depth study of Imam Ibn al-Jazari’s classical poem on advanced Tajweed rules.',
    descriptionOm:
      'Barnootni Jazarii beekumsa makharij, sifaat, waqf fi ibtidaa karaa qindoomina olaanaatiin cimsa.',
    descriptionEn:
      'Deepens mastery of articulation, letter qualities, stopping/starting rules, and classical Tajweed terminology.',
    objectivesOm:
      'Manzuumaa Jazarii hubachuu • Tajwiida olaanaa hojiirra oolchuu • Qophii ijaazaa',
    objectivesEn:
      'Master classical Tajweed verses • Refine oral precision • Prepare for formal recitation evaluation',
    levelOm: 'Giddu-galeessaa – Olaanaa',
    levelEn: 'Intermediate to Advanced',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barnoota Tuhfaa ykn Tajwiida bu’uuraa xumuruu.',
    eligibilityEn: 'Prior study of Tuhfat al-Atfal or foundational Tajweed.',
    teacherName: '[Barsiisaa Jazarii]',
    orderIndex: 3,
  },
  {
    id: 'barnoota-tuhfaa',
    slug: 'barnoota-tuhfaa',
    titleOm: 'Barnoota TUHFAA',
    titleEn: 'Tuhfat al-Atfal',
    arabicTitle: 'تحفة الأطفال',
    category: 'quran',
    summaryOm: 'Manzuumaa bu’uura Tajwiidaa ijoollee fi jalqabdootaaf qophaa’e qomatti qabachuu fi hubachuu.',
    summaryEn: 'Foundational poetic text covering Noon/Meem Sakinah and Madd rules for beginners.',
    descriptionOm:
      'Barnootni Tuhfatul-Atfaal seera nuun saakinaa, tanwiina, miim saakinaa fi maddii haala salphaan barsiisa.',
    descriptionEn:
      'Structured explanation and memorization of Tuhfat al-Atfal to establish essential Tajweed fluency.',
    objectivesOm:
      'Seera nuun fi miim saakinaa barachuu • Gosa maddii addaan baasuu • Dubbisa sirreessuu',
    objectivesEn:
      'Learn core Sakinah rules • Distinguish Madd types • Build accurate recitation habits',
    levelOm: 'Jalqabaa',
    levelEn: 'Beginner',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barattoota Qubee Arabaa fi dubbisa bu’uuraa beekan.',
    eligibilityEn: 'Open to learners who can read Arabic script.',
    teacherName: '[Barsiisaa Tuhfaa]',
    orderIndex: 4,
  },
  {
    id: 'barnoota-fiqhii',
    slug: 'barnoota-fiqhii',
    titleOm: 'Barnoota FIQHII',
    titleEn: 'Fiqh (Islamic Jurisprudence)',
    arabicTitle: 'الفقه الإسلامي',
    category: 'sciences',
    summaryOm: 'Seera ibaadaa fi hojii guyyaa guyyaa karaa ifaa fi hubatamaa ta’een barachuu.',
    summaryEn: 'Practical Islamic jurisprudence covering purification, worship, and everyday conduct.',
    descriptionOm:
      'Qulqullina, salaata, sooma, zakaa fi hajjii dabalatee dhimma jireenya guyyaa guyyaa bifa qindaawaan barsiisa.',
    descriptionEn:
      'Guides students through purification, prayer, fasting, zakah, and daily Islamic responsibilities.',
    objectivesOm:
      'Ibaadaa sirriitti raawwachuu • Seera bu’uuraa addaan baasuu • Hubannoo hawaasummaa cimsuu',
    objectivesEn:
      'Perform worship accurately • Understand foundational rulings • Apply daily Islamic ethics',
    levelOm: 'Jalqabaa – Giddu-galeessaa',
    levelEn: 'Beginner to Intermediate',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Hawaasaa fi barattoota hundaaf banaa dha.',
    eligibilityEn: 'Open to all enrolled students.',
    teacherName: '[Barsiisaa Fiqhii]',
    orderIndex: 5,
  },
  {
    id: 'barnoota-siiraa',
    slug: 'barnoota-siiraa',
    titleOm: 'Barnoota SIIRAA',
    titleEn: 'Seerah (Prophetic Biography)',
    arabicTitle: 'السيرة النبوية',
    category: 'sciences',
    summaryOm: 'Seenaa jireenya, amala fi qabsoo Nabi Muhammad (ﷺ) barnoota jireenyaa wajjin qo’achuu.',
    summaryEn: 'Structured study of the life, character, and enduring lessons of Prophet Muhammad (ﷺ).',
    descriptionOm:
      'Barnootni Siiraa seenaa Nabiyyii (ﷺ) dhaloota irraa hanga xumuraatti bifa barnoota naamusaatiin dhiyeessa.',
    descriptionEn:
      'Explores the Makkan and Madinan eras with practical reflections on leadership, mercy, and character.',
    objectivesOm:
      'Seenaa Nabiyyii (ﷺ) hubachuu • Naamusa gaarii horachuu • Barnoota seenaa hojiirra oolchuu',
    objectivesEn:
      'Know the Prophetic timeline • Cultivate noble character • Draw practical community lessons',
    levelOm: 'Sadarkaa hunda',
    levelEn: 'All levels',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barattoota umurii fi sadarkaa hundaaf banaa dha.',
    eligibilityEn: 'Open to youth and adult learners.',
    teacherName: '[Barsiisaa Siiraa]',
    orderIndex: 6,
  },
  {
    id: 'barnoota-quraana-ijaan',
    slug: 'barnoota-quraana-ijaan',
    titleOm: "Barnoota QUR'AANA IJAAN",
    titleEn: 'Quran Reading by Sight (Nazirah)',
    arabicTitle: 'قراءة القرآن بالنظر',
    category: 'quran',
    summaryOm: 'Qur’aana Mushafa irraa ijaan sirriitti, saffisaa fi Tajwiidaan dubbisuu shaakaluu.',
    summaryEn: 'Guided recitation of the Quran directly from the Mushaf with accuracy and fluency.',
    descriptionOm:
      'Barattoota Hifzii eegaluu dura yookaan dubbisa isaanii cimsuu barbaadaniif sagantaa qophaa’e.',
    descriptionEn:
      'Builds fluent sight-reading across the Mushaf with teacher-led correction before or alongside Hifz.',
    objectivesOm:
      'Dubbisa Mushafaa cimsuu • Dogoggora jalee hir’isuu • Hifzii qophii ta’uu',
    objectivesEn:
      'Read fluently from the Mushaf • Eliminate major recitation errors • Prepare for memorization',
    levelOm: 'Jalqabaa – Giddu-galeessaa',
    levelEn: 'Beginner to Intermediate',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Qubee Arabaa fi harakaa bu’uuraa beekuu.',
    eligibilityEn: 'Basic familiarity with Arabic letters and vowel marks.',
    teacherName: "[Barsiisaa Qur'aana Ijaan]",
    orderIndex: 7,
  },
  {
    id: 'barnoota-usuula',
    slug: 'barnoota-usuula',
    titleOm: 'Barnoota USUULA',
    titleEn: 'Usul (Foundational Principles)',
    arabicTitle: 'علم الأصول',
    category: 'sciences',
    summaryOm: 'Bu’uuraalee beekumsaa (Usul al-Thalathah / Usul al-Fiqh) karaa tartiibaan qindaawaa barachuu.',
    summaryEn: 'Foundational Islamic principles establishing sound understanding of creed and methodology.',
    descriptionOm:
      'Barnootni Usuulaa barattoonni bu’uuraalee amantii fi seera hubannoo ragaalee sirriitti akka qabatan gargaara.',
    descriptionEn:
      'Introduces core foundational principles and classical primers that anchor further Islamic study.',
    objectivesOm:
      'Bu’uuraalee amantii fi madda ragaalee barachuu • Hubannoo qindaawaa guddisuu',
    objectivesEn:
      'Grasp core principles • Strengthen evidence-based understanding • Prepare for higher sciences',
    levelOm: 'Jalqabaa – Giddu-galeessaa',
    levelEn: 'Beginner to Intermediate',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barattoota hundaaf ni dhiyaata.',
    eligibilityEn: 'Open to continuing and motivated beginners.',
    teacherName: '[Barsiisaa Usuulaa]',
    orderIndex: 8,
  },
  {
    id: 'barnoota-buluuga',
    slug: 'barnoota-buluuga',
    titleOm: 'Barnoota BULUUGA',
    titleEn: 'Bulugh al-Maram (Hadith of Rulings)',
    arabicTitle: 'بلوغ المرام',
    category: 'sciences',
    summaryOm: 'Hadiisota seera fiqhiif ragaa ta’an kitaaba Bulugh al-Maram keessaa qo’achuu.',
    summaryEn: 'Classical study of Hadith evidence for Islamic rulings from Bulugh al-Maram.',
    descriptionOm:
      'Sagantaan kun barattootaaf ragaalee hadiisaa ibaadaa, mu’aamalaa fi naamusa irratti xiyyeeffatan barsiisa.',
    descriptionEn:
      'Links authentic Prophetic narrations directly to practical jurisprudence across worship and daily ethics.',
    objectivesOm:
      'Hadiisota ahkaamaa barachuu • Ragaa fiqhii hubachuu • Sadarkaa hadiisaa addaan baasuu',
    objectivesEn:
      'Study legal narrations • Connect rulings to Hadith evidence • Understand basic Hadith grading',
    levelOm: 'Giddu-galeessaa – Olaanaa',
    levelEn: 'Intermediate to Advanced',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Fiqhii bu’uuraa ykn barnoota hadiisa jalqabaa qabaachuu.',
    eligibilityEn: 'Prior familiarity with foundational Fiqh or introductory Hadith.',
    teacherName: '[Barsiisaa Buluugaa]',
    orderIndex: 9,
  },
  {
    id: 'barnoota-riyaada',
    slug: 'barnoota-riyaada',
    titleOm: 'Barnoota RIYAADA',
    titleEn: 'Riyad as-Salihin',
    arabicTitle: 'رياض الصالحين',
    category: 'sciences',
    summaryOm: 'Kitaaba Riyaad as-Saalihiin keessaa aayata fi hadiisota naamusaa fi qulqullina qalbii barachuu.',
    summaryEn: 'Heart-softening study of Quranic verses and authentic narrations from Riyad as-Salihin.',
    descriptionOm:
      'Barnootni Riyaadaa ikhlaasa, obsa, haqummaa, kabaja maatii fi naamusa hawaasaa cimaa ijaara.',
    descriptionEn:
      'Nurtures sincerity, patience, family respect, and ethical character through Imam al-Nawawi’s classic compilation.',
    objectivesOm:
      'Naamusa Islaamaa guddisuu • Hadiisota filataman hubachuu • Jireenya guyyaa guyyaa fooyyessuu',
    objectivesEn:
      'Cultivate Islamic manners • Reflect on authentic narrations • Strengthen daily spiritual conduct',
    levelOm: 'Sadarkaa hunda',
    levelEn: 'All levels',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barattoota fi hawaasa hundaaf banaa dha.',
    eligibilityEn: 'Open to all learners and families.',
    teacherName: '[Barsiisaa Riyaadaa]',
    orderIndex: 10,
  },
  {
    id: 'barnoota-tafsiira',
    slug: 'barnoota-tafsiira',
    titleOm: 'Barnoota TAFSIIRA',
    titleEn: 'Quran Tafsir (Exegesis)',
    arabicTitle: 'تفسير القرآن',
    category: 'sciences',
    summaryOm: 'Hiika, sababa bu’iinsaa fi ergaa Qur’aanaa madda amanamaa irraa hubachuu.',
    summaryEn: 'Guided study of Quranic meanings, context, and practical reflections from trusted sources.',
    descriptionOm:
      'Barnootni Tafsiiraa barattoonni hiika aayaa, barnoota hawaasummaa fi ergaa Qur’aanaa haala ifa ta’een akka hubatan gargaara.',
    descriptionEn:
      'Helps learners understand the themes, context, and enduring guidance of the Quran using classical explanations.',
    objectivesOm:
      'Hiika aayaa sirriitti hubachuu • Ergaa jireenyaa baasuu • Madda Tafsiiraa barachuu',
    objectivesEn:
      'Comprehend key themes • Derive practical reflections • Recognize reliable Tafsir methodology',
    levelOm: 'Giddu-galeessaa – Olaanaa',
    levelEn: 'Intermediate to Advanced',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Feedhii hubannoo Qur’aanaa guddisuu qabaachuu.',
    eligibilityEn: 'Open to youth and adult learners interested in Quranic understanding.',
    teacherName: '[Barsiisaa Tafsiiraa]',
    orderIndex: 11,
  },
  {
    id: 'barnoota-aqiidaa',
    slug: 'barnoota-aqiidaa',
    titleOm: 'Barnoota AQIIDAA',
    titleEn: 'Aqeedah (Islamic Creed)',
    arabicTitle: 'العقيدة الإسلامية',
    category: 'sciences',
    summaryOm: 'Bu’uura amantii Islaamaa qulqulluu madda sirrii irraa barachuu.',
    summaryEn: 'Clear grounding in core Islamic beliefs, Tawheed, and sound creed.',
    descriptionOm:
      'Utubaalee iimaanaa, maqaa fi amala Rabbii akkasumas qajeelfama amantii sirrii haala salphaan barsiisa.',
    descriptionEn:
      'Builds clarity in the pillars of faith and foundational theology using accessible, authentic instruction.',
    objectivesOm:
      'Utubaalee iimaanaa hubachuu • Amantii qulqulluu cimsuu • Gaaffilee ijoo deebisuu',
    objectivesEn:
      'Understand pillars of faith • Strengthen clarity of belief • Address foundational questions',
    levelOm: 'Sadarkaa hunda',
    levelEn: 'All levels',
    durationOm: '[Turtii adminiin ni mirkaneessa]',
    durationEn: '[Duration confirmed by administration]',
    eligibilityOm: 'Barattoota hundaaf ni dhiyaata.',
    eligibilityEn: 'Suitable for all student cohorts.',
    teacherName: '[Barsiisaa Aqiidaa]',
    orderIndex: 12,
  },
];

export const DEFAULT_TEACHERS: TeacherItem[] = [
  {
    id: 'teacher-1',
    fullName: '[Maqaa Barsiisaa 1]',
    roleOm: 'Barsiisaa Olaanaa Hifzii fi Tajwiidaa',
    roleEn: 'Senior Hifz & Tajweed Instructor',
    qualifications: '[Ragaa fi Ijaazaa Barsiisaa]',
    experienceOm: '[Muuxannoo Waggaa]',
    experienceEn: '[Years of Experience]',
    subjects: "Hifzii Qur'aanaa · Tajwiida",
    biographyOm:
      'Seenaa fi odeeffannoon barsiisaa kun hayyama dhaabbataatiin adminiin sirreeffamee maxxanfama.',
    biographyEn:
      'Teacher biography and credentials are published here after institutional approval and verification.',
    orderIndex: 1,
  },
  {
    id: 'teacher-2',
    fullName: '[Maqaa Barsiisaa 2]',
    roleOm: "Barsiisaa Tafsiiraa fi Qiraa'aa",
    roleEn: "Tafsir & Qira'ah Instructor",
    qualifications: '[Ragaa Barnootaa]',
    experienceOm: '[Muuxannoo Waggaa]',
    experienceEn: '[Years of Experience]',
    subjects: "Tafsiira · Qiraa'aa · Hadiisa",
    biographyOm:
      'Odeeffannoo dhugaa fi hayyamame qofa maxxansuuf iddoon kun adminiin sirreeffamu qophaa’e.',
    biographyEn:
      'Editable profile placeholder awaiting verified instructor credentials and biography.',
    orderIndex: 2,
  },
  {
    id: 'teacher-3',
    fullName: '[Maqaa Barsiisaa 3]',
    roleOm: 'Barsiisaa Afaan Arabaa fi Fiqhii',
    roleEn: 'Arabic Language & Fiqh Instructor',
    qualifications: '[Ragaa Barnootaa]',
    experienceOm: '[Muuxannoo Waggaa]',
    experienceEn: '[Years of Experience]',
    subjects: 'Afaan Arabaa · Fiqhii · Aqeedaa',
    biographyOm:
      'Odeeffannoo barsiisaa guutuu dashboard bulchiinsaa keessaa galchuu fi haaromsuun ni danda’ama.',
    biographyEn:
      'Complete teacher profile details can be added and maintained inside the admin CMS.',
    orderIndex: 3,
  },
];

export const DEFAULT_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'ach-1',
    titleOm: "Sagantaa Eebba Huffaazaa [Bara]",
    titleEn: 'Hafiz Graduation Ceremony [Year]',
    category: 'hafiz_graduates',
    yearLabel: '[Bara]',
    summaryOm:
      'Barattoonni Qur’aana qomatti qabatanii xumuran hayyama maatii fi bulchiinsaatiin asitti galmaa’u.',
    summaryEn:
      'Verified cohorts of graduating Huffaz are highlighted here following family and institutional privacy review.',
    verifiedCountLabel: '[Lakkoofsa mirkanaa’e]',
  },
  {
    id: 'ach-2',
    titleOm: "Milkaa'ina Qormaata Qur'aanaa",
    titleEn: 'Quranic Assessment Milestones',
    category: 'student_achievements',
    yearLabel: '[Bara]',
    summaryOm:
      'Bu’aa qormaataa fi badhaasni barattootaa ragaalee dhugaa qofa irratti hundaa’uun maxxanfama.',
    summaryEn:
      'Official examination honors and student recognitions are published only after verification.',
    verifiedCountLabel: '[Mirkanaa’uu eegamaa jira]',
  },
  {
    id: 'ach-3',
    titleOm: "Xumura Sagantaa Qur'aanaa",
    titleEn: 'Quran Completion Recognition',
    category: 'quran_completion',
    yearLabel: '[Bara]',
    summaryOm:
      'Barattoota sagantaa dubbisaa fi Tajwiidaa xumuranif beekamtii kennamuu.',
    summaryEn:
      'Formal acknowledgment of students completing foundational recitation and Tajweed tracks.',
    verifiedCountLabel: '[Lakkoofsa mirkanaa’e]',
  },
];

export const DEFAULT_NEWS: NewsArticle[] = [
  {
    id: 'news-1',
    titleOm: "Beeksisa Galmee Barattootaa Semisteera Haaraa",
    titleEn: 'New Term Student Admission Announcement',
    category: 'admission',
    publicationDate: '2026-01-15',
    author: 'Bulchiinsa Markazaa',
    summaryOm:
      'Barattoonni haaraan sagantaalee Hifzii, Tajwiida, Tafsiira fi Afaan Arabaa irratti online galmaa’uu ni danda’u.',
    summaryEn:
      'Prospective students can submit online applications for Hifz, Tajweed, Tafsir, and Arabic programs.',
    contentOm:
      'Markaza Qur’aanaa galmee barattootaa semisteera haaraa qopheessaa jira. Maatii fi barattoonni fuula Galmee Barattootaa bananii foormii online guutuu fi lakkoofsa galmee ofii qabachuu ni danda’u. [Guyyaa fi ulaagaa dabalataa adminiin ni sirreessa.]',
    contentEn:
      "Markaza Qur'aanaa welcomes applications for the upcoming academic term. Parents and students can complete the online admission wizard and receive a unique application number for secure status tracking. [Update confirmed dates in the admin dashboard.]",
    status: 'published',
    featured: true,
  },
  {
    id: 'news-2',
    titleOm: 'Barnoota Online fi Maktabaa Dijitaalaa',
    titleEn: 'Digital E-Learning & Library Resources',
    category: 'education',
    publicationDate: '2026-01-10',
    author: 'Koree Barnootaa',
    summaryOm:
      'Barattoonni barnoota dabalataa fi kitaabota PDF hayyamaman fuula Maktabaa fi E-Learning irraa argachuu danda’u.',
    summaryEn:
      'Learners can now browse authorized study guides, lesson tracks, and reference materials online.',
    contentOm:
      'Barnoota kutaa keessaa cimsuuf fuulli Barnoota Online fi Maktabaa banameera. Qabiyyeen dabalataa (viidiyoo, sagalee fi PDF hayyamaman) yeroo qophaa’an adminiin itti dabalama.',
    contentEn:
      'To complement in-person classes, the portal provides structured E-Learning tracks and a categorized digital library for permitted educational materials.',
    status: 'published',
    featured: false,
  },
  {
    id: 'news-3',
    titleOm: 'Wal-ga’ii Maatii fi Qophii Barnootaa',
    titleEn: 'Parent Orientation & Community Notice',
    category: 'event',
    publicationDate: '2026-01-05',
    author: 'Waajjira Markazaa',
    summaryOm:
      'Qajeelfama guyyaa wal-ga’ii maatii fi sagantaa barnootaa dhufu hordofaa.',
    summaryEn:
      'Follow portal announcements for upcoming parent orientation sessions and community gatherings.',
    contentOm:
      'Guyyaa fi sa’aatiin wal-ga’ii maatii fi eebbifamtootaa yeroo mirkanaa’u fuula kana irratti ni beeksifama. Gaaffii qabdan fuula Nu Quunnamaa irraan nuuf ergaa.',
    contentEn:
      'Confirmed dates and schedules for parent meetings and community events will be posted here. Use the Contact page for inquiries.',
    status: 'published',
    featured: false,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'gal-1',
    titleOm: 'Kutaalee Barnootaa',
    titleEn: 'Learning Circles',
    category: 'education',
    captionOm: '[Suuraa hayyamame kan kutaalee barnootaa adminiin ni galcha.]',
    captionEn: '[Approved classroom photograph to be uploaded by administration.]',
    arabicAccent: 'حلقات العلم',
    yearLabel: '[Bara]',
  },
  {
    id: 'gal-2',
    titleOm: "Hifzii Qur'aanaa",
    titleEn: 'Quran Memorization',
    category: 'memorization',
    captionOm: '[Suuraa hayyamame kan Hifzii fi irra deebii.]',
    captionEn: '[Consent-approved Hifz session visual.]',
    arabicAccent: 'تحفيظ القرآن',
    yearLabel: '[Bara]',
  },
  {
    id: 'gal-3',
    titleOm: 'Qormaata fi Madaallii',
    titleEn: 'Examinations & Evaluation',
    category: 'exams',
    captionOm: '[Suuraa qormaata afaanii fi barreeffamaa hayyamame.]',
    captionEn: '[Approved examination and assessment visual.]',
    arabicAccent: 'الاختبارات',
    yearLabel: '[Bara]',
  },
  {
    id: 'gal-4',
    titleOm: 'Sirna Eebbaa',
    titleEn: 'Graduation Ceremony',
    category: 'graduation',
    captionOm: '[Suuraa sirna eebba Huffaazaa hayyamame.]',
    captionEn: '[Consent-approved graduation celebration image.]',
    arabicAccent: 'حفل التخرج',
    yearLabel: '[Bara]',
  },
  {
    id: 'gal-5',
    titleOm: 'Sagantaalee Addaa',
    titleEn: 'Special Events',
    category: 'events',
    captionOm: '[Suuraa seminaara fi sagantaalee hawaasaa.]',
    captionEn: '[Community programs and special gatherings.]',
    arabicAccent: 'الفعاليات',
    yearLabel: '[Bara]',
  },
  {
    id: 'gal-6',
    titleOm: 'Sochii Barattootaa',
    titleEn: 'Student Activities',
    category: 'activities',
    captionOm: '[Suuraa sochii barnootaa fi garee barattootaa.]',
    captionEn: '[Approved student learning activities.]',
    arabicAccent: 'أنشطة الطلاب',
    yearLabel: '[Bara]',
  },
];

export const DEFAULT_COURSES: CourseItem[] = [
  {
    id: 'course-tajweed-101',
    titleOm: 'Bu’uura Tajwiidaa fi Makharij',
    titleEn: 'Foundations of Tajweed & Articulation',
    teacherName: '[Barsiisaa Tajwiidaa]',
    levelOm: 'Jalqabaa',
    levelEn: 'Beginner',
    format: 'mixed',
    accessLabelOm: 'Hundaaf Banaa',
    accessLabelEn: 'Public Preview',
    summaryOm: 'Bakka ba’iinsa qubee Arabaa, sagalee dubbisaa fi qormaata shaakalaa.',
    summaryEn: 'Learn core Arabic articulation points with audio notes, summaries, and practice quiz.',
    lessonCount: 4,
    arabicAccent: 'مخارج الحروف',
  },
  {
    id: 'course-hifz-guide',
    titleOm: "Mala Hifzii fi Irra Deebii Qur'aanaa",
    titleEn: 'Hifz Memorization & Revision Method',
    teacherName: '[Barsiisaa Hifzii]',
    levelOm: 'Giddu-galeessaa',
    levelEn: 'Intermediate',
    format: 'pdf',
    accessLabelOm: 'Hundaaf Banaa',
    accessLabelEn: 'Public Preview',
    summaryOm: 'Karoora guyyaa guyyaa, irra deebii torbanii fi hordoffii guddina barnootaa.',
    summaryEn: 'Daily memorization planning, weekly review cycles, and personal progress tracking.',
    lessonCount: 3,
    arabicAccent: 'منهج الحفظ',
  },
  {
    id: 'course-arabic-basics',
    titleOm: 'Jechoota Bu’uuraa Qur’aanaa',
    titleEn: 'Essential Quranic Vocabulary',
    teacherName: '[Barsiisaa Afaan Arabaa]',
    levelOm: 'Jalqabaa',
    levelEn: 'Beginner',
    format: 'audio',
    accessLabelOm: 'Hundaaf Banaa',
    accessLabelEn: 'Public Preview',
    summaryOm: 'Jechoota Qur’aana keessatti irra deddeebi’aman fi hiika isaanii barachuu.',
    summaryEn: 'High-frequency Quranic words with clear Afaan Oromoo and English meanings.',
    lessonCount: 3,
    arabicAccent: 'كلمات القرآن',
  },
];

export const COURSE_LESSONS: Record<string, CourseLesson[]> = {
  'course-tajweed-101': [
    {
      id: 'tj-1',
      titleOm: '1. Seensa Tajwiidaa (Viidiyoo)',
      titleEn: '1. Introduction to Tajweed (Video)',
      format: 'video',
      duration: '12 min',
      summaryOm: 'Tajwiidni maaliifi barbaachisaa akka ta’ee fi faayidaa dubbisa sirrii.',
      summaryEn: 'Why Tajweed matters and how disciplined recitation protects Quranic meaning.',
      arabicSample: 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
    },
    {
      id: 'tj-2',
      titleOm: '2. Sagalee Qubee fi Shaakala (Audio)',
      titleEn: '2. Letter Sounds & Recitation (Audio)',
      format: 'audio',
      duration: '08 min',
      summaryOm: 'Dhaggeeffannaa fi irra deebii qubee qoonqoo (Al-Halq).',
      summaryEn: 'Listening practice focusing on the six throat letters (Al-Halq).',
      arabicSample: 'ء هـ ع ح غ خ',
    },
    {
      id: 'tj-3',
      titleOm: '3. Barreeffama Qajeelfamaa (PDF)',
      titleEn: '3. Articulation Reference Sheet (PDF)',
      format: 'pdf',
      duration: 'Read',
      summaryOm: 'Cuunfaa makharij shanan gurguddoo barnootaaf qophaa’e.',
      summaryEn: 'Summary guide of the five main articulation regions.',
    },
    {
      id: 'tj-4',
      titleOm: '4. Qormaata Gabaabaa fi Shaakala (Quiz)',
      titleEn: '4. Quick Tajweed Knowledge Check (Quiz)',
      format: 'quiz',
      duration: '3 Qs',
      summaryOm: 'Beekumsa keessan gaaffilee sadiin madaalaa; bu’aa keessan olkaa’aa.',
      summaryEn: 'Test your understanding with three instant-feedback questions.',
    },
  ],
  'course-hifz-guide': [
    {
      id: 'hf-1',
      titleOm: '1. Qophii Sabaqii (Video)',
      titleEn: '1. Preparing Your Daily Sabaq (Video)',
      format: 'video',
      duration: '10 min',
      summaryOm: 'Akkaataa aayaa haaraa yeroo gababaatti qulqullinaan qabatan.',
      summaryEn: 'How to prepare new verses accurately before reciting to your teacher.',
    },
    {
      id: 'hf-2',
      titleOm: '2. Karoora Manzilii (Assignment)',
      titleEn: '2. Weekly Manzil Schedule (Assignment)',
      format: 'assignment',
      duration: 'Task',
      summaryOm: 'Karoora irra deebii torban tokkoo ofii keessanii qopheessaa.',
      summaryEn: 'Draft a sustainable weekly revision schedule matching your memorized juz.',
    },
    {
      id: 'hf-3',
      titleOm: '3. Qormaata Hifzii (Quiz)',
      titleEn: '3. Memorization Method Check (Quiz)',
      format: 'quiz',
      duration: '3 Qs',
      summaryOm: 'Beekumsa mala irra deebii keessan qoraa.',
      summaryEn: 'Check key retention habits with instant feedback.',
    },
  ],
  'course-arabic-basics': [
    {
      id: 'ar-1',
      titleOm: '1. Jechoota Jalqabaa (Audio)',
      titleEn: '1. Core Quranic Terms (Audio)',
      format: 'audio',
      duration: '09 min',
      summaryOm: 'Hiika jechoota akka Rahmah, Hidayah fi Ilm.',
      summaryEn: 'Understanding high-frequency words such as Rahmah, Hidayah, and Ilm.',
      arabicSample: 'رَحْمَة • هِدَايَة • عِلْم',
    },
    {
      id: 'ar-2',
      titleOm: '2. Qajeelfama Barreeffamaa (PDF)',
      titleEn: '2. Vocabulary Worksheet (PDF)',
      format: 'pdf',
      duration: 'Read',
      summaryOm: 'Gabatee jechoota Qur’aanaa fi hiika Afaan Oromoo/English.',
      summaryEn: 'Structured vocabulary reference sheet with translations.',
    },
    {
      id: 'ar-3',
      titleOm: '3. Shaakala Gaaffii (Quiz)',
      titleEn: '3. Vocabulary Check (Quiz)',
      format: 'quiz',
      duration: '3 Qs',
      summaryOm: 'Hiika jechoota barattan madaalaa.',
      summaryEn: 'Match essential Arabic words to their meanings.',
    },
  ],
};

export interface QuizQuestion {
  id: string;
  questionOm: string;
  questionEn: string;
  options: { om: string; en: string }[];
  correctIndex: number;
}

export const MINI_QUIZ_QUESTIONS: Record<string, QuizQuestion[]> = {
  'tj-4': [
    {
      id: 'q1',
      questionOm: 'Makharij jechuun maal jechuudha?',
      questionEn: 'What does Makharij refer to in Tajweed?',
      options: [
        { om: 'Bakka ba’iinsa qubee', en: 'Articulation points of letters' },
        { om: 'Lakkofsaa aayaa', en: 'Verse numbering' },
        { om: 'Seenaa suuraa', en: 'History of a Surah' },
      ],
      correctIndex: 0,
    },
    {
      id: 'q2',
      questionOm: 'Qubee qoonqoo (Al-Halq) keessaa kamtu ramadama?',
      questionEn: 'Which letters belong to the throat letters (Al-Halq)?',
      options: [
        { om: 'ب، م، و', en: 'ب, م, و' },
        { om: 'ع، ح، غ، خ', en: 'ع, ح, غ, خ' },
        { om: 'س، ص، ز', en: 'س, ص, ز' },
      ],
      correctIndex: 1,
    },
    {
      id: 'q3',
      questionOm: 'Kaayyoon guddaan Tajwiidaa maali?',
      questionEn: 'What is the primary purpose of studying Tajweed?',
      options: [
        { om: 'Ariitiin dubbisuu qofa', en: 'Reading as fast as possible' },
        { om: 'Qubee hunda haqa isaatiin sirriitti dubbisuu', en: 'Giving every letter its due right in accurate recitation' },
        { om: 'Afaan biraatti jijjiiruu', en: 'Translating verses word for word' },
      ],
      correctIndex: 1,
    },
  ],
  'hf-3': [
    {
      id: 'h1',
      questionOm: 'Hifzii cimaa eeguuf kamtu caalaatti murteessaadha?',
      questionEn: 'What is most essential for retaining memorized Quran?',
      options: [
        { om: 'Irra deebii guyyaa guyyaa itti fufiinsa qabu', en: 'Consistent daily revision' },
        { om: 'Al tokko qofa dubbisuu', en: 'Reciting once and moving on' },
        { om: 'Irra deebii dhiisuu', en: 'Skipping older sections' },
      ],
      correctIndex: 0,
    },
    {
      id: 'h2',
      questionOm: 'Sabaq jechuun maal jechuudha?',
      questionEn: 'In a traditional Hifz circle, what is Sabaq?',
      options: [
        { om: 'Qormaata waggaa', en: 'Annual exam' },
        { om: 'Barnoota/aayaa haaraa guyyaa sanaa', en: 'The new daily memorization lesson' },
        { om: 'Boqonnaa torbanii', en: 'Weekly break' },
      ],
      correctIndex: 1,
    },
    {
      id: 'h3',
      questionOm: 'Sabaq dura maal mirkaneessuun barbaachisaadha?',
      questionEn: 'Before memorizing new verses, what should a learner verify first?',
      options: [
        { om: 'Dubbisa sirrii fi Tajwiida barsiisaa waliin', en: 'Accurate reading and Tajweed with a teacher' },
        { om: 'Sagalee guddaa qofa', en: 'Maximum volume only' },
        { om: 'Tartiiba suuraa jijjiiruu', en: 'Changing Surah order' },
      ],
      correctIndex: 0,
    },
  ],
  'ar-3': [
    {
      id: 'a1',
      questionOm: 'Jechi “هِدَايَة” (Hidayah) hiika maal qaba?',
      questionEn: 'What is the meaning of “هِدَايَة” (Hidayah)?',
      options: [
        { om: 'Qajeelfama / Karaa sirrii', en: 'Guidance' },
        { om: 'Qabeenya', en: 'Wealth' },
        { om: 'Imala', en: 'Journey' },
      ],
      correctIndex: 0,
    },
    {
      id: 'a2',
      questionOm: 'Jechi “رَحْمَة” (Rahmah) hiika maal qaba?',
      questionEn: 'What is the meaning of “رَحْمَة” (Rahmah)?',
      options: [
        { om: 'Obsa', en: 'Patience' },
        { om: 'Mararfannaa / Rahmata', en: 'Mercy' },
        { om: 'Barnoota', en: 'Knowledge' },
      ],
      correctIndex: 1,
    },
    {
      id: 'a3',
      questionOm: 'Jechi “عِلْم” (Ilm) hiika maal qaba?',
      questionEn: 'What is the meaning of “عِلْم” (Ilm)?',
      options: [
        { om: 'Beekumsa', en: 'Knowledge' },
        { om: 'Yeroo', en: 'Time' },
        { om: 'Hojii', en: 'Work' },
      ],
      correctIndex: 0,
    },
  ],
};

export const DEFAULT_LIBRARY: LibraryResource[] = [
  {
    id: 'lib-1',
    titleOm: "Qur'aana Kariimaa (Qajeelfama Dubbisaa)",
    titleEn: 'Quranic Recitation Reference Guide',
    arabicTitle: 'القرآن الكريم',
    author: 'Markaza Qur’aanaa',
    category: 'quran',
    fileFormat: 'PDF',
    fileSizeLabel: '[Saayizii mirkaneessi]',
    descriptionOm: 'Qajeelfama sirna dubbisa Qur’aanaa fi tartiiba juz’ootaa barattootaaf.',
    descriptionEn: 'Structured guide covering Quranic divisions and daily recitation routines.',
    downloadUrl: '#',
  },
  {
    id: 'lib-2',
    titleOm: 'Cuunfaa Tafsiiraa (Barnoota Seensaa)',
    titleEn: 'Introductory Tafsir Study Notes',
    arabicTitle: 'أصول التفسير',
    author: '[Madda Hayyamame]',
    category: 'tafsir',
    fileFormat: 'PDF',
    fileSizeLabel: '[Saayizii mirkaneessi]',
    descriptionOm: 'Qabxiilee ijoo hubannoo aayaa fi mala Tafsiiraa barsiisu.',
    descriptionEn: 'Authorized summary notes explaining foundational Tafsir principles.',
    downloadUrl: '#',
  },
  {
    id: 'lib-3',
    titleOm: 'Filannoo Hadiisota Naamusaa',
    titleEn: 'Selected Hadiths on Character',
    arabicTitle: 'أحاديث الأخلاق',
    author: '[Madda Hayyamame]',
    category: 'hadith',
    fileFormat: 'PDF',
    fileSizeLabel: '[Saayizii mirkaneessi]',
    descriptionOm: 'Hadiisota gabaaboo barattootaaf qomatti qabachuuf mijatan.',
    descriptionEn: 'Concise Prophetic narrations compiled for student reflection and memorization.',
    downloadUrl: '#',
  },
  {
    id: 'lib-4',
    titleOm: 'Bu’uura Fiqhii Ibaadaa',
    titleEn: 'Essentials of Worship (Fiqh)',
    arabicTitle: 'فقه العبادات',
    author: '[Madda Hayyamame]',
    category: 'fiqh',
    fileFormat: 'PDF',
    fileSizeLabel: '[Saayizii mirkaneessi]',
    descriptionOm: 'Qulqullina, salaata fi sooma irratti barreeffama gabaabaa.',
    descriptionEn: 'Introductory reference handbook on purification, prayer, and fasting.',
    downloadUrl: '#',
  },
  {
    id: 'lib-5',
    titleOm: 'Qubee fi Seerluga Afaan Arabaa',
    titleEn: 'Arabic Script & Core Grammar Guide',
    arabicTitle: 'قواعد اللغة العربية',
    author: '[Madda Hayyamame]',
    category: 'arabic',
    fileFormat: 'PDF',
    fileSizeLabel: '[Saayizii mirkaneessi]',
    descriptionOm: 'Barnoota jalqabaa Afaan Arabaa barattoota Afaan Oromoof qophaa’e.',
    descriptionEn: 'Beginner workbook introducing Arabic script and sentence patterns.',
    downloadUrl: '#',
  },
  {
    id: 'lib-6',
    titleOm: 'Qajeelfama Barataa fi Maatii',
    titleEn: 'Student & Parent Handbook',
    arabicTitle: 'دليل الطالب',
    author: 'Bulchiinsa Markazaa',
    category: 'educational_pdfs',
    fileFormat: 'PDF',
    fileSizeLabel: '[Saayizii mirkaneessi]',
    descriptionOm: 'Seera barnootaa, sa’aatii fi qajeelfama wal-quunnamtii maatii.',
    descriptionEn: 'Institutional expectations, attendance policy placeholders, and parent guidelines.',
    downloadUrl: '#',
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    group: 'admission',
    questionOm: 'Akkamittiin online galmaa’uu nan danda’a?',
    questionEn: 'How can I submit a student admission application online?',
    answerOm:
      'Fuula “Galmee Barattootaa” banaa, tarkaanfiiwwan shanan (Barataa, Maatii, Sagantaa, Ragaa fi Mirkaneessa) guutaa ergaa. Ergamuu booda lakkoofsa galmee addaa ni argattu.',
    answerEn:
      'Open the Admission page, complete the five-step application wizard, review your details, and submit. You will immediately receive a unique application number.',
    orderIndex: 1,
  },
  {
    id: 'faq-2',
    group: 'admission',
    questionOm: 'Haala iyyannoo kiyyaa akkamittiin hordofa?',
    questionEn: 'How do I check my application status?',
    answerOm:
      'Fuula Galmee keessaa “Haala Galmee Hordofi” jedhu filadhaa. Lakkoofsa galmee keessanii fi bilbila maatii galchitanii haala iyyannoo (Pending, Approved, Rejected) nageenyaan ilaalaa.',
    answerEn:
      'Select “Track Status” on the Admission page and enter both your application number and guardian phone number. No private student details are exposed publicly.',
    orderIndex: 2,
  },
  {
    id: 'faq-3',
    group: 'programs',
    questionOm: 'Sagantaaleen barnootaa kamtu kennamu?',
    questionEn: 'Which educational programs are offered?',
    answerOm:
      'Markaza Qur’aanaa sagantaalee 8 ni kenna: Hifzii Qur’aanaa, Tajwiida, Qiraa’aa, Tafsiira, Hadiisa, Fiqhii, Aqeedaa fi Afaan Arabaa.',
    answerEn:
      'Eight programs are featured: Hifz, Tajweed, Qira’ah, Tafsir, Hadith, Fiqh, Aqeedah, and Arabic Language.',
    orderIndex: 3,
  },
  {
    id: 'faq-4',
    group: 'fees',
    questionOm: 'Kaffaltiin barnootaa hammami?',
    questionEn: 'What are the tuition or registration fees?',
    answerOm:
      '[Odeeffannoon kaffaltii yeroo bulchiinsaan mirkanaa’u asitti maxxanfama. Kaffaltii murtaa’e osoo hin mirkanaa’in hin galchinu.]',
    answerEn:
      '[Verified tuition and registration fee details will be published here once confirmed by administration.]',
    orderIndex: 4,
  },
  {
    id: 'faq-5',
    group: 'exams',
    questionOm: 'Ragaaalee akkamii galmee irratti barbaachisu?',
    questionEn: 'What documents are required during registration?',
    answerOm:
      'Suuraa barataa fi ragaa eenyummaa/barnootaa. [Ulaagaa dabalataa fi waraqaa jalqabaa (original) waajjiratti mirkaneessuu adminiin ni ibsa.]',
    answerEn:
      'A student photo and relevant identification or prior education record. [Confirm exact original document requirements with administration.]',
    orderIndex: 5,
  },
  {
    id: 'faq-6',
    group: 'contact',
    questionOm: 'Bulchiinsa Markazaa akkamittiin quunnamuu danda’a?',
    questionEn: 'How can I contact the administration office?',
    answerOm:
      'Fuula “Nu Quunnamaa” irraa bilbila, WhatsApp, email yookaan foormii ergaa fayyadamuun nu quunnamuu dandeessu.',
    answerEn:
      'Visit the Contact page to reach the office via phone, WhatsApp, email, or the online inquiry form.',
    orderIndex: 6,
  },
];
