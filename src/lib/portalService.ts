import {
  collection,
  deleteDoc,
  doc,
  enableNetwork,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_ACHIEVEMENTS,
  DEFAULT_COURSES,
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_LIBRARY,
  DEFAULT_NEWS,
  DEFAULT_PROGRAMS,
  DEFAULT_SETTINGS,
  DEFAULT_TEACHERS,
} from '../data/defaults';
import { User } from 'firebase/auth';
import {
  AchievementItem,
  AdmissionApplication,
  AdmissionStatus,
  AdmissionStatusPublic,
  ContactMessage,
  CourseItem,
  FaqItem,
  GalleryItem,
  LearnerProgress,
  LibraryResource,
  NewsArticle,
  ProgramItem,
  SiteSettings,
  TeacherItem,
  UserProfile,
  UserRole,
} from '../types';
import { computeAdmissionLookupKey, generateApplicationNumber } from './crypto';
import { ALL_PERMISSION_KEYS, getEffectivePermissions, isStaffRole } from '../data/rbac';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';

function formatDateIso(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function cleanDocId(prefix: string): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}-${Date.now()}-${rand}`;
}

export interface PublicPortalData {
  settings: SiteSettings;
  programs: ProgramItem[];
  teachers: TeacherItem[];
  achievements: AchievementItem[];
  news: NewsArticle[];
  gallery: GalleryItem[];
  courses: CourseItem[];
  library: LibraryResource[];
  faqs: FaqItem[];
  loadedFromDb: boolean;
}

export async function fetchPublicPortalData(): Promise<PublicPortalData> {
  try {
    const [
      settingsSnap,
      programsSnap,
      teachersSnap,
      achievementsSnap,
      newsSnap,
      gallerySnap,
      coursesSnap,
      librarySnap,
      faqsSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'site')),
      getDocs(query(collection(db, 'programs'), orderBy('orderIndex', 'asc'), limit(30))),
      getDocs(query(collection(db, 'teachers'), orderBy('orderIndex', 'asc'), limit(30))),
      getDocs(query(collection(db, 'achievements'), limit(30))),
      getDocs(query(collection(db, 'news'), where('status', '==', 'published'), limit(30))),
      getDocs(query(collection(db, 'gallery'), limit(40))),
      getDocs(query(collection(db, 'courses'), limit(20))),
      getDocs(query(collection(db, 'library'), limit(40))),
      getDocs(query(collection(db, 'faqs'), orderBy('orderIndex', 'asc'), limit(40))),
    ]);

    const settings = settingsSnap.exists()
      ? ({ ...DEFAULT_SETTINGS, ...settingsSnap.data(), id: 'site' } as SiteSettings)
      : DEFAULT_SETTINGS;

    const programs = programsSnap.empty
      ? DEFAULT_PROGRAMS
      : programsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProgramItem, 'id'>) }));

    const teachers = teachersSnap.empty
      ? DEFAULT_TEACHERS
      : teachersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherItem, 'id'>) }));

    const achievements = achievementsSnap.empty
      ? DEFAULT_ACHIEVEMENTS
      : achievementsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AchievementItem, 'id'>) }));

    const newsRaw = newsSnap.empty
      ? DEFAULT_NEWS
      : newsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsArticle, 'id'>) }));
    const news = [...newsRaw].sort((a, b) => b.publicationDate.localeCompare(a.publicationDate));

    const gallery = gallerySnap.empty
      ? DEFAULT_GALLERY
      : gallerySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));

    const courses = coursesSnap.empty
      ? DEFAULT_COURSES
      : coursesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseItem, 'id'>) }));

    const library = librarySnap.empty
      ? DEFAULT_LIBRARY
      : librarySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LibraryResource, 'id'>) }));

    const faqs = faqsSnap.empty
      ? DEFAULT_FAQS
      : faqsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FaqItem, 'id'>) }));

    return {
      settings,
      programs,
      teachers,
      achievements,
      news,
      gallery,
      courses,
      library,
      faqs,
      loadedFromDb: settingsSnap.exists() || !programsSnap.empty || !newsSnap.empty,
    };
  } catch (error) {
    console.warn('Falling back to default portal content:', error);
    return {
      settings: DEFAULT_SETTINGS,
      programs: DEFAULT_PROGRAMS,
      teachers: DEFAULT_TEACHERS,
      achievements: DEFAULT_ACHIEVEMENTS,
      news: DEFAULT_NEWS,
      gallery: DEFAULT_GALLERY,
      courses: DEFAULT_COURSES,
      library: DEFAULT_LIBRARY,
      faqs: DEFAULT_FAQS,
      loadedFromDb: false,
    };
  }
}

export async function submitAdmissionApplication(payload: {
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
}): Promise<{ applicationNumber: string; submittedDateLabel: string }> {
  const applicationNumber = generateApplicationNumber();
  const lookupKey = await computeAdmissionLookupKey(applicationNumber, payload.parentPhone);
  const submittedDateLabel = formatDateIso();

  const batch = writeBatch(db);
  const appRef = doc(db, 'admissions', applicationNumber);
  const statusRef = doc(db, 'admission_status', lookupKey);

  batch.set(appRef, {
    applicationNumber,
    lookupKey,
    fullName: payload.fullName.trim().slice(0, 160),
    gender: payload.gender,
    dateOfBirth: payload.dateOfBirth.trim().slice(0, 20),
    phone: payload.phone.trim().slice(0, 40),
    address: payload.address.trim().slice(0, 300),
    parentName: payload.parentName.trim().slice(0, 160),
    parentPhone: payload.parentPhone.trim().slice(0, 40),
    programId: payload.programId.trim().slice(0, 80),
    programTitle: payload.programTitle.trim().slice(0, 160),
    educationLevel: payload.educationLevel.trim().slice(0, 120),
    quranLevel: payload.quranLevel.trim().slice(0, 160),
    photoFileName: payload.photoFileName.trim().slice(0, 200),
    photoFileMeta: payload.photoFileMeta.trim().slice(0, 200),
    documentFileName: payload.documentFileName.trim().slice(0, 200),
    documentFileMeta: payload.documentFileMeta.trim().slice(0, 200),
    additionalNotes: payload.additionalNotes.trim().slice(0, 1000),
    privacyConsent: Boolean(payload.privacyConsent),
    status: 'pending',
    publicNote: 'Iyyannoon keessan nageenyaan ga’eera; bulchiinsaan ilaalamaa jira. / Application received and pending review.',
    submittedDateLabel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(statusRef, {
    applicationNumber,
    status: 'pending',
    programTitle: payload.programTitle.trim().slice(0, 160),
    submittedDateLabel,
    publicNote: 'Iyyannoon keessan nageenyaan ga’eera; bulchiinsaan ilaalamaa jira. / Application received and pending review.',
    updatedDateLabel: submittedDateLabel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { applicationNumber, submittedDateLabel };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admissions/${applicationNumber}`);
  }
}

export async function lookupAdmissionStatus(
  applicationNumber: string,
  parentPhone: string
): Promise<AdmissionStatusPublic | null> {
  const lookupKey = await computeAdmissionLookupKey(applicationNumber, parentPhone);
  const path = `admission_status/${lookupKey}`;
  try {
    const snap = await getDoc(doc(db, 'admission_status', lookupKey));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      applicationNumber: data.applicationNumber,
      status: data.status as AdmissionStatus,
      programTitle: data.programTitle,
      submittedDateLabel: data.submittedDateLabel,
      publicNote: data.publicNote,
      updatedDateLabel: data.updatedDateLabel,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitContactMessage(payload: {
  fullName: string;
  contactInfo: string;
  topic: string;
  message: string;
}): Promise<void> {
  const msgId = cleanDocId('msg');
  const path = `contact_messages/${msgId}`;
  try {
    await setDoc(doc(db, 'contact_messages', msgId), {
      fullName: payload.fullName.trim().slice(0, 160),
      contactInfo: payload.contactInfo.trim().slice(0, 160),
      topic: payload.topic.trim().slice(0, 120),
      message: payload.message.trim().slice(0, 2000),
      status: 'new',
      submittedDateLabel: formatDateIso(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserProgress(uid: string): Promise<Record<string, LearnerProgress>> {
  const path = `users/${uid}/progress`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'progress'), limit(100)));
    const map: Record<string, LearnerProgress> = {};
    snap.forEach((d) => {
      const data = d.data();
      map[d.id] = {
        lessonId: data.lessonId,
        courseId: data.courseId,
        completed: Boolean(data.completed),
        quizScore: typeof data.quizScore === 'number' ? data.quizScore : undefined,
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserLessonProgress(
  uid: string,
  lessonId: string,
  courseId: string,
  completed: boolean,
  quizScore?: number
): Promise<void> {
  const path = `users/${uid}/progress/${lessonId}`;
  try {
    const docData: Record<string, unknown> = {
      lessonId,
      courseId,
      completed,
      updatedAt: serverTimestamp(),
    };
    if (typeof quizScore === 'number') {
      docData.quizScore = Math.max(0, Math.min(100, Math.round(quizScore)));
    }
    await setDoc(doc(db, 'users', uid, 'progress', lessonId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Admin CMS Operations ----------
function isTransientOfflineError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || '';
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('backend didn\'t respond') ||
    msg.includes('could not reach cloud firestore')
  );
}

async function fetchAdminDashboardSnapshot() {
  const [
    admissionsSnap,
    newsSnap,
    messagesSnap,
    programsSnap,
    teachersSnap,
    achievementsSnap,
    faqsSnap,
    settingsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'admissions'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'news'), limit(50))).catch(() => null),
    getDocs(query(collection(db, 'contact_messages'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'programs'), orderBy('orderIndex', 'asc'), limit(30))).catch(() => null),
    getDocs(query(collection(db, 'teachers'), orderBy('orderIndex', 'asc'), limit(30))).catch(() => null),
    getDocs(query(collection(db, 'achievements'), limit(30))).catch(() => null),
    getDocs(query(collection(db, 'faqs'), orderBy('orderIndex', 'asc'), limit(40))).catch(() => null),
    getDoc(doc(db, 'settings', 'site')).catch(() => null),
  ]);

  return {
    admissions: admissionsSnap
      ? admissionsSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AdmissionApplication, 'id'>) }))
          .sort((a, b) => b.submittedDateLabel.localeCompare(a.submittedDateLabel))
      : [],
    news: newsSnap
      ? newsSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<NewsArticle, 'id'>) }))
          .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate))
      : [],
    messages: messagesSnap
      ? messagesSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
          .sort((a, b) => b.submittedDateLabel.localeCompare(a.submittedDateLabel))
      : [],
    programs: programsSnap
      ? programsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProgramItem, 'id'>) }))
      : [],
    teachers: teachersSnap
      ? teachersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherItem, 'id'>) }))
      : [],
    achievements: achievementsSnap
      ? achievementsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AchievementItem, 'id'>) }))
      : [],
    faqs: faqsSnap
      ? faqsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FaqItem, 'id'>) }))
      : [],
    settings:
      settingsSnap && settingsSnap.exists()
        ? ({ ...DEFAULT_SETTINGS, ...settingsSnap.data(), id: 'site' } as SiteSettings)
        : DEFAULT_SETTINGS,
  };
}

export async function adminLoadDashboardData() {
  try {
    return await fetchAdminDashboardSnapshot();
  } catch (error) {
    if (isTransientOfflineError(error)) {
      try {
        await enableNetwork(db);
        await new Promise((resolve) => setTimeout(resolve, 600));
        return await fetchAdminDashboardSnapshot();
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.LIST, 'admin_dashboard');
      }
    }
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

async function commitInSmallBatches<T extends { id: string }>(
  collectionName: string,
  items: T[],
  batchSize = 3
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const chunk = items.slice(i, i + batchSize);
    const batch = writeBatch(db);
    chunk.forEach((item) => {
      batch.set(doc(db, collectionName, item.id), item);
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `${collectionName}/${chunk.map((c) => c.id).join(',')}`
      );
    }
  }
}

export async function adminSeedDefaultPortalContent(): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'site'), DEFAULT_SETTINGS);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }

  await commitInSmallBatches('programs', DEFAULT_PROGRAMS, 2);
  await commitInSmallBatches('teachers', DEFAULT_TEACHERS, 3);
  await commitInSmallBatches('achievements', DEFAULT_ACHIEVEMENTS, 3);
  await commitInSmallBatches('news', DEFAULT_NEWS, 3);
  await commitInSmallBatches('gallery', DEFAULT_GALLERY, 3);
  await commitInSmallBatches('courses', DEFAULT_COURSES, 3);
  await commitInSmallBatches('library', DEFAULT_LIBRARY, 3);
  await commitInSmallBatches('faqs', DEFAULT_FAQS, 3);
}

export async function adminUpdateSiteSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      ...settings,
      studentsCount: Math.max(0, Math.floor(Number(settings.studentsCount) || 0)),
      teachersCount: Math.max(0, Math.floor(Number(settings.teachersCount) || 0)),
      graduatesCount: Math.max(0, Math.floor(Number(settings.graduatesCount) || 0)),
      programsCount: Math.max(0, Math.floor(Number(settings.programsCount) || 0)),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }
}

export async function adminReviewAdmission(
  app: AdmissionApplication,
  newStatus: AdmissionStatus,
  publicNote: string
): Promise<void> {
  const batch = writeBatch(db);
  const noteTrimmed = publicNote.trim().slice(0, 500);
  const updatedDateLabel = formatDateIso();

  batch.update(doc(db, 'admissions', app.id), {
    status: newStatus,
    publicNote: noteTrimmed,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'admission_status', app.lookupKey), {
    status: newStatus,
    publicNote: noteTrimmed,
    updatedDateLabel,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admissions/${app.id}`);
  }
}

export async function adminDeleteAdmission(app: AdmissionApplication): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'admissions', app.id));
  batch.delete(doc(db, 'admission_status', app.lookupKey));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admissions/${app.id}`);
  }
}

export async function adminSaveNewsArticle(article: NewsArticle): Promise<void> {
  const id = article.id || cleanDocId('news');
  try {
    await setDoc(doc(db, 'news', id), { ...article, id });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `news/${id}`);
  }
}

export async function adminDeleteNewsArticle(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
  }
}

export async function adminSaveProgram(program: ProgramItem): Promise<void> {
  const id = program.id || program.slug || cleanDocId('prog');
  try {
    await setDoc(doc(db, 'programs', id), { ...program, id });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `programs/${id}`);
  }
}

export async function adminDeleteProgram(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'programs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `programs/${id}`);
  }
}

export async function adminSaveTeacher(teacher: TeacherItem): Promise<void> {
  const id = teacher.id || cleanDocId('teacher');
  try {
    await setDoc(doc(db, 'teachers', id), { ...teacher, id });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teachers/${id}`);
  }
}

export async function adminDeleteTeacher(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teachers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
  }
}

export async function adminSaveFaq(faq: FaqItem): Promise<void> {
  const id = faq.id || cleanDocId('faq');
  try {
    await setDoc(doc(db, 'faqs', id), { ...faq, id });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `faqs/${id}`);
  }
}

export async function adminDeleteFaq(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'faqs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `faqs/${id}`);
  }
}

export async function adminMarkMessageReviewed(id: string, status: 'new' | 'reviewed'): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${id}`);
  }
}

// ---------- Role-Based User Profiles ----------
export async function fetchOrCreateUserProfile(
  user: User,
  preferredRole: 'student' | 'parent' = 'student',
  customDisplayName?: string
): Promise<UserProfile> {
  const isBootstrappedAdmin =
    user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const ref = doc(db, 'user_profiles', user.uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const existing = snap.data() as UserProfile;
    const effectiveRole: UserRole = isBootstrappedAdmin ? 'super_admin' : existing.role;
    const effectivePerms = isBootstrappedAdmin
      ? [...ALL_PERMISSION_KEYS]
      : existing.status === 'suspended'
        ? []
        : getEffectivePermissions(effectiveRole, existing.permissions);
    return {
      ...existing,
      uid: user.uid,
      role: effectiveRole,
      permissions: effectivePerms,
      status: isBootstrappedAdmin ? 'active' : existing.status || 'active',
    };
  }

  const safeRole: UserRole = isBootstrappedAdmin ? 'super_admin' : preferredRole;
  const email = (user.email || `${user.uid}@unknown.local`).slice(0, 160);
  const displayName = (
    customDisplayName?.trim() ||
    user.displayName?.trim() ||
    email.split('@')[0] ||
    'Member'
  ).slice(0, 120);

  const payload: Record<string, unknown> = {
    uid: user.uid,
    email,
    displayName,
    role: safeRole,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (isBootstrappedAdmin) {
    payload.permissions = [...ALL_PERMISSION_KEYS];
  }

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `user_profiles/${user.uid}`);
  }

  return {
    uid: user.uid,
    email,
    displayName,
    role: safeRole,
    permissions: isBootstrappedAdmin ? [...ALL_PERMISSION_KEYS] : [],
    status: 'active',
  };
}

export async function adminLoadUserProfiles(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'user_profiles'), limit(100)));
    return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_profiles');
  }
}

export async function adminUpdateUserRole(
  profile: UserProfile,
  newRole: UserRole
): Promise<void> {
  if (
    profile.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    newRole !== 'super_admin'
  ) {
    throw new Error('The primary bootstrapped Super Administrator cannot be demoted.');
  }

  const perms = isStaffRole(newRole) ? getEffectivePermissions(newRole) : [];
  const batch = writeBatch(db);
  batch.update(doc(db, 'user_profiles', profile.uid), {
    role: newRole,
    permissions: perms,
    status: profile.status || 'active',
    updatedAt: serverTimestamp(),
  });
  if (isStaffRole(newRole)) {
    batch.set(doc(db, 'admins', profile.uid), {
      uid: profile.uid.slice(0, 128),
      email: profile.email.slice(0, 160),
      displayName: (profile.displayName || profile.email.split('@')[0] || 'Staff').slice(0, 120),
      role: newRole,
      permissions: perms,
      status: profile.status || 'active',
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.delete(doc(db, 'admins', profile.uid));
  }
  const logId = cleanDocId('rbac');
  batch.set(doc(db, 'role_audit_logs', logId), {
    id: logId,
    actorUid: (auth.currentUser?.uid || 'system').slice(0, 128),
    actorEmail: (auth.currentUser?.email || BOOTSTRAPPED_ADMIN_EMAIL).slice(0, 160),
    targetUid: profile.uid.slice(0, 128),
    targetEmail: profile.email.slice(0, 160),
    action: 'role_updated',
    previousRole: profile.role,
    newRole,
    summary: `Changed ${profile.displayName}'s role from ${profile.role} to ${newRole}.`.slice(0, 400),
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `user_profiles/${profile.uid}`);
  }
}
