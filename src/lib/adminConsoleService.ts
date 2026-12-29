import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  AdminBookMeta,
  AdminSettingsState,
  AnnouncementItem,
  HomepageCmsConfig,
  LiveSessionItem,
  ManagedCourseItem,
  RecordingItem,
  RecordingTopic,
  VideoItem,
} from '../types';
import { db } from './firebase';
import { cleanDocId } from './portalService';

export const DEFAULT_HOMEPAGE_CMS: HomepageCmsConfig = {
  heroCarouselUrls: '',
  heroBackgroundUrl: '',
  heroQuoteArabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
  heroQuoteRef: 'Surah Al-‘Alaq 96:1',
  establishedEthiopian: '',
  establishedGregorian: '',
  establishedHijri: '',
  valuesList: [
    'Qur’aana qulqullinaan qomatti qabachuu fi tajwiidaan dubbisuu',
    'Naamusa Islaamaa fi kabaja walii',
    'Barnoota qulqulluu fi hordoffii itti fufaa',
  ],
  valueFeatures: [
    {
      icon: '📖',
      titleOm: 'Tajwiida Sirrii',
      titleEn: 'Authentic Tajweed',
      descOm: 'Qiraa’a Hafs fi makharija qubee sirriitti barsiisuu.',
      descEn: 'Structured recitation following Hafs rules and articulation.',
    },
    {
      icon: '🎓',
      titleOm: 'Barsiisota Muuxannoo Qaban',
      titleEn: 'Qualified Instructors',
      descOm: 'Hordoffii dhuunfaa barataa tokkoo tokkoon.',
      descEn: 'Dedicated mentorship and individual student progress checks.',
    },
  ],
  tiktokUrl: '',
  playStoreUrl: '',
  admissionStepsOm:
    '1. Unka galmee online guutaa\n2. Ragaa fi suuraa galchaa\n3. Lakkoofsa galmee eeggadhaa\n4. Mirkaneessa booda kaardii ID fudhadhaa',
  admissionStepsEn:
    '1. Submit online admission form\n2. Attach required document info\n3. Save your application number\n4. Receive approval and Student ID PDF',
};

export const DEFAULT_ADMIN_SETTINGS: AdminSettingsState = {
  profileName: 'Administrator',
  profileEmail: '',
  profilePhone: '',
  profileBio: '',
  avatarUrl: '',
  emailNotifs: {
    newTeacher: true,
    newStudent: true,
    newCourse: true,
    liveSession: true,
    contactMessage: true,
  },
  pushNotifs: {
    liveSessionStarted: true,
    newEnrollments: true,
    systemAlerts: true,
  },
  appearance: {
    themeMode: 'light',
    accent: 'royal',
    fontSize: 'medium',
    sidebarStyle: 'expanded',
  },
};

export interface AdminConsoleExtendedData {
  courses: ManagedCourseItem[];
  books: AdminBookMeta[];
  liveSessions: LiveSessionItem[];
  videos: VideoItem[];
  topics: RecordingTopic[];
  recordings: RecordingItem[];
  announcements: AnnouncementItem[];
  homepageCms: HomepageCmsConfig;
  adminSettings: AdminSettingsState;
}

export async function loadAdminConsoleExtendedData(): Promise<AdminConsoleExtendedData> {
  const [
    coursesSnap,
    booksSnap,
    liveSnap,
    videosSnap,
    topicsSnap,
    recordingsSnap,
    announcementsSnap,
    cmsSnap,
    settingsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'courses'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'library'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'live_sessions'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'videos'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'recording_topics'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'recordings'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'announcements'), limit(100))).catch(() => null),
    getDoc(doc(db, 'homepage_cms', 'config')).catch(() => null),
    getDoc(doc(db, 'admin_settings', 'preferences')).catch(() => null),
  ]);

  const courses: ManagedCourseItem[] = coursesSnap
    ? coursesSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ManagedCourseItem, 'id'>),
      }))
    : [];

  const books: AdminBookMeta[] = booksSnap
    ? booksSnap.docs.map((d) => {
        const data = d.data() as Partial<AdminBookMeta>;
        return {
          id: d.id,
          titleOm: data.titleOm || '',
          titleEn: data.titleEn || '',
          author: data.author || '',
          category: data.category || 'quran',
          gradeLevel: data.gradeLevel || 'All Levels',
          fileFormat: data.fileFormat || 'PDF',
          fileSizeLabel: data.fileSizeLabel || '',
          downloadUrl: data.downloadUrl || '#',
          coverUrl: data.coverUrl || '',
          published: data.published !== false,
          dateAdded: data.dateAdded || new Date().toISOString().slice(0, 10),
          descriptionOm: data.descriptionOm || '',
          descriptionEn: data.descriptionEn || '',
        };
      })
    : [];

  const liveSessions: LiveSessionItem[] = liveSnap
    ? liveSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LiveSessionItem, 'id'>) }))
    : [];

  const videos: VideoItem[] = videosSnap
    ? videosSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VideoItem, 'id'>) }))
    : [];

  const topics: RecordingTopic[] = topicsSnap
    ? topicsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecordingTopic, 'id'>) }))
    : [];

  const recordings: RecordingItem[] = recordingsSnap
    ? recordingsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecordingItem, 'id'>) }))
    : [];

  const announcements: AnnouncementItem[] = announcementsSnap
    ? announcementsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AnnouncementItem, 'id'>),
      }))
    : [];

  const homepageCms: HomepageCmsConfig =
    cmsSnap && cmsSnap.exists()
      ? { ...DEFAULT_HOMEPAGE_CMS, ...(cmsSnap.data() as Partial<HomepageCmsConfig>) }
      : DEFAULT_HOMEPAGE_CMS;

  const adminSettings: AdminSettingsState =
    settingsSnap && settingsSnap.exists()
      ? { ...DEFAULT_ADMIN_SETTINGS, ...(settingsSnap.data() as Partial<AdminSettingsState>) }
      : DEFAULT_ADMIN_SETTINGS;

  return {
    courses,
    books,
    liveSessions,
    videos,
    topics,
    recordings,
    announcements,
    homepageCms,
    adminSettings,
  };
}

// Courses CRUD
export async function saveManagedCourse(course: ManagedCourseItem): Promise<void> {
  const id = course.id || cleanDocId('course');
  await setDoc(doc(db, 'courses', id), {
    id,
    titleOm: course.titleOm || course.titleEn,
    titleEn: course.titleEn || course.titleOm,
    teacherName: course.teacherName || '',
    levelOm: course.levelOm || course.levelEn || 'Beginner',
    levelEn: course.levelEn || course.levelOm || 'Beginner',
    format: course.format || 'mixed',
    accessLabelOm: course.accessLabelOm || 'Open',
    accessLabelEn: course.accessLabelEn || 'Open',
    summaryOm: course.summaryOm || course.summaryEn || '',
    summaryEn: course.summaryEn || course.summaryOm || '',
    lessonCount: Number.isFinite(course.lessonCount) ? Math.max(0, Math.round(course.lessonCount)) : 0,
    arabicAccent: course.arabicAccent || 'القرآن',
    priceUsd: Number.isFinite(course.priceUsd) ? Math.max(0, Number(course.priceUsd)) : 0,
    status: course.status || 'published',
    studentCount: Number.isFinite(course.studentCount) ? Math.max(0, Math.round(Number(course.studentCount))) : 0,
    subjectCount: Number.isFinite(course.subjectCount) ? Math.max(0, Math.round(Number(course.subjectCount))) : 0,
  });
}

export async function deleteManagedCourse(id: string): Promise<void> {
  await deleteDoc(doc(db, 'courses', id));
}

// Books (Library) CRUD
export async function saveAdminBook(book: AdminBookMeta): Promise<void> {
  const id = book.id || cleanDocId('book');
  await setDoc(doc(db, 'library', id), {
    id,
    titleOm: book.titleOm || book.titleEn,
    titleEn: book.titleEn || book.titleOm,
    author: book.author,
    category: book.category,
    fileFormat: book.fileFormat || 'PDF',
    fileSizeLabel: book.fileSizeLabel || '',
    descriptionOm: book.descriptionOm || book.descriptionEn || '',
    descriptionEn: book.descriptionEn || book.descriptionOm || '',
    downloadUrl: book.downloadUrl?.trim() || '#',
    gradeLevel: book.gradeLevel || 'All Levels',
    coverUrl: book.coverUrl?.trim() || '',
    published: book.published,
    dateAdded: book.dateAdded || new Date().toISOString().slice(0, 10),
  });
}

export async function deleteAdminBook(id: string): Promise<void> {
  await deleteDoc(doc(db, 'library', id));
}

// Live Sessions CRUD
export async function saveLiveSession(session: LiveSessionItem): Promise<void> {
  const id = session.id || cleanDocId('live');
  await setDoc(doc(db, 'live_sessions', id), {
    ...session,
    id,
    createdAt: session.createdAt || serverTimestamp(),
  });
}

export async function deleteLiveSession(id: string): Promise<void> {
  await deleteDoc(doc(db, 'live_sessions', id));
}

// Videos CRUD
export async function saveVideoItem(video: VideoItem): Promise<void> {
  const id = video.id || cleanDocId('vid');
  await setDoc(doc(db, 'videos', id), {
    ...video,
    id,
    createdAt: video.createdAt || serverTimestamp(),
  });
}

export async function deleteVideoItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'videos', id));
}

// Recording Topics & Recordings CRUD
export async function saveRecordingTopic(topic: RecordingTopic): Promise<void> {
  const id = topic.id || cleanDocId('topic');
  await setDoc(doc(db, 'recording_topics', id), {
    ...topic,
    id,
    createdAt: topic.createdAt || serverTimestamp(),
  });
}

export async function saveRecordingItem(rec: RecordingItem): Promise<void> {
  const id = rec.id || cleanDocId('rec');
  await setDoc(doc(db, 'recordings', id), {
    ...rec,
    id,
    createdAt: rec.createdAt || serverTimestamp(),
  });
}

export async function deleteRecordingItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'recordings', id));
}

// Announcements CRUD
export async function saveAnnouncement(item: AnnouncementItem): Promise<void> {
  const id = item.id || cleanDocId('ann');
  await setDoc(doc(db, 'announcements', id), {
    ...item,
    id,
    createdAt: item.createdAt || serverTimestamp(),
  });
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await deleteDoc(doc(db, 'announcements', id));
}

// Homepage CMS Config
export async function saveHomepageCmsConfig(cfg: HomepageCmsConfig): Promise<void> {
  await setDoc(doc(db, 'homepage_cms', 'config'), cfg);
}

// Admin Settings Preferences
export async function saveAdminSettingsState(state: AdminSettingsState): Promise<void> {
  await setDoc(doc(db, 'admin_settings', 'preferences'), state);
}

// Register Student Profile (Admin-created record under user_profiles)
export async function adminCreateStudentRecord(input: {
  displayName: string;
  email: string;
  age: string;
  phone: string;
  courseInterest: string;
}): Promise<void> {
  const id = cleanDocId('stu');
  await setDoc(doc(db, 'user_profiles', id), {
    uid: id,
    email: input.email.trim().slice(0, 160),
    displayName: input.displayName.trim().slice(0, 120),
    role: 'student',
    phone: input.phone.trim().slice(0, 40),
    age: input.age.trim().slice(0, 10),
    courseInterest: input.courseInterest.trim().slice(0, 120),
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function adminDeleteUserProfile(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'user_profiles', uid));
}
