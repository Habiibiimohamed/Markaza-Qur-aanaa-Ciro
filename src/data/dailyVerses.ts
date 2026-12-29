export interface QuranVerse {
  id: string;
  surah: number;
  ayah: number;
  surahOm: string;
  surahEn: string;
  reference: string;
  arabic: string;
  translationOm: string;
  translationEn: string;
}

export interface HafsReciter {
  id: string;
  nameOm: string;
  nameEn: string;
  riwayahLabel: string;
}

export const HAFS_RECITERS: HafsReciter[] = [
  {
    id: 'Alafasy_128kbps',
    nameOm: 'Mishary Rashid Alafasy',
    nameEn: 'Mishary Rashid Alafasy',
    riwayahLabel: "Hafs 'an 'Asim",
  },
  {
    id: 'Husary_128kbps',
    nameOm: 'Mahmoud Khalil Al-Husary',
    nameEn: 'Mahmoud Khalil Al-Husary',
    riwayahLabel: "Hafs 'an 'Asim · Tartil",
  },
  {
    id: 'Abdul_Basit_Murattal_192kbps',
    nameOm: 'Abdul Basit Abdus Samad',
    nameEn: 'Abdul Basit Abdus Samad',
    riwayahLabel: "Hafs 'an 'Asim · Murattal",
  },
];

export function getHafsAudioUrl(reciterId: string, surah: number, ayah: number): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/${reciterId}/${s}${a}.mp3`;
}

export const DAILY_QURAN_VERSES: QuranVerse[] = [
  {
    id: 'alaq-1',
    surah: 96,
    ayah: 1,
    surahOm: "Suuraa Al-‘Alaq",
    surahEn: 'Surah Al-‘Alaq',
    reference: '96:1',
    arabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
    translationOm: 'Maqaa Rabbii kee kan uumeetiin dubbisi.',
    translationEn: 'Read in the name of your Lord who created.',
  },
  {
    id: 'baqarah-286',
    surah: 2,
    ayah: 286,
    surahOm: 'Suuraa Al-Baqaraa',
    surahEn: 'Surah Al-Baqarah',
    reference: '2:286',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translationOm: 'Rabbiin lubbuu kamiyyuu humna isheetii olitti hin dirqisiisu.',
    translationEn: 'Allah does not burden a soul beyond what it can bear.',
  },
  {
    id: 'sharh-6',
    surah: 94,
    ayah: 6,
    surahOm: 'Suuraa Ash-Sharh',
    surahEn: 'Surah Ash-Sharh',
    reference: '94:6',
    arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translationOm: 'Dhugumatti rakkina waliin laafinni (furuun) jira.',
    translationEn: 'Indeed, with hardship comes ease.',
  },
  {
    id: 'taha-114',
    surah: 20,
    ayah: 114,
    surahOm: 'Suuraa Xaahaa',
    surahEn: 'Surah Taha',
    reference: '20:114',
    arabic: 'وَقُلْ رَبِّ زِدْنِي عِلْمًا',
    translationOm: 'Akkasumas jedhi: Yaa Rabbii kiyya, beekumsa naaf dabali.',
    translationEn: 'And say: My Lord, increase me in knowledge.',
  },
  {
    id: 'rad-28',
    surah: 13,
    ayah: 28,
    surahOm: "Suuraa Ar-Ra‘d",
    surahEn: "Surah Ar-Ra‘d",
    reference: '13:28',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translationOm: 'Dhagahaa! Yaadannoo Rabbiitiin qalbiin ni tasgabboofti.',
    translationEn: 'Surely in the remembrance of Allah do hearts find rest.',
  },
  {
    id: 'baqarah-152',
    surah: 2,
    ayah: 152,
    surahOm: 'Suuraa Al-Baqaraa',
    surahEn: 'Surah Al-Baqarah',
    reference: '2:152',
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    translationOm: 'Na yaadadhaa anis isin nan yaadadhaa; naaf galateeffadhaa, natti hin kafarinaa.',
    translationEn: 'So remember Me; I will remember you. Be grateful to Me and do not deny Me.',
  },
  {
    id: 'muzzammil-4',
    surah: 73,
    ayah: 4,
    surahOm: 'Suuraa Al-Muzzammil',
    surahEn: 'Surah Al-Muzzammil',
    reference: '73:4',
    arabic: 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
    translationOm: 'Qur’aanas dubbisa qulqulluu fi suuta (Tajwiidaan) dubbisi.',
    translationEn: 'And recite the Quran with measured, clear recitation.',
  },
  {
    id: 'nahl-97',
    surah: 16,
    ayah: 97,
    surahOm: 'Suuraa An-Nahl',
    surahEn: 'Surah An-Nahl',
    reference: '16:97',
    arabic: 'مَنْ عَمِلَ صَالِحًا مِنْ ذَكَرٍ أَوْ أُنْثَىٰ وَهُوَ مُؤْمِنٌ فَلَنُحْيِيَنَّهُ حَيَاةً طَيِّبَةً',
    translationOm: 'Dhiira ta’ee dubartii, osoo mu’umina ta’ee hojii gaarii kan hojjete, dhugumatti jireenya gaarii isa jiraachifna.',
    translationEn: 'Whoever does righteousness, male or female, while being a believer — We will surely grant them a good life.',
  },
  {
    id: 'isra-82',
    surah: 17,
    ayah: 82,
    surahOm: "Suuraa Al-Israa'",
    surahEn: 'Surah Al-Isra',
    reference: '17:82',
    arabic: 'وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِلْمُؤْمِنِينَ',
    translationOm: 'Qur’aana irraa wanta mu’uminootaaf dawaa fi rahmata ta’e buufna.',
    translationEn: 'And We send down of the Quran that which is healing and mercy for the believers.',
  },
  {
    id: 'qamar-17',
    surah: 54,
    ayah: 17,
    surahOm: 'Suuraa Al-Qamar',
    surahEn: 'Surah Al-Qamar',
    reference: '54:17',
    arabic: 'وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِنْ مُدَّكِرٍ',
    translationOm: 'Dhugumatti Qur’aana yaadannoof (hubachuu fi qomatti qabachuuf) salphifneerra; namni gorfamu jiraa?',
    translationEn: 'And We have certainly made the Quran easy for remembrance, so is there any who will remember?',
  },
];
