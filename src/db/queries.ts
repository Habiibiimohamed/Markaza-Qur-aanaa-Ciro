import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  admissions,
  branches,
  courses,
  hifzLogs,
  invoices,
  organizations,
  users,
} from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, fullName?: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, fullName: fullName || null })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, ...(fullName ? { fullName } : {}) },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listOrganizationsAndBranches() {
  try {
    const [orgRows, branchRows] = await Promise.all([
      db.select().from(organizations).orderBy(asc(organizations.id)),
      db.select().from(branches).orderBy(asc(branches.id)),
    ]);
    return { organizations: orgRows, branches: branchRows };
  } catch (error) {
    console.error('Database query failed (organizations/branches):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listSqlCourses() {
  try {
    return await db.select().from(courses).orderBy(asc(courses.orderIndex), asc(courses.id));
  } catch (error) {
    console.error('Database query failed (courses):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAdmissionsForUser(uid: string) {
  try {
    return await db
      .select()
      .from(admissions)
      .where(eq(admissions.submittedByUid, uid))
      .orderBy(desc(admissions.createdAt));
  } catch (error) {
    console.error('Database query failed (admissions):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listHifzLogsForFirebaseUid(uid: string) {
  try {
    return await db
      .select({
        id: hifzLogs.id,
        logDate: hifzLogs.logDate,
        sabaq: hifzLogs.sabaq,
        sabqi: hifzLogs.sabqi,
        manzil: hifzLogs.manzil,
        grade: hifzLogs.grade,
        teacherRemark: hifzLogs.teacherRemark,
        parentNotified: hifzLogs.parentNotified,
        createdAt: hifzLogs.createdAt,
      })
      .from(hifzLogs)
      .innerJoin(users, eq(hifzLogs.studentUserId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(hifzLogs.createdAt));
  } catch (error) {
    console.error('Database query failed (hifz_logs):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listInvoicesForFirebaseUid(uid: string) {
  try {
    return await db
      .select({
        id: invoices.id,
        currency: invoices.currency,
        amountCents: invoices.amountCents,
        discountPct: invoices.discountPct,
        installmentPlan: invoices.installmentPlan,
        dueDate: invoices.dueDate,
        status: invoices.status,
        createdAt: invoices.createdAt,
      })
      .from(invoices)
      .innerJoin(users, eq(invoices.studentUserId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(invoices.createdAt));
  } catch (error) {
    console.error('Database query failed (invoices):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
