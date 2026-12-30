export type Language = 'om' | 'en';

export type PageRoute =
  | 'home'
  | 'about'
  | 'programs'
  | 'program-detail'
  | 'admission'
  | 'teachers'
  | 'teacher-detail'
  | 'achievements'
  | 'news'
  | 'news-detail'
  | 'gallery'
  | 'elearning'
  | 'library'
  | 'faq'
  | 'contact'
  | 'privacy'
  | 'auth'
  | 'register-student'
  | 'register-teacher'
  | 'register-board'
  | 'live-sessions'
  | 'mushaf'
  | 'admin'
  | 'not-found';

export interface LocalizedText {
  om: string;
  en: string;
}

export interface SiteSettings {
  id: 'site';
  brandName: string;
  heroTitleOm: string;
  heroTitleEn: string;
  heroSubtitleOm: string;
  heroSubtitleEn: string;
  welcomeTitleOm: string;
  welcomeTitleEn: string;
  welcomeBodyOm: string;
  welcomeBodyEn: string;
  directorName: string;
  directorTitleOm: string;
  directorTitleEn: string;
  directorMessageOm: string;
  directorMessageEn: string;
  historyOm: string;
  historyEn: string;
  visionOm: string;
  visionEn: string;
  missionOm: string;
  missionEn: string;
  philosophyOm: string;
  philosophyEn: string;
  enrollmentNoticeOm: string;
  enrollmentNoticeEn: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  officeHours: string;
  mapUrl: string;
  facebookUrl: string;
  telegramUrl: string;
  youtubeUrl: string;
  statsVerified: boolean;
  studentsCount: number;
  teachersCount: number;
  graduatesCount: number;
  programsCount: number;
}

export interface ProgramItem {
  id: string;
  slug: string;
  titleOm: string;
  titleEn: string;
  arabicTitle: string;
  category: 'quran' | 'sciences' | 'language';
  summaryOm: string;
  summaryEn: string;
  descriptionOm: string;
  descriptionEn: string;
  objectivesOm: string;
  objectivesEn: string;
  levelOm: string;
  levelEn: string;
  durationOm: string;
  durationEn: string;
  eligibilityOm: string;
  eligibilityEn: string;
  teacherName: string;
  orderIndex: number;
}

export interface TeacherItem {
  id: string;
  fullName: string;
  roleOm: string;
  roleEn: string;
  qualifications: string;
  experienceOm: string;
  experienceEn: string;
  subjects: string;
  biographyOm: string;
  biographyEn: string;
  orderIndex: number;
}

export type AchievementCategory =
  | 'quran_completion'
  | 'hafiz_graduates'
  | 'awards'
  | 'student_achievements'
  | 'graduations';

export interface AchievementItem {
  id: string;
  titleOm: string;
  titleEn: string;
  category: AchievementCategory;
  yearLabel: string;
  summaryOm: string;
  summaryEn: string;
  verifiedCountLabel: string;
}

export type NewsStatus = 'draft' | 'published';

export interface NewsArticle {
  id: string;
  titleOm: string;
  titleEn: string;
  category: 'announcement' | 'education' | 'event' | 'admission';
  publicationDate: string;
  author: string;
  summaryOm: string;
  summaryEn: string;
  contentOm: string;
  contentEn: string;
  status: NewsStatus;
  featured: boolean;
}

export type GalleryCategory =
  | 'education'
  | 'memorization'
  | 'exams'
  | 'graduation'
  | 'events'
  | 'activities';

export interface GalleryItem {
  id: string;
  titleOm: string;
  titleEn: string;
  category: GalleryCategory;
  captionOm: string;
  captionEn: string;
  arabicAccent: string;
  yearLabel: string;
}

export interface CourseLesson {
  id: string;
  titleOm: string;
  titleEn: string;
  format: 'video' | 'audio' | 'pdf' | 'quiz' | 'assignment';
  duration: string;
  summaryOm: string;
  summaryEn: string;
  arabicSample?: string;
}

export interface CourseItem {
  id: string;
  titleOm: string;
  titleEn: string;
  teacherName: string;
  levelOm: string;
  levelEn: string;
  format: 'video' | 'audio' | 'pdf' | 'mixed';
  accessLabelOm: string;
  accessLabelEn: string;
  summaryOm: string;
  summaryEn: string;
  lessonCount: number;
  arabicAccent: string;
}

export type LibraryCategory =
  | 'quran'
  | 'tafsir'
  | 'hadith'
  | 'fiqh'
  | 'arabic'
  | 'educational_pdfs';

export interface LibraryResource {
  id: string;
  titleOm: string;
  titleEn: string;
  author: string;
  category: LibraryCategory;
  fileFormat: string;
  fileSizeLabel: string;
  descriptionOm: string;
  descriptionEn: string;
  downloadUrl: string;
  arabicTitle?: string;
}

export type FaqGroup = 'admission' | 'programs' | 'fees' | 'exams' | 'contact';

export interface FaqItem {
  id: string;
  group: FaqGroup;
  questionOm: string;
  questionEn: string;
  answerOm: string;
  answerEn: string;
  orderIndex: number;
}

export type AdmissionStatus = 'pending' | 'approved' | 'rejected';

export interface AdmissionApplication {
  id: string;
  applicationNumber: string;
  lookupKey: string;
  fullName: string;
  gender: 'male' | 'female';
  dateOfBirth: string;
  phone: string;
  address: string;
  parentName: string;
  parentPhone: string;
  programId: string;
  programTitle: string;
  educationLevel: string;
  quranLevel: string;
  photoFileName: string;
  photoFileMeta: string;
  documentFileName: string;
  documentFileMeta: string;
  additionalNotes: string;
  privacyConsent: boolean;
  status: AdmissionStatus;
  publicNote: string;
  submittedDateLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdmissionStatusPublic {
  applicationNumber: string;
  status: AdmissionStatus;
  programTitle: string;
  submittedDateLabel: string;
  publicNote: string;
  updatedDateLabel: string;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  contactInfo: string;
  topic: string;
  message: string;
  status: 'new' | 'reviewed';
  submittedDateLabel: string;
  createdAt?: unknown;
}

export interface LearnerProgress {
  lessonId: string;
  courseId: string;
  completed: boolean;
  quizScore?: number;
}

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'editor'
  | 'registrar'
  | 'accountant'
  | 'board_member'
  | 'teacher'
  | 'student'
  | 'parent';

export type PermissionKey =
  | 'view_dashboard'
  | 'edit_basic_data'
  | 'manage_roles'
  | 'manage_settings'
  | 'manage_cms'
  | 'manage_courses'
  | 'manage_media'
  | 'manage_teachers'
  | 'manage_students'
  | 'manage_admissions'
  | 'manage_messages'
  | 'manage_finance'
  | 'manage_id_cards'
  | 'manage_board'
  | 'view_analytics'
  | 'view_reports';

export type AccountStatus = 'active' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  permissions?: PermissionKey[];
  phone?: string;
  age?: string;
  courseInterest?: string;
  status?: AccountStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminGrantRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: UserRole;
  permissions: PermissionKey[];
  status: AccountStatus;
  updatedAt?: unknown;
}

export interface RoleDefinition {
  id: UserRole;
  labelEn: string;
  labelOm: string;
  descriptionEn: string;
  descriptionOm: string;
  permissions: PermissionKey[];
  isStaff: boolean;
  isSystem?: boolean;
  updatedAt?: unknown;
}

export interface RoleAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  targetUid: string;
  targetEmail: string;
  action: 'role_updated' | 'permissions_updated' | 'status_updated' | 'role_template_updated' | 'grant_removed';
  previousRole?: string;
  newRole?: string;
  summary: string;
  createdAt?: unknown;
}

export type AdminSection =
  | 'dashboard'
  | 'courses'
  | 'live-sessions'
  | 'teachers'
  | 'students'
  | 'analytics'
  | 'videos'
  | 'books'
  | 'recordings'
  | 'homepage'
  | 'announcements'
  | 'messages'
  | 'admissions'
  | 'finance'
  | 'id-cards'
  | 'board'
  | 'reports'
  | 'roles'
  | 'settings';

export type LiveSessionStatus = 'scheduled' | 'live' | 'completed';

export interface LiveSessionItem {
  id: string;
  title: string;
  courseId: string;
  courseTitle: string;
  teacherName: string;
  scheduledAt: string;
  meetingUrl: string;
  status: LiveSessionStatus;
  description: string;
  timeZone?: string;
  calendarEventId?: string;
  calendarHtmlLink?: string;
  calendarSyncedAt?: string;
  createdAt?: unknown;
}

export interface VideoItem {
  id: string;
  title: string;
  category: string;
  courseId: string;
  courseTitle: string;
  videoUrl: string;
  publishedDate: string;
  createdAt?: unknown;
}

export interface RecordingTopic {
  id: string;
  name: string;
  courseId: string;
  createdAt?: unknown;
}

export interface RecordingItem {
  id: string;
  title: string;
  courseId: string;
  courseTitle: string;
  topicId: string;
  topicName: string;
  youtubeUrl: string;
  publishedDate: string;
  createdAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  description: string;
  author: string;
  photoUrl: string;
  published: boolean;
  publishedDate: string;
  createdAt?: unknown;
}

export interface AdminBookMeta {
  id: string;
  titleOm: string;
  titleEn: string;
  author: string;
  category: LibraryCategory;
  gradeLevel: string;
  fileFormat: string;
  fileSizeLabel: string;
  downloadUrl: string;
  coverUrl: string;
  published: boolean;
  dateAdded: string;
  descriptionOm: string;
  descriptionEn: string;
}

export interface ManagedCourseItem extends CourseItem {
  priceUsd?: number;
  status?: 'published' | 'draft';
  studentCount?: number;
  subjectCount?: number;
}

export interface AdminSettingsState {
  profileName: string;
  profileEmail: string;
  profilePhone: string;
  profileBio: string;
  avatarUrl: string;
  emailNotifs: {
    newTeacher: boolean;
    newStudent: boolean;
    newCourse: boolean;
    liveSession: boolean;
    contactMessage: boolean;
  };
  pushNotifs: {
    liveSessionStarted: boolean;
    newEnrollments: boolean;
    systemAlerts: boolean;
  };
  appearance: {
    themeMode: 'light' | 'dark' | 'system';
    accent: 'royal' | 'sapphire' | 'gold' | 'emerald';
    fontSize: 'small' | 'medium' | 'large';
    sidebarStyle: 'expanded' | 'collapsed';
  };
}

export interface HomepageCmsConfig {
  heroCarouselUrls: string;
  heroBackgroundUrl: string;
  heroQuoteArabic: string;
  heroQuoteRef: string;
  establishedEthiopian: string;
  establishedGregorian: string;
  establishedHijri: string;
  valuesList: string[];
  valueFeatures: { icon: string; titleOm: string; titleEn: string; descOm: string; descEn: string }[];
  tiktokUrl: string;
  playStoreUrl: string;
  admissionStepsOm: string;
  admissionStepsEn: string;
}
