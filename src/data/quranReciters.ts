export interface FamousReciter {
  id: string;
  surahCdnId: string; // cdn.islamic.network/quran/audio-surah/128/{surahCdnId}/{surah}.mp3
  ayahCdnId: string;  // everyayah.com/data/{ayahCdnId}/{SSS}{AAA}.mp3
  nameEn: string;
  nameOm: string;
  countryEn: string;
  countryOm: string;
  styleEn: string;
  styleOm: string;
}

export const FAMOUS_RECITERS: FamousReciter[] = [
  {
    id: 'alafasy',
    surahCdnId: 'ar.alafasy',
    ayahCdnId: 'Alafasy_128kbps',
    nameEn: 'Mishary Rashid Alafasy',
    nameOm: 'Mishary Rashid Alafasy',
    countryEn: 'Kuwait',
    countryOm: 'Kuweeyit',
    styleEn: 'Murattal',
    styleOm: 'Murattal',
  },
  {
    id: 'husary',
    surahCdnId: 'ar.husary',
    ayahCdnId: 'Husary_128kbps',
    nameEn: 'Mahmoud Khalil Al-Husary',
    nameOm: 'Mahmoud Khalil Al-Husary',
    countryEn: 'Egypt',
    countryOm: 'Masri (Egypt)',
    styleEn: 'Teacher Style (Tartil)',
    styleOm: 'Barsiisaa (Tartil)',
  },
  {
    id: 'abdulbasit',
    surahCdnId: 'ar.abdulbasitmurattal',
    ayahCdnId: 'Abdul_Basit_Murattal_192kbps',
    nameEn: 'Abdul Basit Abdus Samad',
    nameOm: 'Abdul Basit Abdus Samad',
    countryEn: 'Egypt',
    countryOm: 'Masri (Egypt)',
    styleEn: 'Murattal',
    styleOm: 'Murattal',
  },
  {
    id: 'sudais',
    surahCdnId: 'ar.abdurrahmaansudais',
    ayahCdnId: 'Abdurrahmaan_As-Sudais_192kbps',
    nameEn: 'Abdul Rahman Al-Sudais',
    nameOm: 'Abdul Rahman Al-Sudais',
    countryEn: 'Makkah',
    countryOm: 'Makkaa',
    styleEn: 'Haramain Murattal',
    styleOm: 'Haramain Murattal',
  },
  {
    id: 'maher',
    surahCdnId: 'ar.mahermuaiqly',
    ayahCdnId: 'MaherAlMuaiqly128kbps',
    nameEn: 'Maher Al-Muaiqly',
    nameOm: 'Maher Al-Muaiqly',
    countryEn: 'Makkah',
    countryOm: 'Makkaa',
    styleEn: 'Murattal',
    styleOm: 'Murattal',
  },
  {
    id: 'shuraim',
    surahCdnId: 'ar.saoodshuraym',
    ayahCdnId: 'Saood_ash-Shuraym_128kbps',
    nameEn: 'Saud Al-Shuraim',
    nameOm: 'Saud Al-Shuraim',
    countryEn: 'Makkah',
    countryOm: 'Makkaa',
    styleEn: 'Haramain Murattal',
    styleOm: 'Haramain Murattal',
  },
];

export interface SurahMeta {
  number: number;
  nameEn: string;
  nameAr: string;
  ayahs: number;
  revelation: 'Meccan' | 'Medinan';
}

export const ALL_SURAHS_META: SurahMeta[] = [
  { number: 1, nameEn: 'Al-Fatihah', nameAr: 'الفاتحة', ayahs: 7, revelation: 'Meccan' },
  { number: 2, nameEn: 'Al-Baqarah', nameAr: 'البقرة', ayahs: 286, revelation: 'Medinan' },
  { number: 3, nameEn: 'Ali Imran', nameAr: 'آل عمران', ayahs: 200, revelation: 'Medinan' },
  { number: 4, nameEn: 'An-Nisa', nameAr: 'النساء', ayahs: 176, revelation: 'Medinan' },
  { number: 5, nameEn: 'Al-Maidah', nameAr: 'المائدة', ayahs: 120, revelation: 'Medinan' },
  { number: 6, nameEn: 'Al-Anam', nameAr: 'الأنعام', ayahs: 165, revelation: 'Meccan' },
  { number: 7, nameEn: 'Al-Araf', nameAr: 'الأعراف', ayahs: 206, revelation: 'Meccan' },
  { number: 8, nameEn: 'Al-Anfal', nameAr: 'الأنفال', ayahs: 75, revelation: 'Medinan' },
  { number: 9, nameEn: 'At-Tawbah', nameAr: 'التوبة', ayahs: 129, revelation: 'Medinan' },
  { number: 10, nameEn: 'Yunus', nameAr: 'يونس', ayahs: 109, revelation: 'Meccan' },
  { number: 11, nameEn: 'Hud', nameAr: 'هود', ayahs: 123, revelation: 'Meccan' },
  { number: 12, nameEn: 'Yusuf', nameAr: 'يوسف', ayahs: 111, revelation: 'Meccan' },
  { number: 13, nameEn: 'Ar-Rad', nameAr: 'الرعد', ayahs: 43, revelation: 'Medinan' },
  { number: 14, nameEn: 'Ibrahim', nameAr: 'إبراهيم', ayahs: 52, revelation: 'Meccan' },
  { number: 15, nameEn: 'Al-Hijr', nameAr: 'الحجر', ayahs: 99, revelation: 'Meccan' },
  { number: 16, nameEn: 'An-Nahl', nameAr: 'النحل', ayahs: 128, revelation: 'Meccan' },
  { number: 17, nameEn: 'Al-Isra', nameAr: 'الإسراء', ayahs: 111, revelation: 'Meccan' },
  { number: 18, nameEn: 'Al-Kahf', nameAr: 'الكهف', ayahs: 110, revelation: 'Meccan' },
  { number: 19, nameEn: 'Maryam', nameAr: 'مريم', ayahs: 98, revelation: 'Meccan' },
  { number: 20, nameEn: 'Taha', nameAr: 'طه', ayahs: 135, revelation: 'Meccan' },
  { number: 21, nameEn: 'Al-Anbiya', nameAr: 'الأنبياء', ayahs: 112, revelation: 'Meccan' },
  { number: 22, nameEn: 'Al-Hajj', nameAr: 'الحج', ayahs: 78, revelation: 'Medinan' },
  { number: 23, nameEn: 'Al-Muminun', nameAr: 'المؤمنون', ayahs: 118, revelation: 'Meccan' },
  { number: 24, nameEn: 'An-Nur', nameAr: 'النور', ayahs: 64, revelation: 'Medinan' },
  { number: 25, nameEn: 'Al-Furqan', nameAr: 'الفرقان', ayahs: 77, revelation: 'Meccan' },
  { number: 26, nameEn: 'Ash-Shuara', nameAr: 'الشعراء', ayahs: 227, revelation: 'Meccan' },
  { number: 27, nameEn: 'An-Naml', nameAr: 'النمل', ayahs: 93, revelation: 'Meccan' },
  { number: 28, nameEn: 'Al-Qasas', nameAr: 'القصص', ayahs: 88, revelation: 'Meccan' },
  { number: 29, nameEn: 'Al-Ankabut', nameAr: 'العنكبوت', ayahs: 69, revelation: 'Meccan' },
  { number: 30, nameEn: 'Ar-Rum', nameAr: 'الروم', ayahs: 60, revelation: 'Meccan' },
  { number: 31, nameEn: 'Luqman', nameAr: 'لقمان', ayahs: 34, revelation: 'Meccan' },
  { number: 32, nameEn: 'As-Sajdah', nameAr: 'السجدة', ayahs: 30, revelation: 'Meccan' },
  { number: 33, nameEn: 'Al-Ahzab', nameAr: 'الأحزاب', ayahs: 73, revelation: 'Medinan' },
  { number: 34, nameEn: 'Saba', nameAr: 'سبأ', ayahs: 54, revelation: 'Meccan' },
  { number: 35, nameEn: 'Fatir', nameAr: 'فاطر', ayahs: 45, revelation: 'Meccan' },
  { number: 36, nameEn: 'Ya-Sin', nameAr: 'يس', ayahs: 83, revelation: 'Meccan' },
  { number: 37, nameEn: 'As-Saffat', nameAr: 'الصافات', ayahs: 182, revelation: 'Meccan' },
  { number: 38, nameEn: 'Sad', nameAr: 'ص', ayahs: 88, revelation: 'Meccan' },
  { number: 39, nameEn: 'Az-Zumar', nameAr: 'الزمر', ayahs: 75, revelation: 'Meccan' },
  { number: 40, nameEn: 'Ghafir', nameAr: 'غافر', ayahs: 85, revelation: 'Meccan' },
  { number: 41, nameEn: 'Fussilat', nameAr: 'فصلت', ayahs: 54, revelation: 'Meccan' },
  { number: 42, nameEn: 'Ash-Shura', nameAr: 'الشورى', ayahs: 53, revelation: 'Meccan' },
  { number: 43, nameEn: 'Az-Zukhruf', nameAr: 'الزخرف', ayahs: 89, revelation: 'Meccan' },
  { number: 44, nameEn: 'Ad-Dukhan', nameAr: 'الدخان', ayahs: 59, revelation: 'Meccan' },
  { number: 45, nameEn: 'Al-Jathiyah', nameAr: 'الجاثية', ayahs: 37, revelation: 'Meccan' },
  { number: 46, nameEn: 'Al-Ahqaf', nameAr: 'الأحقاف', ayahs: 35, revelation: 'Meccan' },
  { number: 47, nameEn: 'Muhammad', nameAr: 'محمد', ayahs: 38, revelation: 'Medinan' },
  { number: 48, nameEn: 'Al-Fath', nameAr: 'الفتح', ayahs: 29, revelation: 'Medinan' },
  { number: 49, nameEn: 'Al-Hujurat', nameAr: 'الحجرات', ayahs: 18, revelation: 'Medinan' },
  { number: 50, nameEn: 'Qaf', nameAr: 'ق', ayahs: 45, revelation: 'Meccan' },
  { number: 51, nameEn: 'Adh-Dhariyat', nameAr: 'الذاريات', ayahs: 60, revelation: 'Meccan' },
  { number: 52, nameEn: 'At-Tur', nameAr: 'الطور', ayahs: 49, revelation: 'Meccan' },
  { number: 53, nameEn: 'An-Najm', nameAr: 'النجم', ayahs: 62, revelation: 'Meccan' },
  { number: 54, nameEn: 'Al-Qamar', nameAr: 'القمر', ayahs: 55, revelation: 'Meccan' },
  { number: 55, nameEn: 'Ar-Rahman', nameAr: 'الرحمن', ayahs: 78, revelation: 'Medinan' },
  { number: 56, nameEn: 'Al-Waqiah', nameAr: 'الواقعة', ayahs: 96, revelation: 'Meccan' },
  { number: 57, nameEn: 'Al-Hadid', nameAr: 'الحديد', ayahs: 29, revelation: 'Medinan' },
  { number: 58, nameEn: 'Al-Mujadila', nameAr: 'المجادلة', ayahs: 22, revelation: 'Medinan' },
  { number: 59, nameEn: 'Al-Hashr', nameAr: 'الحشر', ayahs: 24, revelation: 'Medinan' },
  { number: 60, nameEn: 'Al-Mumtahanah', nameAr: 'الممتحنة', ayahs: 13, revelation: 'Medinan' },
  { number: 61, nameEn: 'As-Saff', nameAr: 'الصف', ayahs: 14, revelation: 'Medinan' },
  { number: 62, nameEn: 'Al-Jumuah', nameAr: 'الجمعة', ayahs: 11, revelation: 'Medinan' },
  { number: 63, nameEn: 'Al-Munafiqun', nameAr: 'المنافقون', ayahs: 11, revelation: 'Medinan' },
  { number: 64, nameEn: 'At-Taghabun', nameAr: 'التغابن', ayahs: 18, revelation: 'Medinan' },
  { number: 65, nameEn: 'At-Talaq', nameAr: 'الطلاق', ayahs: 12, revelation: 'Medinan' },
  { number: 66, nameEn: 'At-Tahrim', nameAr: 'التحريم', ayahs: 12, revelation: 'Medinan' },
  { number: 67, nameEn: 'Al-Mulk', nameAr: 'الملك', ayahs: 30, revelation: 'Meccan' },
  { number: 68, nameEn: 'Al-Qalam', nameAr: 'القلم', ayahs: 52, revelation: 'Meccan' },
  { number: 69, nameEn: 'Al-Haqqah', nameAr: 'الحاقة', ayahs: 52, revelation: 'Meccan' },
  { number: 70, nameEn: 'Al-Maarij', nameAr: 'المعارج', ayahs: 44, revelation: 'Meccan' },
  { number: 71, nameEn: 'Nuh', nameAr: 'نوح', ayahs: 28, revelation: 'Meccan' },
  { number: 72, nameEn: 'Al-Jinn', nameAr: 'الجن', ayahs: 28, revelation: 'Meccan' },
  { number: 73, nameEn: 'Al-Muzzammil', nameAr: 'المزمل', ayahs: 20, revelation: 'Meccan' },
  { number: 74, nameEn: 'Al-Muddaththir', nameAr: 'المدثر', ayahs: 56, revelation: 'Meccan' },
  { number: 75, nameEn: 'Al-Qiyamah', nameAr: 'القيامة', ayahs: 40, revelation: 'Meccan' },
  { number: 76, nameEn: 'Al-Insan', nameAr: 'الإنسان', ayahs: 31, revelation: 'Medinan' },
  { number: 77, nameEn: 'Al-Mursalat', nameAr: 'المرسلات', ayahs: 50, revelation: 'Meccan' },
  { number: 78, nameEn: 'An-Naba', nameAr: 'النبأ', ayahs: 40, revelation: 'Meccan' },
  { number: 79, nameEn: 'An-Naziat', nameAr: 'النازعات', ayahs: 46, revelation: 'Meccan' },
  { number: 80, nameEn: 'Abasa', nameAr: 'عبس', ayahs: 42, revelation: 'Meccan' },
  { number: 81, nameEn: 'At-Takwir', nameAr: 'التكوير', ayahs: 29, revelation: 'Meccan' },
  { number: 82, nameEn: 'Al-Infitar', nameAr: 'الانفطار', ayahs: 19, revelation: 'Meccan' },
  { number: 83, nameEn: 'Al-Mutaffifin', nameAr: 'المطففين', ayahs: 36, revelation: 'Meccan' },
  { number: 84, nameEn: 'Al-Inshiqaq', nameAr: 'الانشقاق', ayahs: 25, revelation: 'Meccan' },
  { number: 85, nameEn: 'Al-Buruj', nameAr: 'البروج', ayahs: 22, revelation: 'Meccan' },
  { number: 86, nameEn: 'At-Tariq', nameAr: 'الطارق', ayahs: 17, revelation: 'Meccan' },
  { number: 87, nameEn: 'Al-Ala', nameAr: 'الأعلى', ayahs: 19, revelation: 'Meccan' },
  { number: 88, nameEn: 'Al-Ghashiyah', nameAr: 'الغاشية', ayahs: 26, revelation: 'Meccan' },
  { number: 89, nameEn: 'Al-Fajr', nameAr: 'الفجر', ayahs: 30, revelation: 'Meccan' },
  { number: 90, nameEn: 'Al-Balad', nameAr: 'البلد', ayahs: 20, revelation: 'Meccan' },
  { number: 91, nameEn: 'Ash-Shams', nameAr: 'الشمس', ayahs: 15, revelation: 'Meccan' },
  { number: 92, nameEn: 'Al-Layl', nameAr: 'الليل', ayahs: 21, revelation: 'Meccan' },
  { number: 93, nameEn: 'Ad-Duhaa', nameAr: 'الضحى', ayahs: 11, revelation: 'Meccan' },
  { number: 94, nameEn: 'Ash-Sharh', nameAr: 'الشرح', ayahs: 8, revelation: 'Meccan' },
  { number: 95, nameEn: 'At-Tin', nameAr: 'التين', ayahs: 8, revelation: 'Meccan' },
  { number: 96, nameEn: 'Al-Alaq', nameAr: 'العلق', ayahs: 19, revelation: 'Meccan' },
  { number: 97, nameEn: 'Al-Qadr', nameAr: 'القدر', ayahs: 5, revelation: 'Meccan' },
  { number: 98, nameEn: 'Al-Bayyinah', nameAr: 'البينة', ayahs: 8, revelation: 'Medinan' },
  { number: 99, nameEn: 'Az-Zalzalah', nameAr: 'الزلزلة', ayahs: 8, revelation: 'Medinan' },
  { number: 100, nameEn: 'Al-Adiyat', nameAr: 'العاديات', ayahs: 11, revelation: 'Meccan' },
  { number: 101, nameEn: 'Al-Qariah', nameAr: 'القارعة', ayahs: 11, revelation: 'Meccan' },
  { number: 102, nameEn: 'At-Takathur', nameAr: 'التكاثر', ayahs: 8, revelation: 'Meccan' },
  { number: 103, nameEn: 'Al-Asr', nameAr: 'العصر', ayahs: 3, revelation: 'Meccan' },
  { number: 104, nameEn: 'Al-Humazah', nameAr: 'الهمزة', ayahs: 9, revelation: 'Meccan' },
  { number: 105, nameEn: 'Al-Fil', nameAr: 'الفيل', ayahs: 5, revelation: 'Meccan' },
  { number: 106, nameEn: 'Quraysh', nameAr: 'قريش', ayahs: 4, revelation: 'Meccan' },
  { number: 107, nameEn: 'Al-Maun', nameAr: 'الماعون', ayahs: 7, revelation: 'Meccan' },
  { number: 108, nameEn: 'Al-Kawthar', nameAr: 'الكوثر', ayahs: 3, revelation: 'Meccan' },
  { number: 109, nameEn: 'Al-Kafirun', nameAr: 'الكافرون', ayahs: 6, revelation: 'Meccan' },
  { number: 110, nameEn: 'An-Nasr', nameAr: 'النصر', ayahs: 3, revelation: 'Medinan' },
  { number: 111, nameEn: 'Al-Masad', nameAr: 'المسد', ayahs: 5, revelation: 'Meccan' },
  { number: 112, nameEn: 'Al-Ikhlas', nameAr: 'الإخلاص', ayahs: 4, revelation: 'Meccan' },
  { number: 113, nameEn: 'Al-Falaq', nameAr: 'الفلق', ayahs: 5, revelation: 'Meccan' },
  { number: 114, nameEn: 'An-Nas', nameAr: 'الناس', ayahs: 6, revelation: 'Meccan' },
];

export function getSurahMeta(surahNumber: number): SurahMeta {
  return ALL_SURAHS_META.find((s) => s.number === surahNumber) || ALL_SURAHS_META[0];
}

export function getSurahAudioUrl(reciter: FamousReciter, surahNumber: number): string {
  return `https://cdn.islamic.network/quran/audio-surah/128/${reciter.surahCdnId}/${surahNumber}.mp3`;
}

export function getAyahAudioUrl(
  reciter: FamousReciter,
  surahNumber: number,
  ayahNumber: number
): string {
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${reciter.ayahCdnId}/${s}${a}.mp3`;
}
